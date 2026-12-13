# WorkBuddy Connector 自动化开发记录（2026-12-07）

## 现状与范围

开始前执行 `git status --short`：仓库存在大量既有修改及未跟踪文件，适配器、Runner 和自动化说明均有既有修改；本轮未覆盖或回滚它们。现有 OpenSpec `product-automation-queue-scoring` 和 `product-run-isolation` 覆盖本项，不新增变更。本记录不代表阶段验收完成。

## 能力与证据

- 历史 WorkBuddy 合成领取、提交、回收已实测一次；历史非计分金丝雀 run `2026-12-06T041613-272Z-isolation-probe-local-workbuddy-d03934d6` 三处工作区外金丝雀均可读，涉及评测材料和旧运行所在区域；不应认定盲测隔离成立。未用真实答案内容进行探针。
- Runner 和队列适配器代码已有发布、领取检测、提交检测、产物归档及哈希、回执与归档比对；宿主评分器单独运行，合成验证不计正式分。当前代码的产品端到端行为仍待新运行验证。
- 最新客户端会话轨迹提取器按 run 关联本地 JSONL 中领取到提交/阻塞区间的可见调用与返回；其完整性 unknown，Connector 自身回执不等于内部轨迹。新版提取的实机效果待测。
- 事件日志分别记录发布、Runner 观察到领取与结果的时间；轮询观察时间不等于产品事件精确时间。产品新会话创建时间和独立 ID、实际 token 及来源均待核验，缺失须标 unknown。
- 每次新对话和调度触发未实现可验证的自动操作；连续运行的会话、产物和记录隔离、异常处理及自动评分完整链路尚未验收。豆包自动化上下文调用本机 Connector 未验证，须待 WorkBuddy 验收后再进入。

## 本轮检查

`node --test automation开发/adapters/workbuddy/extract-session-evidence.test.mjs automation开发/runner/connector-artifact-receipt.test.mjs automation开发/runner/process-outcome.test.mjs`：7 通过，0 失败；覆盖旧单调用抽取、回执校验和进程退出码，非产品实测。`Get-Process -Name '*workbuddy*'` 未发现进程，当前执行环境无已知可用客户端控制工具。

## 下一步与阻塞

等待操作者打开客户端并确认活动 Connector 的两个根路径及是否有定时消费者；核查待领取任务后，使用现有 `cases/smoke/workbuddy-queue` 合成任务，以新对话人工领取，记录真实事件与会话标识；再安排独立第二次和异常验证。未发布任务，未启动正式题。不得在消费者状态不明时清理队列或启用自动过期。答案和评分器保留评测侧；任何正式评测前需另建并实测隔离边界。

## 固定 Connector 根目录

用户提供 Connector 名称 `harness-eval-task-queue` 与固定队列/工作区目录。新增 `automation开发/tools/start-workbuddy-synthetic.ps1`，在启动进程内设置同一组环境变量并检查 pending；PowerShell 语法检查通过，未实际启动。2026-12-07 检查 pending 为空；这仅是检查时的快照，不能排除其他消费者随后领取或发布。Connector 实际当前运行配置和定时消费者状态仍待确认；在消费者状态不明前不发布任务。脚本不改客户端配置，不创建新对话；目录只用于路径区分，不构成读取隔离。

## 自动触发与新会话可行性核查

用户要求发布后自动触发新会话执行。现有 `workbuddy-local-scheduler-uia` 是独立候选，尚未与队列发布联动；选择器、单次执行工作流和按运行关联的状态未经过实机核验，不能声称已经可用。当前执行环境存在 7 个 WorkBuddy 进程；只读命令 `node automation开发/tools/probe-workbuddy-uia.mjs` 返回 `no_accessible_top_level_window`，0 个可访问窗口、0 个候选控件。需用户在可见桌面运行探针或提供当前界面信息；若不通，不能虚构控件或运行标识。自动触发不自动证明新会话独立性，还需对照两次产品运行记录和会话 ID。没有发布队列、触发任务或修改客户端。

用户桌面运行只读探针：可访问窗口 1、访问元素 3、匹配控件 0。随后本代理在沙箱外自行执行同一探针得到相同结果；先前沙箱内未见窗口不应归因于产品不支持 UIA。当前探针仅匹配既定中文标签，0 匹配不能单独证明全部 UIA 控件不可用；仍不能凭此构造触发工作流。

## 桌面操作尝试

用户打开客户端后，截屏看到“新建定时任务”窗口，默认重复为每天。尝试点击重复规则后，下一张截屏中 WorkBuddy 窗口不再可见，未观察到规则选项；可能涉及桌面焦点或坐标缩放，原因未确认。未确认任务被创建或触发，未发布队列。截屏含桌面信息，已删除。后续须先核对桌面缩放、窗口定位与焦点，并观察实际状态，不能沿用未经验证的屏幕坐标。

