# 设计

## 进程边界

新增 `automation开发/collaboration/`，独立于 evaluation Runner/Adapter/Connector。`service.mjs` 提供 loopback HTTP 和 SQLite repository；`mcp.mjs` 使用 stdio JSON-RPC 暴露窄权限工具；`dispatcher.mjs` 通过子进程 stdio 客户端连接 `codex app-server`。页面只通过 `dashboard/collaboration-api-store.js` 适配既有 `HarnessCollaborationStore` 接口。M1 的领域规则尽可能复用，但服务端必须重新验证输入，浏览器校验不构成安全边界。

SQLite 使用 Node 24 内置 `node:sqlite`，记录 schema 版本并启用 WAL/外键。数据库目录由配置指定，默认位于用户数据目录，不放在仓库的 runs、scores 或评测输入目录。每个数据库写入使用事务和 `expected_revision`；任务 projection 与 append-only events 在同一事务更新。

## 本机服务安全

- HTTP 只绑定 `127.0.0.1`/`::1`，禁止 `0.0.0.0`；每次服务启动生成仅存内存的随机会话密钥，浏览器仅能从同源 POST bootstrap 获得 HttpOnly、SameSite=Strict cookie。密钥不落盘、不进仓库、日志、浏览器 URL 或 MCP 输出，服务重启后旧 cookie 失效。
- API 对所有写请求要求该 cookie、JSON 内容类型、1 MiB 大小上限、严格 Origin/Host 校验；不开放文件读取、任意路径访问、shell 或通用代理端点。
- MCP 仅 stdio，工具参数需 schema 校验。默认 `operator` 角色只能读写任务和提交结果；`accept`/`request_changes` 要显式标为 primary caller，主对话仍负责最终验收。
- Web 页面通过同源 `/api/session` 获得仅存于服务进程的 HttpOnly cookie；凭据不写入 localStorage、URL 或日志。

## 存储映射

- `collaboration_state`: M1 兼容的单行 JSON envelope、schema/revision、更新时间，是状态机读写权威；与任务事件在同一个 SQLite 写事务中提交。
- `tasks`: task_id 主键、status、version、updated_at、JSON projection。
- `events`: event_id 主键、task_id 外键、seq、type、at、JSON event；只 INSERT，若旧事件 ID 的内容变化则拒绝事务。
- `dispatches`: dispatch_id、task_id、thread_id、turn_id、idempotency_key 唯一、state、prompt_hash、timestamps、last_error；每次派发尝试独立行。
- `thread_bindings`: task_id 唯一、thread_id、profile_label、verified_at、binding_state。只存用户显式提供的 ID 与最少核验元数据，不存 thread 正文。

每任务 revision 增加一次；HTTP/MCP 写工具必须携带预期 revision。不可变事件保存任务创建、字段更新、thread 绑定、dispatch lifecycle、回传、阻塞和人工验收。

## HTTP API（v1）

- `GET /api/health`：只返回 readiness 与 API/schema 版本，不返回路径、token 或任务数据。
- `POST /api/session`：校验精确 Origin 并设置当前进程的 HttpOnly cookie。
- `GET /api/state`、`GET /api/tasks/{taskId}/dispatches`。
- `POST /api/command`：接受白名单 command（create/update/assign/transition/submit/review/import/export prompt preview）及 `expectedRevision`；服务端复用 M1 store 合同进行校验。
- `POST /api/thread-binding` 仅保存调用者显式输入并确认的已有 Thread ID；不自动扫描 profile。
- 派发 attempt 仅由 MCP Dispatcher 创建，不提供面向浏览器的任意执行 HTTP 端点。
- revision 冲突返回 409；Dispatcher 对状态不确定的操作使用 `unknown` 并禁止重试。

## MCP 工具

stdio server 与 HTTP API 共用领域服务，工具包括 `collab_list_tasks`、`collab_get_task`、`collab_create_task`、`collab_update_task`、`collab_bind_existing_thread`、`collab_verify_existing_thread`、`collab_build_handoff`、`collab_dispatch_existing_thread`、`collab_get_dispatches`、`collab_submit_result`、`collab_accept_result`、`collab_request_changes`、`collab_list_events`。当前目标是本机 Codex App Server Host；在 CLI 0.172.0 上，项目 stdio server 通过 legacy `initialize`/`tools/list` 被发现并返回 14 个工具。因此 M2 当前固定支持 `2025-11-25` 及更早的 legacy 握手协议，不为此目标增加 MCP `2026-07-28` 的无握手 `server/discover`。该选择不代表与只接受 modern lifecycle 的任意 MCP client 兼容；现代协议支持应作为单独兼容性工作提出。MCP dispatch 仅可启动已准备、已绑定并通过门禁的任务；不得提供 create-thread 工具。

## App Server 协议与派发

Dispatcher 固定启动本机 `codex app-server --listen stdio://`，执行 `initialize`/`initialized` 握手并按 CLI 0.172.0 生成的协议 schema 做消息校验。协议 adapter 只接受 `thread/read`、`thread/resume`、`turn/start`，并关联 `turn/completed` 的终态；不调用 `thread/list`，不保存会话正文。read 设置 `includeTurns:false`，resume 设置 `excludeTurns:true`。

