# M2-0 通信与权限门槛核验（2026-12-12）

本轮只核验接口和隔离状态；不创建 Thread，不运行模型任务，不访问评测文件。临时 Host 检查使用独立 `CODEX_HOME` 和临时 SQLite，退出后清理临时目录。

| 检查 | 状态 | 证据/说明 |
|---|---|---|
| 本机 Codex CLI 版本 | 通过 | `codex-cli 0.172.0`；CLI 将 App Server 标为 experimental。 |
| App Server 启动/initialize | 通过 | 真实本机 App Server stdio 子进程完成 initialize；未调用 Thread API。 |
| `thread/list` 能力 | 通过（静态）/未调用 | CLI schema 有该方法；`currentAccountOnly` 默认 false，支持分页和查询。为避免枚举私人 Thread，本轮没有调用。 |
| `thread/read`、`thread/resume` 能力 | 通过（静态）/真实调用阻塞 | schema 有方法；目标 Thread ID 未提供，未对任何真实 Thread read/resume。 |
| `turn/start` 能力 | 通过（静态）/真实调用阻塞 | schema 要求 `threadId`、`input`，支持 `clientUserMessageId`。真实 turn 需要指定现有 Thread，未发送。 |
| `turn/completed` 关联 | 通过（mock）/真实通知阻塞 | mock 覆盖 thread/turn ID 关联；没有真实 turn，所以没有真实完成通知。 |
| Codex App Server Host 连接项目 MCP | 通过（旧式 stdio） | 临时 profile 启动项目 MCP server；`mcpServerStatus/list` 返回 `harness-collaboration` 与 14 项工具定义。没有工具调用或模型请求。 |
| MCP `2026-07-28` `server/discover` | 失败（项目端不支持） | 直连项目 MCP stdio 发送该方法，返回 JSON-RPC `-32601 Method not found`。Codex Host 是否先探测再回退未单独捕获。官方版本改用无初始化握手和 `server/discover`。[MCP 官方说明](https://blog.modelcontextprotocol.io/posts/2026-07-28/) |
| App Server MCP `tools/call` | 阻塞 | 当前 App Server RPC 要求既有 `threadId`；没有用户指定 Thread，因此没有调用。 |
| `sandboxPolicy` 能力 | 通过（静态） | `turn/start` schema 支持 `readOnly`、`workspaceWrite`、`externalSandbox`、`dangerFullAccess` 等策略。 |
| 当前有效沙箱/评测文件隔离 | 阻塞 | Dispatcher 不传 `sandboxPolicy`，会继承 Thread/profile 设置；当前有效策略没有核实。Windows MXC 探测 `0x80070002`，elevated 未确认，严格文件/网络 canary 未通过。 |
| 真实派发开关 | 关闭 | `COLLAB_APP_SERVER_VERIFIED`、`COLLAB_ISOLATION_CANARY_PASSED`、`COLLAB_ALLOW_REAL_DISPATCH` 当前未设置；没有修改开关。 |
| 评测数据与产品执行 | 未触碰 | 没有启动评测任务、没有调用模型、没有读写 cases/runs/scores。 |

## 结论

Codex App Server 本身可启动；当前 Host 能通过 legacy MCP stdio 初始化并发现项目工具。项目 MCP server 不支持 MCP 2026-07-28 的 `server/discover`，现代生命周期为失败项。由于没有用户选择的 Thread，thread-specific read/resume/MCP tool call/turn-start 仍阻塞；由于沙箱策略未显式固定且 canary 未通过，真实派发继续禁用。

下一步只需用户提供一个**已有普通 Codex 对话的 Thread ID**，用于定向只读核验及获批的无害消息测试；不要提供评测任务 Thread。真实评测派发还需单独完成 Windows MXC/elevated 与严格文件/网络隔离 canary，并实现/验证 Dispatcher 显式 `sandboxPolicy` 后再评估是否开放门禁。
