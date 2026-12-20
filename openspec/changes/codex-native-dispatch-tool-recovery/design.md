# 设计

## 诊断结论（2026-12-14）

当前运行时的 `ALL_TOOLS` 不含 `mcp__codex_tui`、`send_message_to_thread`、`wait_threads` 或 `read_thread`。`codex mcp list` 显示用户级 `codex_app` 状态为 `disabled / Unsupported`；本地 `codex-app-tools` 插件缓存中的 `.mcp.json` 将该 server 明确设为 `enabled: false`。用户级插件总开关虽为 enabled，但这不等价于 MCP server 已接入当前 Host。

插件 `server.mjs` 源码要求 Host 注入 `CODEX_APP_TOOLS_PIPE_PATH`，并用它建立到桌面 Host 的 native pipe。没有该 pipe 时请求会报 `Codex did not provide CODEX_APP_TOOLS_PIPE_PATH to the app tools MCP.` 因此仅把 `.mcp.json` 的 `enabled` 改为 true，不能恢复 Host 通道；它只是绕过禁用标记，不能提供 parent binding。

本机观察到 Codex CLI `0.172.0`、桌面包 `26.1209.5187.0`、App Tools 插件缓存 `26.1209.41427`。版本号不一致是需要 Host/插件维护方确认的线索，当前不足以单独认定为根因。

此前桌面 Host 曾注入 `mcp__codex_tui` 并完成真实无害 Thread 往返；本次工具目录没有注入。现有证据将故障定位在当前会话的 Host tool registration/binding 层，而非协作 SQLite、持久队列或任务数据。

## 修复边界

1. 由 Codex Host 在受支持的 profile 下加载匹配版本的 App Tools，并注入 parent pipe 与 `codex_tui` 工具目录。
2. 验证必须在当前主对话的实际工具目录完成；外部 CLI 的 `codex mcp list` 只能证明 MCP 注册状态，不能代替 Host 工具可用性。
3. 工具恢复前，任务只允许保留在 queued；不调用 `collab_prepare_next_queued_native_dispatch`，因为它要求对精确 Thread 新近观测为 idle，且缺少原生读取工具无法满足此前提。
4. 恢复后先对已绑定的专用无害测试 Thread 做一次只读状态检查和一次明示授权的短消息往返，确认 turn/message 关联和回传；之后再派发 Worker 队列。

## 用户级配置风险

不编辑插件缓存中的 `.mcp.json`：它是 Host 打包/管理的 server 描述。手动设 `enabled=true` 既没有 native pipe，也无法使当前对话的已建立工具目录热更新；还可能启动一个无法连接 Host 的独立 MCP 子进程。安装更新、缓存重建或 profile 切换应由 Codex 客户端支持的设置/更新路径完成。
