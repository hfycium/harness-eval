# Harness 协作服务

M2 提供独立的本机 SQLite/HTTP 服务、MCP stdio 入口和已有 Codex Thread Dispatcher。它只管理协作任务；不调用评测记录、Runner、Adapter、Connector 或评分器。

## 本机看板

需要 Node.js 24 或更新版本。仓库根目录执行：

```powershell
node .\automation开发\collaboration\local-service.mjs
```

浏览器推荐使用 <http://127.0.0.1:8787/collaboration.html>。服务只绑定 loopback，只提供协作页面资源和窄范围协作 API。默认 SQLite 数据库位于 `%LOCALAPPDATA%\HarnessEval\collaboration.sqlite`；可用 `COLLAB_DB_PATH` 指定仓库外路径。数据库保存任务字段、Thread ID、派发状态和事件，不保存完整会话正文或凭据。

旧静态入口 <http://127.0.0.1:8000/dashboard/collaboration.html> 现在也直接连接同一 8787 SQLite API，两个页面创建和编辑的任务会互相可见。服务仅允许自身 origin 和 `http://127.0.0.1:8000`、`http://localhost:8000` 的带凭据跨源请求；浏览器必须在 8000 与 8787 使用相同 hostname（都用 `127.0.0.1` 或都用 `localhost`），以便 SameSite 会话 cookie 正常工作。服务监听仍只绑定 IPv4 loopback，并接受 `localhost` Host alias。若 API/CORS/Origin 校验失败，页面显示连接错误、禁用写入且不会回退到 localStorage。

8000 的 Python `SimpleHTTP` 没有 cache-control/ETag，因此协作 HTML 对 CSS/JS 使用版本化查询参数。每次前端连接协议更新时递增 build id；普通刷新会重新验证 HTML 并请求新的 adapter URL，从而绕过旧脚本缓存，不需要清理浏览器数据或 localStorage。

升级前在 8000 入口留下的旧 localStorage 副本不会自动迁移或清除。检测到副本时，页面提供单独的“导出旧浏览器副本”按钮；导出后可在任一共享入口导入并预览。预览列出新增项和任务/事件 ID 冲突，同 ID 记录跳过而不覆盖。确认导入前，两侧数据均保留原样。

网页通过 `/api/session` 获取仅存于当前服务进程的随机 HttpOnly、SameSite=Strict cookie。API 检查 Host、Origin、CORS loopback allowlist、Content-Type 和 1 MiB 请求上限；没有任意文件、shell 或通用代理 API。

## MCP