绑定时用户通过任务表单/MCP 明确提供 Thread ID。Dispatcher 执行 `thread/read` 只核验该 ID 是否存在、可读且状态为 idle；随后 `thread/resume` 仍排除 turns，并再次核验状态。线程不属于当前 profile、版本协议不兼容、Thread 正有运行 turn、状态缺失/未知、Thread 已归档/拒绝恢复、任务绑定变化或结果无法唯一关联时均 fail closed。

`turn/start` 前事务写入 `dispatching` attempt、唯一幂等键和提示词 SHA-256。重启时若存在 `dispatching` 且无确定 turn ID，则标记 `unknown`，不重发。拿到 turn ID 后马上持久化；监听终态通知并将 terminal status 与精简结构化结果映射到相同 `task_id/thread_id/turn_id/dispatch_id`。结果只进入 `submitted`，等待 primary 手动 accept/return。结果文本只按明确 JSON envelope 提取；解析失败保留为待人工查看的 bounded summary，不改成功状态。

超时、进程退出、通知丢失、turn ID 缺失或服务重启时，状态为 `unknown` 或 `interrupted` 并需要人工核对 App Server Thread/turn 后恢复；已知的 Thread busy/状态未知在发送前记为 `blocked`。不得静默创建新 Thread 或重试。相同 idempotency key 永远对应同一 dispatch attempt；SQLite 原子 claim 保证多个 MCP 进程最多一个发送者。

## M2-0 验证策略

本机静态核验：`codex --version`、`app-server --help`、生成带 experimental 字段的 JSON schema 并定位具体 method/notification 类型。不得读取 profile thread 列表。真实 `thread/read`/resume/无害消息只在用户指定独立测试 Thread 后执行；在其缺席时只用伪造的合成 Thread fixture/mock transport，并将真实兼容状态标为 blocked。实验接口升级时 schema diff、contract fixtures 和兼容测试必须先通过。

## M2-1/M2-2 验证策略

合成测试使用临时 SQLite 文件、随机 token 和 mock App Server 子进程。验证错误认证、CSRF/Origin、请求体大小、SQL事务回滚、revision 冲突、事件不可变、依赖/状态验证、MCP JSON-RPC、任务/Thread/turn 关联、重复派发保护、busy 与重启 unknown。服务测试不访问真实 runs/cases/scores。真实评测任务额外要求 Windows MXC 工作、权限和 elevated 状态确认，并通过只含哨兵文件的读写/列目录/父目录探测 canary；未通过前 Dispatcher 的 real-task gate 保持关闭。


## 原生对话通道修订（2026-12-12）

M2 面向普通 Codex 对话的主路径改为 Host 原生 TUI 消息工具：SQLite/MCP 看板持久化任务与人工验收；当前主对话负责绑定后调用原生 send/wait/read。该普通协作路径复用账号、现有权限和审批，不依赖额外 MXC sandbox。App Server 客户端保留为非默认适配，MCP 不公开其直派工具，避免把其评测专用隔离门禁误用于普通协作；被测产品仍必须经隔离 Runner 和评测 ledger。具体通道比较、消息契约、未知状态处理和验收见 [架构修订](architecture-revision-native-thread-2026-12-12.md)。

## Host-native dispatch lifecycle addition (2026-12-12)

To make the native tool path auditable without embedding Host tools in a local daemon, add two MCP operations over the existing SQLite repository: `collab_prepare_native_dispatch` atomically records/claims a dispatch and returns a bounded prompt only for the winning idempotency claim; the primary Codex conversation then calls its native `send_message_to_thread`. After `wait_threads`/targeted `read_thread`, `collab_complete_native_dispatch` validates task/thread/dispatch/host-turn association, stores the bounded response, and leaves the task submitted for human acceptance. Active/unknown attempts return no prompt and are never resent. This is an assistant-orchestrated bridge; it does not claim the MCP process can invoke Host-native TUI tools itself.

## Persistent FIFO queue design

Schema version 3 adds `thread_dispatch_queue` and `thread_dispatch_queue_events` to the same SQLite database. Queue admission requires an assigned task whose explicit Thread binding matches. The unique task key makes enqueue idempotent; the per-Thread sequence defines FIFO order. Queue events record enqueue, claim, acceptance, return, and safe recovery.

The primary caller freshly observes idle before asking the MCP service to prepare the head. The Host send remains an explicit caller action. A claimed item reserves the Thread until result review; primary acceptance completes the item, while a primary return places the same task back at the head and requires explicit resume before another attempt. A claimed, unknown, interrupted, or unreconciled item blocks all later work. If a process stops between dispatch and queue state writes, the deterministic idempotency key lets recovery associate the existing dispatch and return no prompt. Host send is never repeated automatically. The Host offers no background wake-up in this integration; the primary caller must resume and check the queue after a turn ends.
