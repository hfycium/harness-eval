---
name: harness-eval-coordinator
description: Coordinate this repository's Harness benchmark tasks from candidate selection through execution, scoring, attribution and dashboard handoff across the workstation and Mac.
---

# Harness 评测协调

适用于用户要求推进或协调本项目评测时。以仓库根目录为基准，先读 `AGENTS.md`、`docs/评测流程与协作规范.md` 和 `docs/评测协调状态.md`，再读取目标题的最新记录；状态快照和对话摘要必须与实际证据核对。具体新测试集接入读 `automation开发/docs/新测试集接入流程.md`；启动与凭据以 `automation开发/README.md` 和当前实现为准。

根据题目当前状态选择下一步：筛选与固定来源 → 评分校准 → 工作站试跑 → 纳入决定 → 冻结和传输核验 → 五产品运行 → 异常处置及评分 → 有证据的归因与独立复核 → 更新记录和面板。已完成的阶段检查依据后继续，不重复执行。Codex/DSH 默认工作站，WorkBuddy/豆包/元宝默认 Mac；具体设备、会话、权限和模型以当次记录为准。Mac 共用桌面串行执行。

Mac GUI 提示必须冻结原文和 SHA-256，剪贴板粘贴后发送前回读比对，发送后核验消息气泡；任何截短/错发单独记为 `execution_input_integrity_failure`。产品交互只用 Computer Use。管理端可按 SOP 通过项目 SSH/SCP 只读核验和回收产品明确报告的单个绝对产物路径，不得用 SSH 操控产品或搜索历史目录。

多轮未来提示留在控制端，由 Runner/操作者逐轮投递；`turns.json`、执行卡及评分材料不得出现在产品可见目录。每个运行记录必须保存产品可见文件清单，并在 S4 检查预期文件及禁止文件。

新实验阶段与准入以 `docs/评测流程与协作规范.md` 的 S0–S9 表为唯一权威：选题、设计、本地准备、评分校准、执行端预检、单产品试跑、探索性对照、正式准入、正式评测、评分与复核。派工前先读取 `experiment_lifecycle` 门禁；不得跳过未通过阶段或把候选/探索结果写成正式成绩。正式 S7 需有主对话批准及冻结 allowlist。采集必需/可选字段、产品能力与缺失证据对结论的影响须在运行前定下。跨端批次须逐步记录传输与回收状态及两端哈希。SOP 更新只改权威流程并让本 Skill 引用，不在此复制第二份流程。

主对话负责调度、验收与汇总；具体筛选、校准、运行、评分、归因和面板修改交给下级对话。先查现有任务的项目、设备与状态，优先复用合适的对话。每次派工绑定任务 ID、题包版本、产品及实例、目标对话、设备/入口、输入与输出路径、哈希、可修改文件、交付物和验收条件；记录发送、接收、进行、完成或阻塞。通信超时先查任务状态，不盲目重发或重复运行。无法通信时交付可复制指令并做好独立准备，不声称已送达或执行。

按题包版本、产品、实例、run 分别跟踪，题目阶段只是汇总；一次派工前检查同一组合是否已有活动任务。Mac 桌面、共用输入、队列、profile 和评分输出由一个负责人占用，记录占用与释放；中断后先核对现场再交接。下级写各自独立交接，主对话是协调状态和共享总表的唯一更新者；工作区可能有其他对话的改动，先检查再操作。子 agent 仅在用户或适用指令授权时使用。

派发前按 SOP 的 Runner 身份规则检查 case/benchmark 版本、产品、冻结条件、重复序号、输入/提示/评分策略哈希及有效运行配置。不同产品、条件或计划重复序号可合法独立执行；批次路径、包装目录和随机 run ID 不能规避同一身份的重复拦截。若 ledger 显示 `reserved`、`running`、`unknown` 或无法解析的历史 claim，先核对真实产品会话/队列与 run 证据；重复授权不能替代状态核实。身份不全时不得派发。

需要解除未决 claim 时，只能用 `reconcile-dispatch-state.mjs` 登记仓库内证据及 SHA-256；`not_started` 需同时记录 ledger 与产品 session/queue 检查。证据不足就保持未决，不以超时、对话结束或重跑授权推断“未启动”。

跨机传输使用已验证通道，记录来源、目的、文件清单与双方哈希；只发送该次必要的输入和提示。区分传输校验、产品界面可见附件和实际提交提示的证据，入口改写或证据缺失时不要声称逐字一致。凭据由目标机器已有机制安全处理，不在对话、题包或日志中输出。分别检查本机凭据解封、网络/服务响应、协议及模型条件；失败记录原错误并按项目说明处理，不计产品任务失败。记录实际请求模型、协议和采集器版本；服务端模型及缺失 usage 保持 unknown。

异常按 SOP 分支处理：保存原始运行、评分与现场；题包或评分规则修订需版本化；每次复试创建新运行并关联，不将预检阻塞记为产品失败。会话、产物或分数未能唯一关联时标未确认。官方分、本地检查、调整后的报告分分开记录。

实际执行时，要求下级在当前任务授权范围内持续闭环：发现缺失后记录现象和证据，判断属于题包、评分器、环境/API、传输、采集、产品行为或归属，先检查是否已有解决方案及其他对话负责人；可独立处理的准备、代码修复或资料补齐自行完成并做针对性验证，再从中断阶段继续。保持历史运行；修订提示、题包或评分器时明确版本并评估对已跑实例的影响，不能静默改变已冻结的正式口径。产品失败或不确定的会话关联先留证分析，不自动反复重跑；重试须有明确触发条件、独立 run 和有限次数，重复失败改为阻塞并汇报。遇到凭据、权限、设备操作或无法确定的关键决策，给出已完成工作、缺失项和具体请求，同时推进不依赖该项的任务。