当前本地 MCP stdio 实现使用 `initialize`、`tools/list`、`tools/call` 流程，协商支持到 `2025-11-25`。MCP `2026-07-28` 版本增加无初始化握手的 `server/discover` 生命周期；本服务尚未直接实现该方法。[MCP 2026-07-28 说明](https://blog.modelcontextprotocol.io/posts/2026-07-28/)

已在临时 `CODEX_HOME` 中由本机 Codex App Server 连接本服务，`mcpServerStatus/list` 成功返回 14 项工具定义。该隔离检查没有 Thread ID，也没有调用工具或模型。它证明当前 App Server Host 可发现并读取本服务的旧式 stdio MCP 工具；真实项目任务工具调用仍需已有 Thread ID，尚未验收。现代 MCP lifecycle 是否由当前 Codex Host 主动探测/协商，尚未单独验证。

待 Codex Host 兼容性确认后，可在当前 profile 配置中登记本机 MCP 子进程：

```toml
[mcp_servers.harness_collaboration]
command = "node"
args = ["F:/大学/大三上/Harness评测-交付/automation开发/collaboration/local-service.mjs", "--mcp"]
```

MCP 进程与 HTTP 页面使用同一默认 SQLite 数据库；不需要独立账号或 API Key。只注册用户当前机器上的服务，不能操作另一台设备的 Thread。

## 已有 Thread 派发

Dispatcher 只使用用户明确绑定的已有 Thread ID，不调用 `thread/list`，不默认创建 Thread。它按本机 `codex app-server` stdio 协议对该 ID 执行 `thread/read`（`includeTurns:false`）、`thread/resume`（`excludeTurns:true`）、`turn/start`，并以 `turn/completed` 中匹配的 thread/turn ID 关联终态。结构化结果进入待人工验收状态；不会自动接受或自动重跑。

CLI schema 提供 `turn/start.sandboxPolicy` 覆盖项；当前 Dispatcher 未传该项，因此运行会继承目标 Thread/当前 profile 的权限策略。当前有效策略没有通过严格隔离 canary 核实，不能据此认定评测目录不可读写。

任务 ID 是协作任务主键；Thread ID 绑定任务；每次派发生成独立 dispatch ID 与幂等键；App Server 返回的 turn ID 写回同一派发记录。重复幂等键返回原记录。Thread 正忙、状态不明、服务重启、超时、turn ID 或终态丢失均阻止重发，并保留 blocked/unknown 状态及事件。JSON 不完整时为 `result_pending_review`，不自动当成成功提交。

普通协作任务的默认派发路径是 Host 原生 `collab_prepare_native_dispatch` → Codex 原生 `send_message_to_thread` / `wait_threads` / `read_thread` → `collab_complete_native_dispatch`。该路径复用当前账号、Thread 权限和审批，不要求额外 MXC canary；只有明确绑定且核验 idle 的 Thread 才能 claim。旧 `collab_dispatch_existing_thread` 不再公开为普通派发工具，直接调用会返回 `NATIVE_HOST_REQUIRED`，避免误导为环境隔离失败。

被测产品运行仍由 `automation开发/runner/batch.mjs` 和 `automation开发/run-eval.mjs run` 的独立评测派发 ledger、隔离及授权控制保护。不能通过协作消息路径绕过 Runner。App Server `ExistingThreadDispatcher` 的门禁只约束该非默认适配器；其 `REAL_DISPATCH_GATED` 不代表原生 Host 协作派发受阻。Mock 检查不代表真实 Thread 派发或模型端到端通过。

## 验证

在仓库根目录运行：

```powershell
node --test .\automation开发\collaboration\collaboration-service.test.mjs
node --test .\dashboard\collaboration-store.test.cjs .\dashboard\collaboration-http.test.cjs
node .\automation开发\collaboration\browser-smoke.mjs
node .\automation开发\collaboration\dual-entry-browser-smoke.mjs
node .\automation开发\collaboration\actual-live-entry-read-smoke.mjs
```

`browser-smoke` 和 `dual-entry-browser-smoke` 使用临时 SQLite/独立 Edge headless context；`actual-live-entry-read-smoke` 只读访问本机 8000/8787 的实际共享状态，用独立浏览器 context，不创建或修改任务。

## 批次评测去重闸门

`automation开发/runner/batch.mjs` 和通过 `automation开发/run-eval.mjs run` 启动的产品运行，会在产品进程启动前使用本机追加式 SQLite ledger 校验身份。默认位置为 `%LOCALAPPDATA%\HarnessEval\evaluation-dispatch-ledger.sqlite`；测试可设置 `HARNESS_EVAL_DISPATCH_LEDGER_PATH` 指向临时库。身份包含 case ID/版本、产品、实例、规范化输入内容哈希、prompt SHA-256、评分器 revision/hash/calibration 和输出合同；source wrapper 路径、批次 ID 不参与。

批次计划需为每项提供 `instance_id`。缺少版本/输入/prompt/scorer 等身份字段时结果为 `identity_unknown` 并在派发前停止；仅提供 `unknown_identity_authorization.reason` 和 `authorized_by` 可执行未知身份运行，审计中仍保持 unknown。已有精确身份默认返回 `DUPLICATE_RUN` 且产品进程不启动。确需复跑时在 job 内提供 `repeat_authorization: { "rerun_of": "<prior-run-id>", "reason": "...", "authorized_by": "..." }`；ledger 保留旧 claim，并将新 run 与前次关联。不得通过更改计划包装路径绕开去重。

## 回滚

停止本机服务并移除 MCP 配置即可停用 M2。保留 SQLite 数据库，必要时通过协作页面导出 JSON；不删除任务历史。恢复手动 M1 使用时，可以从服务页面导出再导入 M1 localStorage 页面。移除 M2 文件和还原其明确列出的 Dashboard 接入改动即可回退代码，不影响评测记录模块。

## 原生已有 Codex 对话通道（M2 架构修订，2026-12-12）

当前 Codex Host 提供 `list_threads`（活动任务元数据）、`read_thread`、`send_message_to_thread`、`wait_threads`。目标对话由用户指定后才可使用；不创建 Thread、不批量读正文。原生 send 参数最多 1,000 UTF-8 bytes，交接生成器会超限拒绝。Host 工具不声明 token 统计，因此开销目前标记为未提供；客户端实时可见性、手动干预和真实往返仍待指定测试 Thread 实测。

普通对话默认优先使用 Host 原生工具，MCP/SQLite 保存任务，主对话负责绑定、等待、有限读取和人工验收。`collab_build_native_handoff` 生成结构化限长提示；`collab_prepare_native_dispatch` 先做 SQLite 幂等 claim；`collab_complete_native_dispatch` 回填结果；`collab_mark_native_dispatch_unknown` 记录不确定状态；`collab_cancel_unknown_native_dispatch` 只在核验精确 Thread idle 并明确授权后记账解除 unknown 闸门；`collab_validate_native_result` 校验回传字段。项目内 App Server Dispatcher 保留为可选兼容适配，不与原生通道同时派发同一任务。真实评测派发仍关闭；本次不要求额外 MXC Sandbox，也不改变评测容器隔离条件。

### 通过协作页绑定普通对话

1. 在协作页创建任务并将状态推进到“待执行”或“已分配”。
2. 在任务详情点“绑定已有对话”，在 Codex 客户端选中目标对话后粘贴该 Thread ID，填写/确认当前 profile 标记并勾选发送授权。
3. 页面只写入用户明确选中的 Thread ID；不会枚举对话、读取历史或自动创建会话。绑定状态是 `selected_unverified`，不等于线程已空闲。
4. 主对话发送前只核验该指定 Thread 的必要状态；再调用 SQLite claim、Host 原生 send/wait/read、SQLite completion。回传先到“待验收”，主对话可验收或退回。

项目目录中的 UI 字段不直接调用 Host 原生工具。主对话需要发现本机协作 MCP，并在每次派发前使用 Host 原生 Thread 工具；Host 不提供的 turn/token 指标标记 unavailable。真实普通对话往返记录见 OpenSpec `validation/native-thread-live-e2e-2026-12-12.md`。该闭环使用临时 SQLite；Codex 桌面 UI 实时呈现与人工中途干预尚未由真人现场确认。

2026-12-12 已初始化默认 `%LOCALAPPDATA%\HarnessEval\collaboration.sqlite`，并在其中建立一个绑定专用测试 Thread、明确禁止派发的 Host 接线任务。有效 Codex profile 根为 `E:\.codex`；在该 profile 下，CLI `mcp list/get` 和隔离 Codex App Server 0.177.3 均能发现 `harness_collaboration`。本轮 Host 发现通过，但当前主对话工具目录尚未刷新；隔离 App Server 不持有原生 TUI 测试 Thread，因此不能代替主对话验证绑定任务的 Host 工具调用。MCP stdio 对默认库的只读工具调用和看板 API 同步通过。排查和最小人工操作见 OpenSpec `validation/default-host-acceptance-2026-12-12.md`。当前客户端安全重载后，主对话先只读确认任务状态和空 dispatch，再按后续用户授权执行。

详见 OpenSpec `openspec/changes/collaboration-task-board-app-server/architecture-revision-native-thread-2026-12-12.md`。

## 日常使用（M2 原生对话）

### 启动和打开

在仓库根目录运行：

```powershell
node .\automation开发\collaboration\local-service.mjs
```

打开 <http://127.0.0.1:8787/collaboration.html>。默认使用 `%LOCALAPPDATA%\HarnessEval\collaboration.sqlite`；首次启动会创建空库，后续启动复用现有库和事件，不迁移或清除临时测试库。启动前可用 `/api/health` 确认服务状态。

### 绑定已有对话

1. 主对话使用 Host `list_threads` 查看当前 profile 的活动对话元数据；不读正文。根据标题、状态和工作目录列出少量候选，让用户明确确认一个。
2. 若目标不在当前 profile，或工作目录无法读取仓库任务文件，停止并由用户在正确客户端/对话中选择；不要假定跨设备可用。
3. 在协作页任务详情选择“绑定已有对话”，粘贴用户确认的 Thread ID，确认本机 profile 和发送授权。页面只保存这个 ID，不枚举线程。
4. 派发前主对话再次对该 ID 调用 `read_thread` 仅核对目标标题/cwd/status；`active` 或 `unknown` 时不发。绑定不等于空闲，也不等于发送授权。

### 创建、派发、回收和验收

1. 在面板新建任务，填写目标、输入、输出、允许/禁止范围、交付要求和验收条件；完整字段写入默认 SQLite。
2. 分配并绑定后，主对话先核对任务与最新 revision，再调用 `collab_prepare_native_dispatch` 原子 claim。
3. claim 成功时服务会生成版本化任务文件 `runs/collaboration/tasks/<task_id>[-<hash>].md` 和结果路径 `runs/collaboration/results/<task_id>-<task-revision>.json`。Host 消息只带 task ID、精确文件路径、短目标和结果路径；UTF-8 超过 1000 字节会拒绝。任务文件的 SHA-256 和路径随 dispatch event 保存。
4. 主对话通过 Host `send_message_to_thread` 向绑定 Thread 发一次短提示，然后用 `wait_threads` 等待；等待结束后只 `read_thread` 最新结果，核对 task ID/status/结果路径。
5. 主对话从指定路径读取结构化 JSON，校验 schema 与证据，再调用 `collab_complete_native_dispatch` 回写结果；看板进入“待验收”。主对话核验后调用 `collab_accept_result`，或 `collab_request_changes` 退回。accepted/changes_requested 同步出现在 SQLite 看板事件中。

### 同一 Thread 的顺序与退回续办

SQLite 在 `BEGIN IMMEDIATE` 派发事务中对 Thread ID 加任务状态闸门，而不是只依赖服务内存锁。Thread 上的 dispatch 为 created/dispatching/running/interrupted/unknown/result_pending_review，或绑定任务处于 in_progress/submitted/changes_requested 时，其他 task ID 的派发将以 `THREAD_TASK_PENDING` 拒绝并返回阻塞 task/dispatch/状态；候选任务会进入 blocked 并在看板展示原因。primary 验收/退回动作若与 dispatch 状态回写之间发生中断，下一次 claim 只按当前 task submission 中的精确 dispatch ID 做事件对账。

实际忙碌 Thread 探测表明：Host `send_message_to_thread` 在活动 turn 中返回 Thread ID，不表示它排队了下一 turn。wait/read 在首轮结束后观察到 Thread idle，未出现第二 turn；之后显式再发送才创建新 turn。因此派发方不能在忙碌状态下调用原生发送并依赖隐式排队。任务保留在共享待办/blocked 状态，由主对话待当前 turn 结束、校验并验收/退回后，再通过新的 SQLite claim 串行派发。此处没有后台 scheduler/webhook，主对话不活动时不会自动唤醒。

旧版本可能已写入 primary `returned` 任务事件，却把对应 dispatch 留在 `result_pending_review`。primary 可用 `collab_reconcile_returned_dispatch` 指定 task ID、dispatch ID 和确切 returned event ID；服务只在 submitted event 的 thread/turn/response-message/dispatch IDs 与原始 dispatch 完全相符时追加 `primary_return_reconciled` 审计并关闭该 attempt。它不会改写 task status、submission 或事件历史；缺少或不匹配关联时保持原状。此操作表达“原 turn 已按 primary 意见退回并收尾”，不能将后续未关联的提交误记为该 turn 的验收。

退回后先把原 task 从 changes_requested 明确恢复至 in_progress，再向同一 Thread 派发原 task。新 attempt 使用新的幂等键、dispatch ID 和 turn ID，创建事件引用 `continuationOfDispatchId`。本次任务文件包含上一轮摘要、产物与 primary 退回原因；续办完成后追加新的 submitted 事件，旧提交仍可从 task event history 复核。未经 primary 验收，不能派发另一 task 接管 Thread。

Unknown 保持 Thread 闸门，直到 primary 对绑定的精确 Thread 新近核验 idle，并提供 `CONFIRM_THREAD_IDLE_AND_CANCEL` 和理由调用 `collab_cancel_unknown_native_dispatch`。此操作只留下授权取消审计事件，不发送或重试消息；过期 observation、Thread 非 idle 或无确认均拒绝并追加 cancellation_rejected 事件。

任务 Markdown 是不可变 revision 快照。若旧任务文件内容不匹配当前模板，materializer 保留旧路径并生成 hash 版本文件；派发必须使用 prepare 返回的当前路径与 SHA。旧的“只读”快照不会因模板更新而原地改变。已确认的机制是旧快照仍可被复用；因此派发流程现要求重新 materialize 并引用返回路径，scope-aware 生成模板和回归测试保证新版含明确范围且不会覆盖历史文件。

工作对话只读取本任务 Markdown 和列明材料。详细报告保存在 JSON，回复主对话只包含 task ID、状态、简短摘要、结果路径及必要证据链接。若失败/状态不明，记录 `blocked`/`unknown` 并人工核对；不自动重发。相同 Thread 的新任务必须在旧任务终态并验收后再派发。

### 通知、轮询和手动操作

Host 的 `wait_threads` 可在主对话当前回合仍运行时等待完成并返回事件；这不是独立常驻服务的推送 webhook。主对话结束当前回合后，不会在后台继续监听；用户下次回到主对话时，主对话按任务/Thread ID `read_thread` 检查状态，再把结构化结果回填 SQLite。不要频繁轮询，优先一次等待，超时后基于上次 cursor 等待或针对性读取。

协作网页不能直接调用 Codex Host 的 `list_threads`/`send_message_to_thread`，因此 Thread 选择由主对话 Host 工具完成，用户确认后再粘贴到绑定窗。自动派发/回收依赖当前主对话工具目录同时提供 `collab_*` 和 `codex_tui` 工具；若 `collab_*` 不可见，需先在有效 profile 注册后重载 Codex 客户端。使用当前已验证工具完成一次单任务流程前，不声称日常自动闭环已验收。人工仍需选择 Thread、批准绑定/派发、处理 busy/unknown、核对结果并最终验收或退回。

当前默认库中的既有 `HOLD NO DISPATCH` 任务为 M2 接线记录，保留不动；旧 M1 localStorage 与临时测试 SQLite 不会自动合并进正式库。

## Persistent FIFO queue for an existing Thread

`collab_enqueue_thread_task` writes an assigned, explicitly bound task to the shared SQLite FIFO. It is idempotent and never sends a message. `collab_list_thread_queue` shows durable order and state. After the primary caller observes the exact Thread idle, it calls `collab_prepare_next_queued_native_dispatch`; the tool prepares only the queue head and returns a sendable prompt for one winning dispatch claim. The next task stays blocked until the current result is accepted. A returned task may continue only after its explicit resume and a fresh idle observation. Busy/unknown observations return no prompt. A claimed, unknown, or interrupted head requires reconciliation; recovery associates any existing deterministic dispatch attempt and never resends it. The Host has no background wake-up in this integration, so after a turn ends the primary conversation must resume and explicitly check the queue.

Queue order and attempt state are projected into the shared collaboration snapshot as `task.threadQueue` and shown in the task detail panel (position, state, attempt). The board continues to show ordinary task lifecycle status; queue metadata is derived from SQLite and is not a separate editable task field.

## 手动派发与回填（Host 原生 Thread 通道不可用时）

当当前 Host 工具目录没有 `send_message_to_thread` / `wait_threads` / `read_thread` 时，普通派发不能安全进行。手动通道复用同一 SQLite claim、Thread 闸门、FIFO 队首与幂等键，只把“发送/等待”替换为“人工复制提示词 + 结构化回填”。

### MCP 工具

- `collab_prepare_manual_handoff`：显式确认 `CONFIRM_MANUAL_HANDOFF` 后原子 claim 一个任务，生成派发包并返回短提示词；不发送任何消息，不写 `thread_bindings.verified_at`。
- `collab_read_manual_handoff`：重读派发包路径与 SHA，重启后可再次复制。
- `collab_submit_manual_result`：确认 `CONFIRM_MANUAL_REPLY`，接受统一 RESULT 块或 JSON 信封；记录 `transport=manual`、`host_verification=none`、`reply_sha256`；只到 `submitted`。
- `collab_scan_manual_relay`：只读查看手动派发与中继结果文件状态，不提交、不改状态。

### 中继文件与 CLI

- 派发包：`runs/collaboration/manual/<dispatchId>.handoff.md`（含短提示词、RESULT 模板、回填命令）。
- 结果信箱：`runs/collaboration/manual/<dispatchId>.result.md`。
- CLI：`node .\automation开发\collaboration\manual-relay-cli.mjs handoff|read|template|submit|scan`；无 MCP 的 Worker 对话也能通过文件领取与回填。

### 边界

- 不伪造 turn/message，不把人工回填当作 Host 验证；验收始终由主对话完成。
- unknown 派发保持冻结：新派发会被 `THREAD_TASK_PENDING`/`QUEUE_DISPATCH_REQUIRED` 拒绝，不会自动重发。
- 服务重启保留队列、dispatch 与中继文件；扫描只读，不会自动提交。
- 手动通道需要人判断 Worker 是否空闲；这是该通道的固有成本。

真实验证：`openspec/changes/collaboration-manual-relay-transport/validation/manual-transport-live-2026-12-14.md`；一键复现：`node .\automation开发\collaboration\live-manual-check.mjs`。
