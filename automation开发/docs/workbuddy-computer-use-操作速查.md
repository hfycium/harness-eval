# WorkBuddy Computer Use 操作速查

用于后续 Codex 会话继续操作这台机器上的 WorkBuddy。记录的是 2026-12-08 实测环境；每次仍要重新确认窗口和队列状态。

## 这次确认的连接状态

- WorkBuddy 5.9.2 正在用户可见桌面运行。已安装的 `windows-computer-use` MCP 能读取其窗口、UIA 控件和截图。
- WorkBuddy「MCP 服务管理」中，`harness-eval-task-queue` 显示绿色，`3/3 个工具已启用`。这只证明 Connector 已加载，不能证明新对话已成功调用，更不是 WorkBuddy 内部轨迹。
- 定时任务页当时为：总数 1、启用 0、暂停 1。暂停项是原有签到任务。新建表单支持「单次」，权限默认显示「允许完全访问」。本次没有保存或启用。
- 旧合成 run `2026-12-07T092536-100Z-workbuddy-runner-smoke-workbuddy-665940db` 只读状态为 pending=true、claimed=false、results=false、expired=false。**在确认消费者停止并处理该项前，不调用 `claim_next_task`、不发布后续任务。**

## 桌面连接：先判定是不是同一桌面

1. 普通沙箱里的 PowerShell/Node 运行在 `WinSta0\\CodexSandboxDesktop-*` 隔离桌面；它可能看到 0 个窗口、空截图或无效桌面句柄。这不代表 WorkBuddy 没开。
2. 读取用户可见桌面时，使用已安装的 Windows Computer Use MCP。当前会话若没有直接暴露 MCP 工具，可在 WorkBuddy 插件目录启动 stdio MCP server，再发 JSON-RPC `initialize`、`notifications/initialized` 和 `tools/call`。本次实际调用的是 `windows_computer_use_health`、`windows_computer_use_snapshot`、`windows_computer_use_find`、`windows_computer_use_click` 和 `windows_computer_use_keypress`。
3. 本机当前插件目录为 `C:\Users\21157\.codex\plugins\cache\computeruse-workspace\windows-computer-use\0.1.2\mcp`；升级后先从 Codex MCP 配置确认实际路径和版本，不要硬编码旧版本。
4. 先用 health/list-windows 确认 `activeWindow.name`、`processId`、`nativeWindowHandle`、前台焦点，再把当前进程 ID 传给后续调用。PID/HWND 每次启动会变，不要长期复用本次的 `37704` / `984044`。
5. 此次普通沙箱访问隔离桌面、Computer Use MCP 访问用户桌面；因此后续不要再让用户重复开 WorkBuddy 或切换前台。若 health 返回的活动窗口不是 WorkBuddy，先 activate 明确的 WorkBuddy 窗口，再观察。

## 低 token 的观察顺序

- 先用 `windows_computer_use_find` 查一个关键词（例如 `harness-eval-task-queue`、`定时任务`、`取消`），设定 `scope=active_window` 和当前 `processId`；只输出命中元素及 bounds。
- 仅当 UIA 找不到控件或页面布局有歧义时，再取 `scope=active_window` 截图。避免打印整个桌面快照、树和 base64；全桌面截图本次是 6144×2191，输出很大。
- 优先用新鲜 UIA `elementId` 操作按钮。元素 ID 随页面变化，点击或导航后必须重新 snapshot/find，不复用旧 ID。
- Chromium 内容有时只部分暴露在 UIA；需要结合窗口截图。坐标可能受 DPI/多显示器缩放影响，点之前先核对 bounds/窗口命中，点之后马上复查状态。
- 操作完成后确认实际页面状态，不把 MCP 的 `click ok` 回执当作页面已变更或任务已运行。

## 安全与验证边界

- Harness Connector 有 `claim_next_task` 领取副作用。先按 `automation开发/connectors/workbuddy-eval/queue-manage.mjs status --run-id <id>` 查询特定 run；不可为“测连接”而试调 claim。
- pending 非空时先检查 WorkBuddy 旧会话及其他消费者；只有能确认停止后，才按队列生命周期脚本所需参数处理旧任务。不要直接删除/移动 pending 文件。
- 新任务只用合成任务。WorkBuddy 调度表单上的「允许完全访问」属于产品权限，不是隔离工作区；不确认权限范围前不点保存/信任。单次频率也只说明调度方式，不证明会自动启用 MCP 或采集完整轨迹。
- 验收至少分别记录：Connector 已加载、在新对话中工具列表可见、实际安全工具往返、模型实际执行、产物哈希回收、运行时间/轨迹证据。任一步未测都标为未验证。

## 本次工具结果的简短回看

- `windows_computer_use_health`：`activeWindow=WorkBuddy`、`hasKeyboardFocus=true`，进程 PID 37704、HWND 984044。
- WorkBuddy MCP 管理页截图：`harness-eval-task-queue` 绿色，3/3 工具已启用。
- `queue-manage.mjs status --run-id 2026-12-07T092536-100Z-workbuddy-runner-smoke-workbuddy-665940db`：仍 pending；未 claim、未清理。
- 新建定时任务表单仅做只读观察后取消；没有创建新定时任务，没有执行正式题、评分或 Connector 工具调用。

## 2026-12-08 补充：前台与发送动作的失败模式

- WorkBuddy 可能最小化而仍能被列出；`activate_window` 回执不代表窗口已显示或拥有焦点。检查 `IsIconic`、最新 `GetWindowRect`、前台 PID 与实际截图。多显示器/DPI 会让屏幕坐标和窗口边界不直观，恢复或最大化后必须重新读取 bounds。
- Windows Terminal 或 Edge 覆盖发送按钮时，点击回执仍可能成功但点击落到遮挡窗口；点击后要检查 WorkBuddy 对话记录和 Connector 队列状态。UIA 内容树可能只有稀疏的 Chromium `Document` 节点。
- 本次三个 synthetic Runner（300 秒、900 秒、被停止的一轮）都未产生 claim/result；三项都按 `queue-manage.mjs expire` 归档，不能算产品验收。Connector 的绿灯/3-of-3 enabled 只证明已加载。
- 当前无可复制的成功发送坐标或自动触发脚本。避免用旧 PID/HWND/坐标；改为先确保遮挡窗口不在目标位置，再做一次受控合成操作，且通过新消息气泡、Connector 实际调用记录、claimed/result 队列状态多点确认。