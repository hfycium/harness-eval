# 手动中继传输真实验证 — 2026-12-14

## 一、根因（分层结论）

| 层 | 状态 | 证据 |
| --- | --- | --- |
| 协作 SQLite / 事件历史 / FIFO 队列 | 正常 | 默认库 14 个任务、9 条历史 dispatch 全为终态；队列 5 行顺序与 attempt 完好；`recoverStaleDispatches` 重启无改写 |
| 项目协作 MCP（`harness_collaboration`） | 本会话不可发现，历史会话可调用 | 当前运行时的工具目录没有 `mcp__harness_collaboration__*`；此前会话记录显示同一 stdio MCP 可被调用 |
| Codex Host 原生 Thread 工具（`send_message_to_thread` / `wait_threads` / `read_thread`） | 缺失 | 当前工具目录无任何 Thread send/wait/read 工具；CLI 0.172.0 中 `codex_app` 为 `disabled / Unsupported` |
| Host parent-pipe 注入 | 缺失 | 插件 `server.mjs` 要求 `CODEX_APP_TOOLS_PIPE_PATH`；未注入时请求直接报连接关闭 |

结论：故障位于 **Host 工具注册 / parent-pipe 绑定层**，不是队列代码、SQLite 事务或任务数据。版本差异（桌面包 26.1209.5187.0、CLI 0.172.0、App Tools 缓存 26.1209.41427）与 CLI `tmp\arg0-windows` 权限警告只是旁路线索，不能单独认定为根因。

## 二、成功期与当前实现对比

| 维度 | 2026-12-12 成功期 | 2026-12-14 当前 |
| --- | --- | --- |
| 主对话工具目录 | 含 `codex_tui` 的 send/wait/read | 不含 |
| 派发路径 | `collab_prepare_native_dispatch` → Host send/wait/read → `collab_complete_native_dispatch` | 同一 SQLite claim，但无 Host 发送工具 |
| 真实往返 | turn `01a26abc-…` / message `msg_01fa0e…` 关联成功 | 无法发送；App Server `thread/resume` 报 `already has an active writer` |
| 队列 | 后加入 | 增加 `thread_dispatch_queue` 后工具目录消失，但无因果证据（队列代码不触碰 Host 注册） |

队列加入前后的代码核查：队列改动只新增 `thread_dispatch_queue(_events)` 表、`enqueue/list/prepare_next/markClaimed/recover` 方法与 3 个 MCP 工具，未修改 `codex_app` 注册、插件缓存或 Host 配置。`collab_app` 的 `disabled/Unsupported` 来自用户级配置与插件 manifest，与队列提交无关联。因此不能认定“队列代码导致故障”。

## 三、当前 Agent 平台能力调查

- 本运行时（WorkBuddy 桌面端接入）工具目录没有面向**已有会话**的发送、等待、结果读取 API；也没有 `harness_collaboration` MCP。
- 可用的并行机制是子 Agent（一次性、结果只回到调用者、不产生用户可观察的持久对话），不满足“复用普通可观察工作对话 + 用户可人工干预”。
- 因此平台层结论：**不支持**主对话对多个已有 Worker 会话自动收发；替代方案只能落在“文件中继 + 人工复制 + 结构化回填”，这正是本次实现的通道。

## 四、实现内容

新增/修改（全部在协作域，未触碰评测记录、Runner、评分器）：

- `automation开发/collaboration/manual-relay.mjs`：派发包生成、RESULT 块/JSON 解析、中继文件读写、SHA-256、200 KiB 上限。
- `automation开发/collaboration/manual-relay-cli.mjs`：`handoff / read / template / submit / scan`。
- `mcp-server.mjs`：`collab_prepare_manual_handoff`、`collab_read_manual_handoff`、`collab_submit_manual_result`、`collab_scan_manual_relay`；`prepareNativeDispatch` 增加 `transport` 参数。
- `sqlite-repository.mjs`：schema v4，`dispatches.transport`；`listManualDispatches`、`recordDispatchEvent`；幂等键跨通道冲突拒绝。
- `local-service.mjs`：`/api/manual/handoff`、`/api/manual/result`、`/api/manual/status`、`enqueueThreadTask` 命令。
- 看板：任务详情新增“生成手动派发包”“回填 Worker 结果”，新增回填对话框，前端 build id 递增为 `collab-manual-20261214-1`。
- 测试与脚本：`collaboration-service.test.mjs` 新增 5 个用例；`live-manual-check.mjs` 真实服务验证脚本。

