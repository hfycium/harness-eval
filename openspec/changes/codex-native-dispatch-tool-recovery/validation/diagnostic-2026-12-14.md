# 只读诊断记录 — 2026-12-14

## 观察

- 当前 Host 工具目录：没有 `mcp__codex_tui` 或其他 Codex Thread send/wait/read 工具。
- 当前可用协作工具：`mcp__harness_collaboration__*`；三个 Worker 已绑定并排队，派发 attempt 均为 0。
- `codex.cmd --version`：`codex-cli 0.172.0`。
- `codex.cmd mcp list`：`codex_app` 为 disabled / Unsupported；`harness_collaboration` enabled。
- 当前桌面包：`OpenAI.Codex_26.1209.5187.0`。
- Bundled App Tools cache：`26.1209.41427`；插件主配置启用，但其 `.mcp.json` 中 `codex_app.enabled=false`。
- `server.mjs`：依赖 Host 注入 `CODEX_APP_TOOLS_PIPE_PATH`；未提供时返回明确连接关闭错误。
- CLI 尝试清理 `%CODEX_HOME%\tmp\arg0-windows` 时报告拒绝访问，但仍成功运行 `--version` 和 `mcp list`。该警告与缺少 Host 工具目录同时存在，目前没有证据证明它是根因。

## 根因归属

已定位到本次运行环境的 Host 工具注册/parent-binding 通道未向当前会话提供 Codex 原生 Thread API。项目 SQLite、三个任务、绑定信息及 FIFO queued 状态均仍存在。版本差异和 CLI 临时目录权限是待维护方核实的旁路线索，不作为已证实根因。

## 未执行

没有改写 `C:\Users\21157\.codex` 下的配置或插件缓存，没有修改评测数据，没有调用 App Server 直派，没有启动 UI 自动化，没有派发消息。原因是项目和当前 CLI 无法构造 Host 注入的 named pipe；把插件文件手工改为 enabled 不能建立此绑定。

## 定向续接探测

在用户明确要求派发后，对同一组三个用户指定 Thread 执行了 App Server 元数据恢复 `thread/resume`（`excludeTurns:true`，不获取对话 turns）。三个请求全部返回 `thread-store conflict: ... already has an active writer`。这说明桌面 Host 正持有这些会话的写入租约；它不等同于可证明 turn 空闲。继续用 CLI/App Server 创建第二个写入者不安全，因此未发送、未重试，三个 SQLite 队列项仍为 `queued`、attempt=0。

## 下一步验收

在当前桌面 Host 恢复 `codex_tui` 工具目录后，先核对三个 Worker 绑定/队列仍在；由该 Host 对精确 Thread 做 idle 检查和短消息回传。确认发送、wait/read 和 task-thread-turn-message 关联完整后，再从各 Worker 队首显式 claim 并派发。若 Host 仍未注册工具，需从桌面客户端支持/版本渠道修复，不修改用户缓存文件或用第二写入者绕过。

## 平台层复核（同日，Worker 4）

当前运行时的工具目录同时缺少 Codex 原生 Thread send/wait/read 与 `harness_collaboration` MCP；本平台没有“向已有会话发送消息、等待、读取结果”的 API，可用并行机制只有一次性子 Agent（结果仅回到调用方，不产生用户可观察的持久会话）。因此：

- 原生通道在本工作区内不可恢复；恢复须由桌面端注入匹配版本 App Tools 与 parent pipe。
- 不修改插件缓存、不释放其他会话 writer、不绕过权限的判断保持不变。
- 已提供替代通道（手动中继 + 结构化回填），真实验证见 `openspec/changes/collaboration-manual-relay-transport/validation/manual-transport-live-2026-12-14.md`；SQLite、事件历史、FIFO 队列与看板全部保留。

## 2026-12-15 重大更新：CLI 会话工具目录出现原生 Thread 工具

用户在新开的 Codex CLI 会话中要求"只列出工具名"，返回 6 个 `thread_*` 工具：
`thread_read_thread`、`thread_list_threads`、`thread_send_message_to_thread`、`thread_wait_for_thread`、`thread_list_turns`、`thread_get_turn`。

结论修正：

