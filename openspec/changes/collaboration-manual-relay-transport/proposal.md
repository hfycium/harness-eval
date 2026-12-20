# 手动中继传输：无 Host 原生 Thread 通道时的协作替代

## Why

协作任务已持久化到 SQLite，FIFO 队列、幂等派发、结构化回传与人工验收都已实现，但当前运行环境的主对话工具目录没有 `send_message_to_thread`、`wait_threads`、`read_thread`。此前诊断把故障定位在 Host 工具注册/parent-pipe 绑定层，工作区无法自行恢复；而用户当前的协作方式是人工搬运提示词。

因此需要一个与现有 SQLite、事件历史、FIFO 队列和看板共存的替代传输通道：由主对话生成可复制的派发包，由人工把提示词交给独立 Worker，再把 Worker 的 RESULT 回填为结构化结果。该通道必须遵守与原生通道相同的 claim、FIFO、幂等、fail-closed 和人工验收边界，并且不能伪造 Host turn/message。

## What Changes

- 新增 `manual-relay.mjs`：派发包生成、统一 RESULT 块解析、中继文件读写、内容哈希与长度上限。
- 新增 MCP 工具 `collab_prepare_manual_handoff`、`collab_read_manual_handoff`、`collab_submit_manual_result`、`collab_scan_manual_relay`。
- 新增 `manual-relay-cli.mjs`：`handoff / read / template / submit / scan`，供没有 MCP 的 Worker 对话走文件中继。
- `dispatches` 增加 `transport`（`native` / `manual`），schema 升到 v4；旧库自动补列。
- HTTP 增加 `/api/manual/handoff`、`/api/manual/result`、`/api/manual/status` 与 `enqueueThreadTask` 命令。
- 看板任务详情增加“生成手动派发包”“回填 Worker 结果”，并递增前端 build id。
- 手动派发**不写** `thread_bindings.verified_at`，回填记录 `host_verification: none`，提交后只到 `submitted`。

## Non-Goals

- 不恢复或伪造 Host 原生 Thread 工具；不修改插件缓存、不释放其他会话 writer、不绕过权限。
- 不引入 LangGraph、后台 Worker 池或跨会话自动唤醒。
- 不改评测记录页面、评测数据、Runner 和评分器；不启动产品评测；不提交或推送 Git。
- 不自动验收任何结果。
