# Tasks

- [x] 只读检查当前运行时是否暴露 Codex Thread 发送/等待/读取工具。
- [x] 检查 active Codex profile 的 MCP 注册状态及 `codex_app` 禁用状态。
- [x] 检查 bundled App Tools manifest 和 native parent-pipe 必需条件。
- [x] 区分项目队列/SQLite 与 Host tool registration 故障层。
- [x] 保留任务队列，不调用未经 idle 验证的派发接口。
- [x] 在受支持的 Codex Host 中恢复匹配版本的 App Tools/native Thread 工具注入。
- [x] 在当前主对话确认 `send_message_to_thread`、`wait_threads`、`read_thread` 可调用。
  2026-12-15：CLI 新会话工具目录出现 `thread_*` 六件套（send/wait/read/list_threads/list_turns/get_turn）；`thread_list_threads` 只读调用成功，返回 9+ 个对话元数据（含 Worker 1/2/3 与无害探针对话，均 notLoaded；正文未读取）。注意 `codex mcp list` 的 `codex_app: disabled` 不能作为判定依据。
  仍缺：发送→等待→读取的一次完整往返。
- [x] 使用已绑定的无害测试 Thread 完成一次消息往返和结构化回传验收。
  2026-12-15：PING-ROUNDTRIP 任务 `adf81fbd-39d3-41db-9d20-09d44b0c8121` 在默认库全链路通过——`notLoaded` 观察放行、原生发送/等待/读取、回传 task_id 一致（turn `01a277e2-5e1e-7410-84ba-047466337276`、message `msg_0e8febfe…7b0`）、信封校验先拒缺字段（`INVALID_NATIVE_RESULT`）后补全回填、任务 accepted（revision 104）、dispatch completed。重复派发双实机证据：队列头 `QUEUE_ITEM_REQUIRES_RECONCILIATION`（不抢占）+ 显式幂等键 `IDEMPOTENCY_KEY_ALREADY_CLAIMED`（不重发）。详见 diagnostic-2026-12-14.md 2026-12-15 各节。
- [ ] 之后按 FIFO 顺序派发三个 Worker 任务，并核对 queued -> claimed -> completed 状态。
  前置：主对话先核对 Worker 1-3 旧任务与当前人工提示词序列是否重复，再决定派发方式（原生或手动中继）。

## 2026-12-14 补充结论

- [x] 复核当前运行时：既没有 Codex 原生 Thread 工具，也没有可用的 `harness_collaboration` MCP；本平台不提供“向已有会话发送/等待/读取”的 API（子 Agent 是一次性的，不产生可观察会话）。
- [x] 判定原生通道在工作区内不可恢复：插件 `server.mjs` 依赖 Host 注入的 `CODEX_APP_TOOLS_PIPE_PATH`，`codex_app` 仍为 disabled/Unsupported；未改插件缓存、未释放其他会话 writer。
- [x] 提供可用替代通道并完成真实验证：见 `openspec/changes/collaboration-manual-relay-transport/`。
- [ ] Host 恢复原生工具后，原排队任务可选择性改走 native 通道；队列、幂等键与验收闸门已在 manual 通道中保持同构。
  2026-12-15：CLI 会话已实测原生 `thread_*` 工具可用并完成无害往返；本项剩"Worker 1-3 旧任务核对重复性后择路派发"。