关键安全边界：手动派发不写 `thread_bindings.verified_at`；不伪造 turn/message ID；回填记录 `transport=manual`、`host_verification=none`、`reply_sha256`；提交后只到 `submitted`，验收权始终在主对话。

## 五、验证结果

### 1. 自动化回归（模拟对端）

`node --test automation开发/collaboration/collaboration-service.test.mjs` → **34/34 通过**。新增 5 例覆盖：FIFO 队首唯一、重复派发拒绝、越序拒绝、RESULT 解析与模板未填拒绝、重复回填幂等/冲突拒绝、验收后放行、退回续办链、unknown 不重发、重启保留、CLI 全链路。

`node --test dashboard/collaboration-store.test.cjs dashboard/collaboration-http.test.cjs` → 8/9。唯一失败为既有断言：`dashboard/index.html` 缺少 `http://127.0.0.1:8787/collaboration.html` 导航链接（该文件不在本次改动范围，改动前即失败）。**该条已过时，见第八节更正记录。**

### 2. 真实服务验证（真实 HTTP + 真实 MCP stdio + 真实 SQLite + 真实中继文件）

脚本：`node automation开发/collaboration/live-manual-check.mjs`，结果 **24/24 断言通过**。

- 证据：`runs/collaboration/manual/live-check-2026-12-14T15-14-29-471Z.json`
- 服务实例：loopback 临时端口 + 隔离库（`%TEMP%/harness-collab-live-manual-*`，不在仓库内）
- 真实任务记录：task `ecd9e2ec-1d88-490b-9acd-02291b698e49`，thread `manual-relay-worker4-20261214`，dispatch `478ecc39-3d12-4e65-85b4-c13436dd5512`，状态 `submitted`（未验收）
- 断言：`task-assigned-and-bound`、`mcp-initialized`、`mcp-exposes-manual-tools`、`mcp-has-no-native-thread-tools`、`handoff-allowed`、`handoff-package-written`、`handoff-prompt-bounded`、`handoff-package-has-template`、`duplicate-handoff-rejected`、`handoff-reread-stable`、`result-submitted-not-accepted`、`manual-metadata-recorded`、`fixture-head-prepared`、`fifo-tail-blocked-before-acceptance`、`fixture-a-submitted`、`fifo-tail-blocked-while-awaiting-review`、`fifo-tail-runs-after-acceptance`、`worker-task-awaiting-primary`、`scan-after-restart-sees-record`、`restart-keeps-submitted`、`no-auto-resend-after-restart`、`dispatch-transport-persisted`、`queue-item-persisted-claimed`、`event-history-append-only`
- 导出副本：`runs/collaboration/manual/live-export-ecd9e2ec-1d88-490b-9acd-02291b698e49.json`

### 3. 验收标准对照

| 验收项 | 结论 | 证据类型 |
| --- | --- | --- |
| 创建任务 → 指定 Worker → 发送提示 → Worker 执行 → 回传 → SQLite 更新 → 主对话验收 | 通过到“回传→submitted”；验收留给主对话 | 真实服务；Worker 侧为人工中继（本 Worker 会话实际执行） |
| 同 Worker 连续两项不抢占 | 通过 | 真实服务（HTTP 端点，合成夹具） |
| 第一项验收后第二项才执行 | 通过（未验收时拒绝，验收后放行） | 真实服务夹具 + 自动化用例 |
| 重复派发被拒绝 | 通过（`IDEMPOTENCY_KEY_ALREADY_CLAIMED`） | 真实服务 + 自动化 |
| 异常状态不自动重发 | 通过（unknown 后新派发被闸门拒绝，dispatch 数仍为 1） | 自动化（真实服务未注入故障） |
| 退回后能继续原任务 | 通过（新 dispatch 带 `continuationOfDispatchId`） | 自动化 |
| 服务重启后队列保留 | 通过（claimed/队列/事件保留，无重发） | 真实服务重启 + 自动化 |
| 手动模式独立完成交接 | 通过（MCP 与 CLI 两条路径均验证） | 真实服务 + CLI 用例 |