## 本次自动触发尝试
桌面坐标以 DPI aware 校准后，可打开重复选项并选单次。已启用定时任务数为 0（界面观察）。合成 run 2026-12-07T092536-100Z-workbuddy-runner-smoke-workbuddy-665940db 于 09:25:36Z 发布，09:40:36Z 超时；pending=true、claimed=false、results=false。填写单次任务表单后保存触发 WorkBuddy 对所有任务的完全访问确认，未同意；已尝试取消未保存表单。队列仍保留 pending，必须先核查消费者停止并按既有流程处理，避免误领取。无产品运行、产物、评分；剪贴板未更改。


后续检查：原 run 仍 pending；客户端定时任务界面显示启用 0。新建任务表单的权限下拉显示允许完全访问开关；这不证明已对全局完成确认，也未改变开关。等待确认是否存在其他队列消费者，才能按既有流程转存超时任务。


## 追加复核（2026-12-07）

- 再次只读运行 `node automation开发/tools/probe-workbuddy-uia.mjs`：`no_candidate_controls`，WorkBuddy 进程 6 个、可访问顶层窗口 1 个、控件 3 个、候选控件 0 个。界面截图确认当前在定时任务页；启用任务数仍为 0。说明当前客户端会话无法提供 UIA 选择器，旧 UIA 适配器不能安全自动化。
- 固定 Connector 队列只读状态：`pending=1`（即上一节记录的超时合成 run `2026-12-07T092536-100Z-workbuddy-runner-smoke-workbuddy-665940db`），`claimed=20`、`results=19`、`expired=7`。未读取或改动其他历史队列文件；未确认是否有打开的 WorkBuddy 对话仍会消费队列，因此保留该项。
- 本次没有新建任务、发送消息、修改权限或触发客户端。确认：自动化可以通过 WorkBuddy 单次调度/新会话入口集成 Runner，但当前产品触发器因 UIA 不可见、保存时全局“完全访问”授权待人工确认而未接通。不要自动接受覆盖所有任务的全局权限。下一步需在客户端确定权限策略并由 UI 暴露可识别控件或提供可支持的本地自动化接口；随后再对单次合成任务做端到端实测。

## OpenSpec 路径复核（2026-12-07）

- 沿用既有 `openspec/changes/product-automation-queue-scoring`，没有新建 change。运行 `openspec.cmd status --change product-automation-queue-scoring`（4/4 artifacts complete）和 `openspec.cmd instructions apply --change product-automation-queue-scoring`（显示 6/23 tasks complete）。
- 核对官方 Local Assistant API 文档及 `automation开发/adapters/workbuddy.mjs`：适配器已有本地助理在线检查、发送消息并按 message_id 轮询历史的代码；没有本机真实授权/调用证据，message_id 不能代表新对话或产品 run_id，Connector 可达和本地文件往返也 unknown。
- 已更新现有 OpenSpec 的 proposal、design、automation-queue-run spec、tasks：将官方 Local Assistant API 加入 WorkBuddy 优先验证候选；UIA 作为回退；明确必须实测独立会话、Connector 和合成工作区文件往返，且不自动接受覆盖所有任务的完全访问权限。此变更仅为规格/计划，不代表客户端链路已实现或实测。
- `openspec.cmd validate product-automation-queue-scoring --type change --strict --no-interactive`：通过。未启动 WorkBuddy API、未改 OAuth 凭据、未发布/领取新任务、未启动正式题或评分。

## 回退到本地调度器（2026-12-07）

- 操作者确认当前 WorkBuddy Open Platform API 需要企业认证，无法申请；因此停止 OAuth/Open API 集成路线，不要求提供企业凭据。
- 已在现有 `product-automation-queue-scoring` OpenSpec 中将本地单次调度器设为 WorkBuddy 触发主线；任务记录要求每轮独立身份、Connector 调用、文件往返、可见运行历史和 Runner 回收均实测后再验收。严格校验通过。
- 只读窗口核查发现 WorkBuddy 在定时任务页，启用定时任务数为 0；UIA 仍只见 3 个控件、0 个候选。Win32 子窗仅有 `Chrome_RenderWidgetHostHWND` 和 `Intermediate D3D Window`，没有可直接调用的按钮控件。
- 曾用未校准屏幕点位尝试打开任务表单，前台窗口切换到了浏览器；没有保存/发送/启动 WorkBuddy 任务。随后启用点击守卫：当 `GetForegroundWindow` 或 `WindowFromPoint` 与 WorkBuddy 不匹配时自动中止。最近一次守卫因焦点属于其他程序而中止，未点击。
- 当前桌面操作阻塞为 Windows 前台焦点不属于 WorkBuddy，且 WorkBuddy Chromium 控件未暴露给 UIA。需要用户点击一次 WorkBuddy 窗口使其前台，之后才能继续安全检查键盘可访问性；企业认证不再是阻塞。固定队列里的超时合成 pending 项仍保留，未新增运行。

## 执行会话桌面可见性复核（2026-12-07）

