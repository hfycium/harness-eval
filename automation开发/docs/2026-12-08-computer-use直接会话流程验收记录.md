# Computer Use 直接会话流程验收记录（2026-12-08）

## 方向调整

普通产品任务由 Computer Use 直接创建新会话、输入提示、附加任务材料并提交。Harness Connector 不作为普通任务触发器；它继续用于 Connector/MCP 工具能力专项评测，以及需要验证队列领取、工具调用参数和返回值的场景。

本记录只覆盖非计分合成任务准备，不触发正式评测题，不调用答案或评分器。

## 本轮变更

- `tools/computer-use-trigger.mjs`：由“先发队列任务、再点击产品领取”改成直接 GUI 操作。它不再启动 Runner 或要求队列环境变量；先检查唯一可见窗口与前台进程，再尝试新会话、输入提示和提交。
- `configs/computer-use-profiles.example.json`：记录产品窗口和控件校准状态。未校准的新会话/输入/附件控件会在操作前拒绝执行。
- `tools/computer-use-trigger.mjs run --input-file ...`：仅当 profile 已提供附件入口坐标时才会继续；提交前会尝试经 GUI 附件入口逐个附加路径。当前附件结果仍要求视觉核对。

没有修改 Runner、共享 adapter、总看板、评测总结或周报。现有 Connector 队列实现与历史运行未改写。

## 实测与限制

### 豆包工作

- 可见窗口：`豆包工作`，进程 PID `23276`。
- 已通过 GUI 观察到侧栏“新工作任务”、空白会话、输入框、运行环境选择、“项目”选择和提示区中的“添加资料”字样。
- “+”弹出本地/云电脑运行环境；“项目”用于选项目。它们不是已确认的附件文件选择入口。
- Computer Use 截图中网页内容可见，但 UI Automation 树只返回稀疏框架节点。
- Computer Use 点击回执没有稳定触发/确认附件选择器；因此附件和新会话 GUI 坐标仍未校准。profile 已将这些坐标置空，脚本会拒绝运行，不把路径当作已上传。
- 随后用户在客户端手动完成合成验证。当前截图可见附件卡片 `input.txt`、提示“请读取附件，并且只逐字回复文件内容。”和回复 `HARNESS_EVAL_DOUBAO_INPUT`。该往返验证成功，但不是脚本自动化成功。
- 合成输入：`cases/smoke/doubao-work-connector/input.txt`，SHA-256 `8a28c9f2e74a62bf2d19f230acf2ce0526dbe4a691ec9ffadce86cb4a7b06cb`。
- 可见回复文本 SHA-256（UTF-8，不含换行）：`dcd9028ebd25c901ea9118458097f98cd550f3a020684cfce4de1c5b9315ccfe`。
- 这次是客户端人工任务，没有通过 Runner 创建记录；`run_id`、准确开始/领取/提交/结束时间和附件上传动作时间均为 `unknown`。界面显示回复时间为当天 20:43。未运行评分器。
- 产品内部工具轨迹、会话 ID、token、提交结束时间、产物收集和宿主评分均为 `unknown/unavailable`。

### WorkBuddy

- 本轮没有找到可见的 WorkBuddy 顶层窗口，也没有完成新会话或附件控件校准。
- 之前两次合成队列触发都没有形成 Doubao 领取；对应 run 已按既有记录过期，不计分。本轮直接会话代码不再沿用该队列触发方式。
- WorkBuddy 的外部路径读取风险仍存在；在隔离能力验证前不得附加或引用正式答案、历史运行或评测材料。

## 自动化状态划分

| 能力 | 状态 | 证据/缺口 |
|---|---|---|
| Computer Use MCP 通信 | 实测可用 | 已连接 MCP 并读取 Doubao 截图、窗口树；工具调用只证明 GUI 动作请求/回执 |
| 豆包打开空白任务会话 | 曾观察到 | 已观察到空白欢迎页和“新工作任务”入口；本轮没有确认会话身份变化 |
| 豆包提示输入/提交 | 人工验证通过 | 用户在客户端发送合成提示并收到预期回复；Computer Use 脚本未自动提交 |
| 豆包文件上传 | 人工验证通过、脚本未接通 | 截图可见 `input.txt` 卡片；Computer Use 坐标和附件入口未校准 |
| WorkBuddy 新会话/上传 | 未验收 | 当前无可见窗口及校准 profile |
| 可见 GUI 操作轨迹 | 可采集一部分 | 新脚本写入 Computer Use 调用和参数；不是产品内部完整轨迹 |
| 任务完成、产物与哈希 | 未接通 | 直接 GUI 当前没有完成检测或下载/导出绑定 |
| token 来源 | unknown | 产品界面和本地可用轨迹没有提供可信用量 |
| 宿主侧计分 | 未接通 | 当前直接会话 helper 不调用 Runner 归档/评分流程 |
| 多任务串线隔离 | 未验收 | 尚未完成连续任务端到端验证 |

## 检查命令与结果

- `node --check automation开发/tools/computer-use-trigger.mjs`：通过。
- `node automation开发/tools/computer-use-trigger.mjs --help`：通过，显示直接会话模式，不依赖队列。
- `HARNESS_WINDOWS_COMPUTER_USE_ROOT=... node automation开发/tools/computer-use-trigger.mjs preflight --product doubao-work`：通过；识别唯一可见窗口 `豆包工作`，PID `23276`。
- 未运行项目测试；脚本没有提交提示词。用户已手动完成一条非计分合成任务；未调用评分器。

## 给主对话的交接

目标架构应使用一套 Computer Use 执行器、两套产品 profile；Runner 继续负责每个运行的 run_id、时间、任务快照、产物哈希、原始评分与错误记录。Doubao 已有人工合成附件往返证据；下一步需要校准当前多屏幕坐标与附件文件选择动作，再由脚本重跑同一合成验证，确认不同运行的新会话隔离。随后在 WorkBuddy 可见窗口上重复，并专项验证其越界文件读取。自动完成与 Runner 的 host-side run record/评分器尚未接通。
