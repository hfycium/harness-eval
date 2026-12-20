# Tasks

- [x] 确认当前运行时没有 Host 原生 Thread send/wait/read 工具，且工作区无法注入 parent pipe。
- [x] 保持 SQLite、看板、事件历史与 FIFO 队列不变，仅新增传输维度。
- [x] `dispatches.transport` 列 + v4 迁移，旧库只补列不改历史行。
- [x] 手动派发复用原有事务 claim、Thread 闸门、FIFO 队首校验与幂等键。
- [x] 统一 RESULT 块与 JSON 信封解析，字段缺失/模板未填/超大回填均拒绝。
- [x] 手动回填只进入 `submitted`，记录 `transport=manual`、`host_verification=none`、回复内容 SHA-256。
- [x] 中继文件：派发包 `runs/collaboration/manual/<dispatch>.handoff.md`，结果 `<dispatch>.result.md`，扫描只读。
- [x] MCP 四个新工具 + HTTP 三个端点 + CLI 五个子命令。
- [x] 看板手动派发/回填入口，前端 build id 递增。
- [x] 自动化回归：FIFO 不抢占、重复拒绝、退回续办、unknown 不重发、重启保留、CLI 全链路。
- [x] 真实服务验证（HTTP + MCP stdio + SQLite + 中继文件），24 项断言通过。
- [ ] 主对话在默认库上完成一次真实 Worker 交接并验收（本变更只提交，验收权在主对话）。
  2026-12-14 主对话决定：默认库 3 个 `assigned/queued` 旧任务与当前人工提示词序列不完全对应，本轮不派发以免重复；先由主对话核对是否重复，再决定迁移或关闭。该项保持未完成。
- [ ] Host 恢复原生 Thread 工具后，选择性回到 `native` 通道并无缝复用同一队列。
  仍缺 Host 注入：当前运行时无 `send_message_to_thread`/`wait_threads`/`read_thread`，`codex_app` 为 disabled/Unsupported，工作区无法自行恢复；需桌面端注入匹配版本 App Tools 与 parent pipe。