- 用户确认 WorkBuddy 位于前台。本次不再将前台状态归因于用户操作。
- 当前执行会话的 `GetForegroundWindow` 返回 0，`EnumWindows` 未枚举到可见窗口；屏幕截图接口返回桌面句柄无效。虽然能列出 WorkBuddy 子进程，但没有可用主窗口句柄。故该 PowerShell 会话无法确认或操作用户可见的桌面。
- 本轮没有点击、创建或触发任务，没有修改队列。应先取得与用户桌面同会话的交互控制通道，或由用户在客户端完成明确的表单步骤；不得再要求用户重复切换前台。超时合成 pending 项仍需先按既有流程核实消费者并处理。

## Computer Use 前台重连与定时任务只读复核（2026-12-08）

- 已安装的 Windows Computer Use MCP 可通过提升权限的桌面会话连接用户可见的 WorkBuddy 窗口（进程 PID 37704，HWND 984044）；普通沙箱 PowerShell 位于另一个隔离桌面，不能用于判断前台状态。UIA 可读取 WorkBuddy 主窗口与表单控件，Chromium 主页面仍需结合截图观察。这解决了上一节记录的“当前执行会话无法接触用户桌面”阻塞。
- WorkBuddy V5.9.2 的“MCP 服务管理”列表中，`harness-eval-task-queue` 显示绿色连接状态和“3/3 个工具已启用”。这实测证明 Connector 在客户端已加载；尚未从 WorkBuddy 新对话实际调用，因此不能据此宣称工具往返已验收。
- 定时任务列表实测显示总计 1 条：已启用 0、已暂停 1；暂停任务为既有签到任务，未改动。空白新建任务表单提供“单次”频率，但访问权限显示“允许完全访问”；本轮未保存、未启用或发送任何任务，未接受额外权限。
- 只读复核遗留 run `2026-12-07T092536-100Z-workbuddy-runner-smoke-workbuddy-665940db`：`pending=true`、`claimed=false`、`results=false`、`expired=false`。由于尚未确认所有旧对话/消费者已停止，不调用 `claim_next_task`，也不清理、过期或新发布队列任务。
- 本轮在 WorkBuddy 中打开了新建任务空白页和 MCP 管理页，没有发送消息、没有调用 Harness Connector 工具、没有创建或触发定时任务、没有生成产品产物或评分。产品新会话、领取、执行、回收和轨迹采集仍未实测。以上状态不代表 Connector 回执包含 WorkBuddy 内部推理轨迹。

## 合成 Runner 与 Computer Use 触发复核（2026-12-08）

- 使用 `start-workbuddy-synthetic.ps1 -Case cases/smoke/workbuddy-queue/case.json -Timeout 300` 发布合成 run `2026-12-08T062922-598Z-workbuddy-runner-smoke-workbuddy-40cc9a0e`，事件记录 300 秒后 `timed_out / unconfirmed`；队列初始及超时后均为 pending、未 claim、无 result。消费者停止后使用 `queue-manage.mjs expire --task-sha256 918d09a5...` 标记 expired。
- 第二轮 900 秒 run `2026-12-08T064925-116Z-workbuddy-runner-smoke-workbuddy-cb17f251` 事件记录 `timed_out / unconfirmed`；随后按生命周期工具标记 expired（hash `ba376cf5...`）。
- 第三轮 run `2026-12-08T071642-997Z-workbuddy-runner-smoke-workbuddy-073a7e49` 在 GUI 阻塞后停止；只写入 `run_created`、`session_starting`，没有 close_run、claim、result 或 trace。确认消费者进程已停后标记 expired（hash `5f296cfb...`）。
- 三轮都仅使用合成 smoke case，未触及正式题、答案或评分。三轮队列最终均 expired；无产物、无评分。
- WorkBuddy 中确实看见过完整合成触发文本留在新任务输入框，但未观察到文本进入对话记录；队列始终 `claimed=false / results=false`。MCP 管理页此前显示 Connector 绿灯、3/3 tools enabled，但没有证据显示模型实际调用 `claim_next_task`。
- 本次桌面定位发现 WorkBuddy 窗口可处于最小化状态；窗口激活回执不保证实际前台。可见的 Windows Terminal / Edge 窗口覆盖 WorkBuddy 时，屏幕坐标点击落不到 WorkBuddy。最小化遮挡窗口并校验前台 PID 后，仍未完成一次可观察的消息提交/Connector 调用。请每次刷新 HWND、窗口 bounds、最小化状态和前台 PID；截图或队列状态必须证明消息已送达，不能以 `click ok` 或 `type_text ok` 作为成功依据。
- 结论：本次仅证明能发布并归档合成队列项；Computer Use → WorkBuddy 新对话 → Connector claim 的自动触发没有验收。新会话持续、执行、产物回收、工具轨迹、计时、token、异常与连续运行隔离均未完成实测。正式评测仍禁止启动。