1. **`codex mcp list` 显示 `codex_app: disabled` 不能作为"无原生 Thread 工具"的判定依据。** 会话级工具目录与会话外配置视图是两回事；此前 2026-12-14 的"当前运行时没有这些工具"结论只适用于当时的环境（WorkBuddy 会话），不适用于 Codex CLI/桌面端会话。
2. 工具名带 `thread_` 前缀，与早期记录的裸名（`send_message_to_thread` 等）不同；回传关联仍按 turn/message ID 判断，与名字无关。
3. 目录里出现 ≠ 调用成功。下一步仍需一次只读调用（`thread_list_threads`）与一次无害往返才算恢复完成。
4. 手动中继保留为无 Host 注入环境（如本 Worker 环境）的备用通道。

### 2026-12-15 11:04 追加：只读调用成功

`thread_list_threads` 实调成功（19s），返回对话元数据：Worker 1/2/3 12-14、无害探针对话（Harmless busy message queue probe 2026-12-14）、主对话等，状态 `notLoaded`/`active`，未读取任何正文。工具名实际以 `codex_tui.list_threads` 暴露。发送/等待/读取往返仍待无害 Thread 验证。

### 2026-12-15 11:08 追加：状态词对齐与正文边界

主对话用 `codex_tui.read_thread` 读取测试 Thread 时发现两个接口事实：

1. `turnLimit` 必须在 1-10 之间，缺省/0 会直接报错。
2. 返回的 Thread 状态是 `notLoaded`（未加载进任何会话 = 无写入者），不是早期桌面端记录的 `idle`；且 `read_thread` 天生附带最新消息正文，`maxOutputCharsPerItem:1` 也无法抑制。"不读正文"的边界据此修正为：不读**非目标对话**；目标对话的最新回复本来就是回传验收的一部分。

处置（已实现并回归 35/35）：

- 协作闸门 `observedState` 枚举新增 `notLoaded`，与 `idle` 等价（prepare / prepare_next_queued / prepare_manual_handoff / cancel_unknown 四个工具同步）；`active`、`unknown` 仍拒绝。
- 每次 claim 成功追加 `thread_observation` 派发事件，记录原始状态词与 `idleEquivalent` 标记，不抹掉 Host 原词。
- `prepare_next_queued` 原先把观察词硬编码成 `idle` 再传给底层，已改为透传调用方原始观察。

### 2026-12-15 12:12 追加：无害原生往返成功（CLI 会话）

任务 `adf81fbd-39d3-41db-9d20-09d44b0c8121`（PING-ROUNDTRIP）在默认库完成全链路：绑定 `01a272db-…`（selected_unverified）→ 入队（该 Thread 序号 3）→ `notLoaded` 观察放行 → `thread_send_message_to_thread` 发送一次 → `thread_wait_for_thread` 等待完成 → 回复 task_id 一致（turn `01a277e2-5e1e-7410-84ba-047466337276`，message `msg_0e8febfe…7b0`）→ 首次 complete 因 result 缺 `modified_files` 被拒（`INVALID_NATIVE_RESULT`，信封校验在真实链路生效）→ 补全后回填成功，任务 `submitted`，dispatch `result_pending_review`，幂等键 `queue-c94cb560-49a1-4408-8e0e-d5ffb9c88cfa-1`。

重复 prepare（队列头接口）返回 `QUEUE_ITEM_REQUIRES_RECONCILIATION` 且不重发——与 2026-12-14 桌面端 FIFO 探针行为一致，串行闸门生效。主对话未自动验收；Worker 1-3 未触碰。

### 2026-12-15 12:14 追加：验收完成，原生通道恢复闭环

主对话人工验收 PING-ROUNDTRIP：任务 `accepted`（revision 104），dispatch `4dd90555-…` 变 `completed`。幂等键专项检查（`collab_prepare_native_dispatch` + 原键 `queue-c94cb560-…-1`）返回 `IDEMPOTENCY_KEY_ALREADY_CLAIMED` 并指向原 dispatch，未创建新派发。至此：工具目录 ✓、只读调用 ✓、真实发送/等待/读取往返 ✓、结构化回填与人工验收 ✓、队列头不抢占 ✓、显式幂等键不重发 ✓。tasks.md 仅剩"Worker 1-3 旧任务核对重复性后派发"一项未完成。