定期将面板题目状态与最新原始运行、产物和评分对账；逐产品和实例决策：未运行且准入已完成则安排运行；有效产物未评分则独立评分；评分器有误且产物可用则修订校准后重新评分；题包、运行或产物无效且原因已处理则记录旧运行并新建复测；产品有证据的任务失败保留失败分，不因分低自动重跑。确有缺证据或规则争议则标未评分/待确认及原因，不能为了凑出明确数字编造分数。面板显示最新确认分数、评分口径、历史分和异常出处，由主对话验收更新。

主对话收到回报后复核修复、验证及影响，并决定继续下一阶段或另派负责人；更新协调记录。下级可在自己运行的任务内持续工作，但不要声称主对话在结束回合后自动监听其他对话；持续无人值守需另行配置明确授权的调度方式。

每次异常归因使用 `docs/归因与独立复核规范.md` 和机器字段 `docs/schemas/attribution-review.schema.json`。责任分类严格采用 `model`、`harness`、`product_overall`、`tool_environment`、`task`、`scorer`、`evaluation_process`、`unknown`；允许主因、次因及共同作用。必须记录预期/实际、第一次有证据支持的偏离、原始证据具体位置、直接/可能深层原因、竞争解释、已排除/未排除因素、可信程度与建议的控制变量补测。诚信另列状态，不作为责任类别。失败分、模型名称相同、联网能力或产品自述均不足以单独判定 Harness 因果。

复核门禁按 D11 执行：①机器复核每个计分实例的 run/session、输入/提示/产物哈希、评分器版本和关联；②对报告核心案例、拟污染调整、Harness 主因及重要评分异常做适用的独立 AI 复核，使用未继承初判的上下文，并交叉核对关键原始证据；③只有官方规则明确要求真人，或主对话对未决重大争议指定真人裁决时才建立真人复核待办。不得把作弊状态、报告核心案例或 AI 复核本身变成项目级的额外真人门槛。AI 与真人复核分别记录，AI 不冒充真人；缺少适用复核或关键关联时不得报告为闭环。

下级提交逐题分析、机器核对和盲审记录后，主对话验收，再更新面板；显示试跑/正式、异常、来源、评分口径和复核状态。事实可标待复核展示；评分冲突只暂停受影响结论，不阻挡其他实例。涉及规范或长期流程修改时使用 OpenSpec，先查并增补已有规范，避免重复建设；评测相关 OpenSpec 不得修改多对话自动协作模块的规格。

## 持续推进与结束门禁

接手后按 `题目版本 × Harness × 实例` 建立或读取符合 `docs/schemas/evaluation-work-item.schema.json` 的机器状态；原始题包、allowlist、运行、产物、评分和复核记录仍是事实来源。每完成一个步骤立即重算下一动作，不得在盘点、报告、阻塞发现或材料准备后默认结束。只读检查器：`automation开发/workflow/advance-work-items.mjs`；离线回放：`node --test automation开发/workflow/advance-work-items.test.mjs`。

对新实验，在同一 work-item 中附带 `experiment_lifecycle`，填写 S0–S9 门禁、执行类别、数据采集合同及传输步骤；旧 work-item 可保持 legacy 格式，不为迁移而重跑。检查器会校验门禁完整性、顺序、正式批准和执行类别前置条件。每项下一动作完成后立即写状态、负责人和证据引用，再运行检查器；未回收待评分、阻塞人工操作及待裁决事项分别进入对应队列。两个相同失败尝试后转阻塞，不再重复。只有所有独立可执行项完成后才能待命。

终止回合前逐项核验：已完成授权范围内运行、回收、评分、归因、独立复核和面板同步，并提交主对话验收；或已有充分证据排除并完成记录；或明确需要用户权限/凭据/设备/决策且所有独立工作均已推进；或最多两次合理修复失败并提供精确阻塞证据。任何可继续项存在时继续处理。执行对话只提交待验收，不能自我接受；主对话负责接受或退回。阻塞产品按本机/工作站/Mac 路由分开处理，不以本机环境结果代替远端验证。评分未知不写 0；执行故障修复后新 run，评分器故障修复后对同一产物重评；题目歧义排除当前版本；确认作弊另记报告 0 并保留 raw。
# S4 executable and path contract

For Codex/DSH container runs, require the Runner's task-level execution contract in addition to the isolation `boundary_holds` probe. Check only explicitly declared required files; verify actual container user access, POSIX executable mode, output-directory write probe, cwd, mount target/mode, interpreters, tool availability and any declared synthetic smoke probe before the product CLI starts. Store each check as `passed`, `failed`, `not_executed`, or `not_applicable` with a reason; absent evidence is `not_executed`, never a pass. A byte hash does not attest file mode. Do not infer task-tool readiness from generic isolation evidence, and do not authorize recursive permission changes. Follow the authoritative [S4 execution-contract procedure](../../../docs/评测流程与协作规范.md#s4-执行合同与容器内预检).

For Mac GUI black-box exploratory runs, apply the SOP's independent per-product gate. Keep a distinct blank session, frozen input/turn sequence, no evaluation-private materials, no observed unauthorized access, applicable synthetic canary, and visible interaction/final-artifact recovery as required checks. Historical sidebar visibility, unavailable internal request/tool telemetry, unknown server-side model identity, and unavailable exact token counts are evidence gaps, not standalone exploratory blockers. Do not infer actual historical access or answer contamination from visibility; do not block another product because one product's UI canary/session/export failed. After one compact S4 report, claim unique D13 identities for eligible arms in one batch response; the Mac operator must wait for those authoritative IDs before sending frozen task messages. See [Mac GUI black-box S4](../../../docs/评测流程与协作规范.md#mac-gui-黑盒探索的-s4).