### 4. 证据边界

- 真实：HTTP 服务、SQLite 读写、MCP stdio 进程、中继文件、服务重启、事件与队列状态。
- 合成：FIFO 夹具任务的标题/内容与回填文本；这批记录不进入默认库。
- 未做：真实 Host 原生 Thread 往返（工具不存在）；跨会话自动唤醒；UI 真人点击（仅语法检查与页面资源测试，未跑浏览器 smoke）。

## 六、剩余限制

1. 原生 Thread 工具不可由工作区恢复，需桌面端以受支持方式注入匹配版本 App Tools 与 parent pipe；本轮禁止改插件缓存，故未尝试。
2. 手动通道需要人工复制提示词/回填，且必须由人判断 Worker 是否空闲；这是设计上的成本，不是缺陷。
3. 无后台唤醒：回合结束后不会自动推进，主对话恢复时需先 `collab_scan_manual_relay` 对账。
4. `dashboard/collaboration-http.test.cjs` 中 `index.html` 导航断言为既有失败，未在本次修复。

## 七、日常使用步骤

1. 启动服务：`node .\automation开发\collaboration\local-service.mjs`，打开 <http://127.0.0.1:8787/collaboration.html>。
2. 建任务 → 推进到“已分配” → 绑定 Worker 对话标识（可写 `manual:<worker>-<date>`）。
3. 入队：界面或 `collab_enqueue_thread_task`；同一 Worker 的多个任务按入队顺序串行。
4. 生成派发包：任务详情“生成手动派发包”，得到短提示词 + RESULT 模板；包体在 `runs/collaboration/manual/<dispatch>.handoff.md`。
5. 把短提示词发给 Worker；Worker 执行后按 RESULT 模板回传（≤500 字，细节留仓库）。
6. 回填：界面“回填 Worker 结果”粘贴 RESULT，或写 `<dispatch>.result.md` 后 `manual-relay-cli.mjs submit …`，或 MCP `collab_submit_manual_result`。
7. 主对话核对证据后 `collab_accept_result` 或 `collab_request_changes`；退回需先把任务恢复到“执行中”，再生成新的派发包（自动带 `continuationOfDispatchId`）。
8. 状态自检：`manual-relay-cli.mjs scan --settled`，或 `GET /api/manual/status?includeSettled=1`。

## 八、更正记录（2026-12-14 23:25，主对话复核后）

原始记录保留不改，以下为后续复跑的差异与解释：

1. **看板测试由 8/9 更正为 9/9。** 第五节第 1 条记录的 `dashboard/index.html` 导航断言失败，在复核时为 9/9 通过：并行工作已把 `http://127.0.0.1:8787/collaboration.html` 入口加入 `dashboard/index.html`（第 73 行）。Worker4 环境、主对话环境（连续 3 次）均为 9/9。该失败属当时工作区状态，与本变更代码无关。
2. **协作测试 34/34 依赖可启动子进程的环境。** 主对话沙箱直接运行时为 31/34：3 例失败均来自测试内 `spawnSync` 子进程被沙箱拦截（MCP stdio 进程、服务重启子进程、manual-relay CLI 子进程），不是断言失败；Worker4 环境可启动子进程，因此 34/34。复跑该套测试需允许子进程，否则应按 31/34 加 3 例环境限制解读。
3. **真实服务证据未在沙箱重跑。** `runs/collaboration/manual/live-check-2026-12-14T15-14-29-471Z.json` 的 24 项断言仍为 `ok=true`；主对话沙箱未重跑 MCP 子进程，故为“证据存在、未独立复现”。
4. **默认库未新增写入。** 复核确认默认库仍为 schema v4、14 任务、9 条 `completed` dispatch、5 条队列行，3 个 Worker 任务保持 `assigned`/`queued`/无 dispatch；本变更没有在默认库派发或验收。
5. **两项未完成项保持未完成。** `tasks.md` 中“主对话在默认库完成一次真实 Worker 交接并验收”与“Host 恢复原生 Thread 工具后回到 native 通道”仍为未勾选：本轮主对话决定不派发默认库旧任务（避免与当前人工提示词序列重复），原生通道仍缺 Host 注入。
