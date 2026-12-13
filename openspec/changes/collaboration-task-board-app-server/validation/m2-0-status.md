# M2-0 与真实派发状态

## 默认 SQLite 与 Host 配置续验（2026-12-12）

默认服务和用户库中的无派发接线任务已建立；本地 MCP stdio `tools/list` 与只读 `collab_get_task` 可访问相同任务。有效 profile 已定位为 `E:\.codex`，该 profile 的隔离 Codex App Server 发现 `harness_collaboration` 及 19 个工具。独立 App Server 不认识原生 TUI 测试 Thread，因此未通过它调用任务工具；当前主对话仍需在不打断活跃会话的前提下重载后，由主对话 Thread 只读调用。验收任务保持 `ready`，无 dispatch、无消息发送、未开始执行、未提交结果、未验收。详见 [默认 SQLite 与 Host 配置续验](./default-host-acceptance-2026-12-12.md)。

2026-12-12 的逐项 PASS/FAIL/BLOCKED 结果见 [通信与权限门槛核验](./m2-0-communication-2026-12-12.md)。
同日后续协议决策和 MXC 单命令诊断见 [M2-0 follow-up](./m2-0-followup-diagnostic-2026-12-12.md)。

## 原生普通对话路径复测（2026-12-12）

后续架构修订已在用户先前授权创建的无害 Thread 上完成 Host 原生 `read_thread` → SQLite/MCP claim → `send_message_to_thread` → `wait_threads`/目标结果读取 → SQLite 结构化提交 → 主对话接受。task/thread/dispatch/turn/message ID 全部绑定，重复 claim 拒绝二次发送。证据见 [真实原生 Thread 往返](./native-thread-live-e2e-2026-12-12.md) 和 JSON 机器记录。该结果不代表 App Server `thread/resume` 或 `turn/start` 已通过，也不改变评测文件隔离门禁。

## 已核验的本机接口

- 本机 `codex --version` 返回 `codex-cli 0.172.0`；`codex app-server --help` 将 App Server 标记为 experimental。
- 使用 `codex app-server generate-json-schema --experimental` 导出 schema 到本目录 `codex-cli-0.172.0-schema/`，并从导出的合同摘录到 `app-server-contract-0.172.0.json`。
- 本机 App Server 子进程 initialize 握手：**通过**。没有调用任何 Thread 方法。
- schema 中存在 `thread/list`、`thread/read`、`thread/resume`、`turn/start` 和 `turn/completed`。`thread/list` 的 schema 说明 `currentAccountOnly` 默认 false，并支持分页/查询；本次没有调用，避免枚举私人 Thread。`thread/read` 支持只读元数据（`includeTurns:false`），`thread/resume` 支持 `excludeTurns:true`，但目标 Thread 操作尚未实测。
- `turn/start` 合同包含 `threadId`、`input`、`clientUserMessageId`，并允许 `sandboxPolicy` 覆盖（`readOnly`、`workspaceWrite`、`externalSandbox`、`dangerFullAccess` 等）。当前 Dispatcher 没有传 `sandboxPolicy`，因此会继承 Thread/profile 权限；当前有效权限及文件/网络隔离未核实。
- 终态 schema 为 `turn/completed`，包含 `threadId`/`turn`；status 枚举为 `completed`、`interrupted`、`failed`、`inProgress`。实现将未知或非终态值保存为 `unknown`，不自动重试。
- 在临时 `CODEX_HOME`、临时 SQLite 下，由真实 Codex App Server Host 启动项目 MCP stdio server；`mcpServerStatus/list` 成功连接并返回 14 个工具。未调用 `mcpServer/tool/call`，因为其要求 Thread ID；没有模型请求。
- 对项目 MCP stdio server 直接发送 MCP `2026-07-28` 的 `server/discover`：**失败（当前不支持）**，返回 JSON-RPC `-32601 Method not found`。因此该服务经 legacy `initialize` 路径与当前 App Server Host 兼容，但不兼容现代 lifecycle。Host 是否会自动探测并回退未单独捕获；现代路径不作为本轮通过项。

## 阻塞项

1. **客户端人工可见性仍待核：**已复用指定的专用无害 Thread 并验证 Host 返回及任务结果；尚无真人现场查看桌面客户端实时呈现或手动干预，因此不声称 UI 观察/干预验收完成。协作页现可通过显式粘贴 Thread ID 和授权勾选绑定；页面不枚举 Thread、不读取历史。
2. **需要隔离验收：**当前 Windows MXC 探测失败 `0x80070002`，elevated 状态未确认，严格文件访问 canary 未通过。Dispatcher 未为 `turn/start` 设定 `sandboxPolicy`，会继承 Thread/profile 权限。不能声称 Thread 提供文件权限隔离；真实评测文件任务仍禁止派发。
3. **本机日常 Host 接入仍待做：**原生闭环测试期间，协作 MCP stdio 在本机独立运行，并以 MCP `tools/call` 操作临时 SQLite；当前 Codex Host 尚未注册项目 MCP，默认用户数据库也不存在，所以每次从主对话使用持久协作看板的配置尚未完成。现有 App Server 的 legacy 工具发现可用；现代 `server/discover` 仍返回 `-32601`，不兼容只接受 modern lifecycle 的客户端。[官方版本说明](https://blog.modelcontextprotocol.io/posts/2026-07-28/)

## 派发门禁与恢复规则

App Server 真实评测派发门禁仍须显式设置 `COLLAB_APP_SERVER_VERIFIED=1`、`COLLAB_ISOLATION_CANARY_PASSED=1` 和 `COLLAB_ALLOW_REAL_DISPATCH=1`，并核验 sandbox/canary；当前仍关闭。此次 native smoke 只发送无害合成文字，没有读取/写入评测数据。Native 主对话派发也仅应面向明确绑定、已核验 idle 的协作 Thread；不能将 Thread 绑定等同权限隔离。

任务 ID 为本地任务主键；一个任务最多关联用户显式选择的 Thread ID；每次外部发送有单独 dispatch ID 与 idempotency key；App Server 返回 turn ID 后写入该 dispatch。Thread busy/未知、`turn/start` 后断联、意外终态、缺失 turn ID/完成通知、超时或进程重启均标记 `unknown`/`blocked` 并追加事件，禁止自动重发或创建替代 Thread。服务启动时将确认已失去 owner 进程的活动派发恢复为 `unknown`。主对话仍需人工验收提交结果。

此前 App Server 静态/初始化检查没有 Thread 调用；本日后续另有原生普通 Thread 真实通信记录，二者不可混称。没有执行产品评测或访问评测输入/结果数据。`mxc` + `:workspace` 启动探针仍复现 `0x80070002`；实际设备版本核对和 MXC 根因待用户/管理员协助，与普通 Thread 通信优先路径分开处理。
