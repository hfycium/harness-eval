# 默认 SQLite 与 Host 配置续验（2026-12-12）

## 执行摘要

- 默认本机协作服务已启动，PID `60572`，只监听 loopback `127.0.0.1:8787`；`/api/health` 返回 `ready`、存储类型 `sqlite`。
- 默认数据库已初始化：`%LOCALAPPDATA%/HarnessEval/collaboration.sqlite`。HTTP 看板服务与 MCP stdio 入口按实现使用同一默认数据库。
- 在默认数据库建立了仅用于接线验收的任务 `2c8960bf-cb9d-4f5d-b93f-0146196f8369`，标题带 `HOLD NO DISPATCH`，状态 `ready`，revision `3`，绑定到此前已授权的专用无害 Thread `01a26a93-ad02-7b10-87fc-6bdd84a0c99a`，binding 为 `selected_unverified`。
- 当前任务没有 dispatch 记录。没有向 Thread 发送消息，因此消息未送达、执行未开始、结果未提交、主对话未验收。绑定只供后续接线核验，不能视作发送授权。

## 看板与默认库核对

1. 服务健康检查返回成功，页面资源 `/collaboration.html` 和 `/collaboration.js` 可由同源服务提供。
2. 使用本机 session API 创建任务、推进到 `ready` 并确认绑定；随后从 `/api/state` 读取到相同 task ID、revision 和 Thread 投影。
3. `/api/tasks/<task-id>/dispatches` 返回空列表，确认没有触发派发。
4. 默认数据库路径来自服务默认解析规则（`LOCALAPPDATA/HarnessEval/collaboration.sqlite`），未设置 `COLLAB_DB_PATH`。

## MCP 进程级核对

对本机 `node automation开发/collaboration/local-service.mjs --mcp` stdio 入口发送旧版 MCP `initialize`、`tools/list` 和只读 `collab_get_task`：

- `initialize` 返回 `2025-11-25`，serverInfo `harness-collaboration 0.1.0`。
- `tools/list` 返回 14 个工具，包括 `collab_get_task`、`collab_prepare_native_dispatch`、`collab_complete_native_dispatch`。
- `collab_get_task` 返回预期 task ID、revision 3、Thread 绑定和空 dispatch 列表。

这证明本地 MCP 服务能够读写同一个默认 SQLite，且 stdio 工具可调用；它**不等于** Codex Host 已发现或调用该 MCP server。

## Codex 配置来源及发现结果

- 当前命令解析到 `D:\npm-global\codex.cmd`，该 CLI 报告版本 `codex-cli 0.172.0`；当前 PowerShell 用户为 `C:\Users\21157`，shell 未显式设置 `CODEX_HOME`。
- 活跃 Codex App Server 进程可执行文件位于 `E:\.codex\packages\app-server-daemon\releases\0.177.3-x86_64-pc-windows-msvc\bin\codex.exe`。以 `CODEX_HOME=E:\.codex` 启动该版本的隔离 App Server 后，`initialize` 明确返回 `codexHome=E:\.codex`。
- 以 `CODEX_HOME=E:\.codex` 运行 CLI `mcp list/get`，看到 `harness_collaboration` 已启用，传输为 stdio，命令指向本仓库 `local-service.mjs --mcp`。对话最初修改的 `C:\Users\21157\.codex\config.toml` 与 `E:\.codex\config.toml` 当前 SHA-256 相同；当前 Host 实际有效根按进程路径及隔离 App Server 初始化结果确认为 `E:\.codex`。未复制或输出任何凭据。
- 新建的隔离 Codex App Server 0.177.3 对 `mcpServerStatus/list` 成功发现 `harness_collaboration`，返回 19 个工具定义，包含 `collab_get_task`。这证明真实生效 profile 中的 MCP 注册可被该 Host 发现。
- 隔离 App Server 的只读 `thread/read(includeTurns:false)` 对已授权原生测试 Thread 返回 `notLoaded`；`mcpServer/tool/call` 随后以 `thread not found` 拒绝。该独立 App Server 不持有主对话/原生 TUI 的 Thread 注册，故没有执行 Host `collab_get_task`。本地 MCP stdio 已直接对默认 SQLite 成功调用同一只读工具。没有新建 Thread、派发任务或发送消息。
- 当前主对话工具目录仍没有 `collab_*` 工具；现有客户端相关进程早于配置接线，本轮不重启它。剩余步骤是用户方便时重载/重启当前客户端，然后由主对话在自己的 Thread 上只读 `collab_get_task`。

结论：默认库、服务、看板同步、本机 MCP 只读工具、有效 profile 注册及隔离 Host 工具发现均通过；**当前主对话尚未加载新工具，且独立 App Server 不能代替当前原生 TUI Thread 完成工具调用**。验收任务保持 `ready`、无 dispatch。

## 最少人工操作与下一步

在方便且无未保存/活跃工作的时点，用户重启或重新加载当前 Codex 客户端，然后在主对话检查是否出现 `collab_list_tasks`；无需提供配置内容或凭据，无需重复登记或重新绑定 Thread。工具出现后，先对现有 task ID 执行只读 `collab_get_task`，确认状态仍为 `ready`、dispatch 列表为空；不得派发本验收任务。

后续主对话接线验收须分别记录：Host 发现工具、只读调用默认库、任务可见于看板、消息送达、执行开始、结果提交、主对话验收；任一阶段不得用后一阶段推定前一阶段已完成。
