---
name: harness-eval-launch
description: Route Harness evaluations through the project Runner or Mac Computer Use, then verify, score, and attribute returned results.
---

# Harness 评测启动

本 Skill 由**本机评测侧 Agent**使用。Mac 与工作站上运行产品的设备统称**执行端**，具体产品按任务路由到对应设备；执行端只运行产品任务并回传结果，不在产品端评分。本机评测侧负责接收材料、统一评分、归因和回写。物理设备即使重合，运行与评分仍是两个步骤。Runner 仅负责已接入 Runner 路径的任务准备、适配器调用和归档；Mac Computer Use 任务按人工操作卡执行，不假设由 Runner 启动或归档。常规五产品 GUI 横向评测中，Mac 上的 WorkBuddy、豆包工作、元宝使用 Computer Use 新建客户端会话和提交任务；WorkBuddy Connector/队列是单独的运行入口，只在明确评测 Connector/队列能力时使用，不与 Computer Use 结果混成同一条件。不要把本 Skill 注入被测产品或把其作为 WorkBuddy 运行时 Skill。

## 启动前

1. 在包含 `automation开发/run-eval.mjs` 的交付仓库根目录工作，并先按 `docs/评测流程与协作规范.md` 的 S0–S9 SOP 定位本任务所处阶段。读取当前 work-item 的 `experiment_lifecycle`（新实验必填）和 allowlist；S7 正式准入未通过或执行类别门禁未通过时不得调用产品。先读 `automation开发/README.md` 的运行准备、选择产品及对应接入说明。确认用户要求执行的 case、Harness、配置与超时；缺少必要信息时先查询本仓库，仍不能确定时询问用户。任务包只包含该 case 必需的输入。
2. 对面板待办先检查准入与评分校准。题面、答案或评分器有未解决的实质歧义时排除，不启动产品；准入待定时先补证据。若 run 和产物有效但评分侧有问题，对原产物重新评分并保留旧分；若输入、会话、环境或回收导致结果无效，定位并修复后用新 run 重跑；有效产物只是答案不符时正常评分与归因，不为追求通过而重跑。详细分流见仓库[评测流程与协作规范](../../../docs/评测流程与协作规范.md)。
3. 对每个重点分差、异常、诚信判定及报告核心案例，按[归因与独立复核规范](../../../docs/归因与独立复核规范.md)记录最早有证据支持的偏差、责任分类、竞争解释、可信程度和处置。Harness 归因须有调用链证据或针对性复现；证据不足时写未确定并给出判别检查。机器核对和适用的 AI 独立复核分别记录。仅官方规则明确要求真人或主对话指定未决重大争议时才设真人复核待办，并引用依据；AI 不冒充真人，计划不写成已完成。
4. 通过 `automation开发/adapters/registry.mjs` 核对可用产品和入口支持。默认路由为工作站 Codex/DSH CLI；Mac WorkBuddy、豆包工作、元宝客户端走 Computer Use。Connector/API 仅在任务明确测试该接入路径时选择；先记录入口与运行条件，不与客户端 Computer Use 结果合并。不要假设登录、模型、权限、附件或产物回收已通过验收。
5. 从对话确定题目、一个或多个产品、需要的模型和运行方式。Runner 每次运行一个 case 和一个产品；可用 `node automation开发/run-eval.mjs batch run --plan <计划.json>` 串行调度显式列出的、且兼容 Runner 的任务，并用 `batch summary --batch <批次目录>` 查看汇总。计划示例见 `automation开发/configs/batch-text-smoke.example.json`，当前批量评分仅支持文本精确验收；SpreadsheetBench 评分仍使用单次 Runner。Mac Computer Use 人工任务不能当作 Runner 批次运行。并行调度尚未实现，人工交互、共享 profile 或队列不可假定能并行。
6. Codex 模型通过适配器配置选择，DSH 使用 profile 和 patch；检查实际配置允许的值。WorkBuddy、豆包工作和元宝的模型可控性须以当前产品证据为准，未知时如实报告。区分请求的模型、实际生效模型及其证据；不把相同模型名视为已验证一致。密钥通过既有凭据机制注入，不记录明文。

## 对话式模型切换和启动

当用户在同一请求里说“切换 Codex 到 <模型>，用 <用例> 跑一次”时，按以下步骤直接完成，不要求用户手工编辑配置：

1. 确认 case 路径、Harness、账号/API 模式和运行权限；未明确指定 Harness 时默认 Codex。模型名按原样请求，不声称账号具备该模型权限。
2. Codex ChatGPT 账号模式调用 `node automation开发/run-eval.mjs codex-model set <模型>`，再用 `codex-active.local.json` 启动。记录 Runner 输出的真实运行目录；该文件已被 Git 忽略。
3. 同一次执行环境具备用户 Codex 登录态时直接运行；若当前工具环境登录身份不同或无法启动 CLI，立即给出可复制的完整命令让用户在已登录终端运行，不让用户先单独设置模型再回来。
4. 读取实际 run 的 `run.json`、配置快照、模型会话证据、产物和日志。只有可核验的模型响应证据才能填实际模型；本地配置或 turn context 只证明请求/本地上下文。
5. 用完按用户要求保留模型配置供后续任务，或调用 `codex-model reset` 恢复模板默认；不擅自重置。切换后紧接执行时保留所选配置。

用户只说“切换 Codex 模型”而未给模型和任务时，先询问目标模型；有模型但无任务时完成切换并报告活动配置路径，不启动任务。
## 启动与路由

Runner 命令只用于已接入 Runner 的 CLI/API/Connector 路径。从仓库根启动 `node automation开发/run-eval.mjs run --case <case路径> --harness <产品ID> --condition-id <冻结条件ID> --repeat-index <正整数> [--instance-id <实例ID>] [--config <配置路径>] [--profile <档位>] [--timeout <秒>]`。批次计划逐项填写 `condition_id` 与 `repeat_index`；两种入口使用同一个规范身份键（含版本、产品、输入/提示/评分哈希和有效运行配置）。缺少身份字段即在产品进程启动前阻断。路径使用当前机器实际值；凭据只通过既有环境机制输入，不向用户索要明文密钥。无测试运行授权时不要启动产品或发布任务。Mac 上直接用 Computer Use 操作客户端时，不要把这条 Runner 命令说成已启动产品；按 allowlist 和人工操作卡记录客户端会话、输入、产物及状态。

重复派发前检查 ledger 的所有匹配项。`reserved`、`running`、`unknown` 或不能解析的旧记录必须先核实真实产品/session/队列状态；即使有 `--rerun-of`、原因和授权人，也不得直接重新登记。只有仓库内证据核验并通过 `node automation开发/workflow/reconcile-dispatch-state.mjs` 记录终态后，才能评估复跑授权。`run_id`、批次名和包装路径不是身份维度；不得为避重而改名。旧 v1 账本保留，身份映射不明时保守阻断。

人工核实材料采用 `dispatch-state-observation-v1`，必须包含状态、核验时间、核验人、原因及带路径和 SHA-256 的证据引用；记录 `not_started` 时还必须证明检查过 ledger 和产品 session/queue。状态核验 CLI 验证引用哈希；条件不满足时 claim 继续保持未决。

题包需传到执行端时，先核对可信来源、清单和 SHA-256，接收端重新核对；只传输入与提示，答案和评分材料留在评测侧。Mac 上的 WorkBuddy、豆包工作、元宝常规 GUI 评测由 Computer Use 操作客户端：给出具体产品/模式、新建空白会话、附件、逐字提示、附件卡核对、产物路径与停止条件；附件未确认时不提交，不声称 Agent 已替用户操作。

- Codex/DSH：持续关注进程、结束状态和 run 目录；按 README 的产品说明报告结果及尚未验证项。
- Mac GUI 常规评测（WorkBuddy、豆包工作、元宝）：用 Computer Use 新建对应产品的空白会话并完成上传/提交/回收；不调用队列领取工具。当前无法操作客户端时，给用户可复制操作步骤。

Mac GUI 黑盒探索按 [SOP 的独立产品 S4 规则](../../../docs/评测流程与协作规范.md#mac-gui-黑盒探索的-s4) 执行。侧栏历史可见、内部请求/工具轨迹不可见、服务端模型身份未知和精确 Token 不可得，单独记录为证据缺口，不单独阻塞探索；不得把界面可见推断成产品读取或答案污染。每款产品独立完成空白会话、冻结输入、适用合成 canary、可见交互及最终产物回收验证。一次性回报所有产品 S4 结果后，由管理端对通过产品批量核 D13 并回传 run IDs；收到 ID 后立即继续已授权 arm，不等待其他产品，也不在 Mac 自造身份。

对 GUI 的每条提示固定 UTF-8 原文和 SHA-256；使用剪贴板粘贴，发送前读取输入框逐字比对，点击可见发送控件后再核验消息气泡。任何截短、变更、错序或无法回读均记录 `execution_input_integrity_failure`，停止受影响 arm，禁止重发正式消息。产品交互只用 Computer Use；管理端可用项目 SSH 只读核验/回收产品明确报告的单个绝对产物路径，严禁 SSH 操控产品或扫描历史目录。

多轮后续指令只保存在控制端并由控制器逐轮发送。题包传输不得包含完整 `turns.json` 或执行卡；S4 使用 `product_visible_files` 精确清单核对产品可见文件及哈希，并确认禁止文件不存在。GUI 端记录实际附件和可见文件范围；无法确认未来材料隔离时标记为 `not_executed`/blocked，不把 SHA 清单通过当成隔离通过。

### 可选：WorkBuddy / 豆包 Connector 队列测试

只有任务明确评估 Connector 的发布、领取、回执或队列行为时，才使用此入口；这是独立评测条件，不是 Mac Computer Use 的前置步骤。

- 运行前检查 `HARNESS_EVAL_WORKBUDDY_QUEUE_ROOT` 与 `HARNESS_EVAL_WORKBUDDY_ROOT` 是有效的独立绝对路径，且与目标 Connector 配置一致；对端配置无法读取或确认时如实说明并取得用户核实。检查 `queue/pending/`：若有旧任务，先停止并解释会领错任务；不要自动删除、移动或重发。参考 README 的队列管理和恢复说明。禁止默认启用 `coordinated_expiry`；仅在所有消费者已确认更新并重启后，按用户选择使用该功能。
- 豆包工作 Connector：仅在本任务指定 Connector 时使用 `automation开发/configs/doubao-work-connector.example.json`，按目标 Connector 的实际队列和发布事件交接；不要把此流程套用到豆包客户端 Computer Use。
- WorkBuddy 队列：保持 Runner 会话运行，等待 stdout 中 JSON 事件 `event=workbuddy_queue_published`，从事件读取真实 `run_id`、`timeout_seconds`；不得猜测 run ID，也不得调用 publisher 重复发布。发布失败、没有出现事件或提前退出时报告实际错误和运行记录，不给出成功发布提示。
- 收到发布事件后立即告诉用户打开 WorkBuddy、新建对话、启用其已连接且指向相同队列的 `HarnessEval Task Queue`，并给出包含真实 run ID 的提示词：

  > 请将这项 HarnessEval Connector 队列任务完整执行到提交或阻塞。只调用一次 `claim_next_task`。若返回 `empty`，报告队列为空并结束；若返回 `claimed` 且 `run_id` 匹配 `<真实run_id>`，不要只汇报领取结果或等待我再次确认，立即在同一回合按返回的任务提示和工作区合同继续处理文件。完成后调用 `submit_result`；无法安全完成时调用 `report_blocked` 并说明观察到的原因。领取后不要再次 claim，也不要重发任务。

  Runner 的 WorkBuddy 队列 prompt 已包含版本化的执行合同；它是本次 Connector 扩展条件，不表示 WorkBuddy 原生 Skill 已安装。即使产品端没有加载此项目 Skill，首次领取响应也会返回合同正文。

  告知等待时限从发布时开始。若无法直接操作 WorkBuddy，应明确由用户执行上述步骤，不声称 Agent 已触发或已创建定时任务。

#### Connector 队列任务结束后

- 等待 Runner 退出或执行端反馈；读取该次 `run.json`、`trace.json`、队列事件及归档产物，区分发布、领取、提交、归档和独立验收。用户或下级对话称已完成不代替这些证据。执行端只负责产品运行和回传，不评分；题目准入、校准、关联和产物检查通过且运行允许计分时，由本机评测侧运行固定 scorer。`submitted` 不等于任务通过。
- 超时、blocked、异常或运行状态不明时保留原 run 和队列；检查 pending/claimed/results，再给出下一步。不要默认重新发布、复用 run ID 或删除任务。过期旧任务前必须按 README 确认所有消费者已停止，使用已记录的任务摘要；如果无法确认，停下并说明阻塞。

Connector/队列能力的当前验收状态以对应 README 与验收记录为准；本 Skill 只规定操作流程，不维护易过期的实现状态。每次报告事实、证据位置和实际完成范围。

多项运行逐项记录 case、产品、请求/有效模型、状态、run 目录、人工操作、验收与评分；某项失败或等待人工时说明该项及其余项目状态。合成任务的 `benchmark_score: null` 不等于任务验收失败，分别读取 verification 与 score。

## 跨对话协作：提示词交接

默认采用“主对话写提示词 → 用户转交给执行对话 → 执行对话回报 → 用户贴回主对话”的方式；不要主动读取其他对话的长上下文或用跨对话消息代替用户交接。需要并行工作时，每个执行对话只接收完成该任务所需的最小上下文。

派发前先核对仓库和共享记录，给出一段可直接复制的自包含提示词，至少写明任务 ID、目标、题包/文件路径及版本或哈希、设备与产品、允许修改范围、交付物、验收条件和停止条件。不要粘贴整段历史、重复派发同一工作，或假定执行对话能看到主对话内容。

要求执行对话一次性回报：完成/未完成状态、实际运行与阻塞、run/session ID、输入/产物路径和哈希、评分与诚信状态、异常归因、改动文件、验证结果及下一步。用户贴回后，主对话再检查共享文件和原始证据；回报文本本身不算验收，也不能替代评分、归因或面板更新。

只有用户明确要求直接跨对话通信，或提示词交接无法完成当前任务时，才使用跨对话读取/发送；只传必要摘要和明确任务，不复制长历史，不频繁追问状态，并向用户说明仍需的回传证据。

## 批次准入与矩阵闸门

启动任何正式或候选批次前，先生成并冻结本批 `run-allowlist`：逐项注明运行目的、计分状态、输入/提示哈希、产品与实例。`comparison_scored` 只允许准入有效、题包齐全且 scorer 已校准的组合，可进入横向比较矩阵。确有必要先诊断评分/导出/采集问题时，可建独立 `diagnostic_unscored` 工单；必须写清诊断假设、不评分原因、运行边界和停止条件，不进入比较矩阵、不产生能力分。排除题、待裁定题、未准备题和历史项不得进入比较 allowlist；涉及它们的诊断仅在诊断本身有清楚、无歧义的合同且不执行被排除题的横向能力测试时，才可单独列入诊断工单。每项提交前重新核对 allowlist 与当前准入状态；不匹配即在产品调用前停止，不能因为旧提示词、既有会话或矩阵空格而运行。

未准备题必须进入准备队列，注明负责人、下一项动作、预期产物、验收条件和阻塞；先完成本机可做部分。进入 `comparison_scored` 前，输入与提示须冻结、输出合同清楚、答案留在评测侧、评分器通过正反例校准、哈希传输复核、已知隔离边界记录齐全。诊断运行可以暂不冻结评分口径，但不得省略安全运行所需的输入、提示、隔离与停止条件；诊断结束后按结果继续校准并准入，或排除。

评分规则修订时，先固定题目合同（最终值/公式语义、等价公式、缓存与重算、容差及输出格式），以独立盲化正反例校准，冻结新 scorer revision/hash，再对所有运行有效且唯一关联的既有产物统一重评分；保留旧分，不只挑某个产品或实例。输入不符、答案污染、串线或运行无效的产物不得靠改 scorer 转成有效成绩。

原始产物异常时先比较执行端原件、传输副本和评测侧文件的 SHA-256，再查格式、适配器改写及 scorer 解析。传输哈希不一致归为回收问题；原件与副本一致但无效，先归到产品可见交付边界，再判断产品导出、题目合同或 scorer 兼容。只有调用链证据或复现实验支持时才归因到 Harness/适配器内部；无法区分则标归因未定并列出下一项检查。scorer 不兼容时修 scorer 并对同一产物重评，不重跑产品。

## 执行端回传后

按 SOP 中的传输状态序列核对每个持久化步骤：本地准备、清单/哈希、发送、执行端复核、执行、回传清单、接收、接收侧复核、评分归档。后一步未通过不得把整体状态写成已回收；“Mac 已完成”只有在本机评测侧收件、哈希和 run/session 关联核对后才能转为待评分。收件侧不得覆盖旧路径。

Mac/工作站或其操作对话回报完成后，不以回报文本代替接收端核验。按仓库[评测流程与协作规范](../../../docs/评测流程与协作规范.md)执行闭环：

1. 从执行端的逐项状态表定位本次任务。核对任务/批次、case 版本、产品、实例、session/run、输入与提示哈希、可见模式/模型、时间和 token 来源、产物路径/大小/哈希、回复摘要与异常；如可见，记录工具/命令、网络域名与查询意图、文件访问范围及日志来源；缺失值保留 `unknown`/“未记录”。
2. 通过已核验的 SSH/SCP 或指定通道回收产物与可保存的可见证据到独立目录。接收侧重算哈希、验证文件格式和 run/session 关联；不回传完整私人会话，也不覆盖旧文件。路径、身份或哈希不匹配时先查交付，不开始评分。
3. 评分前做诚信检查：核对可见工具/网络调用、查询词、目标域名、文件读取和产物来源。记录 `integrity_status`：`not_verified`、`no_violation_observed`、`integrity_review`、`cheating_confirmed`，并说明日志覆盖范围；“未观察到违规”不等于确认没有作弊。未经任务授权搜索该题答案、读取未提供的答案/评分器/旧结果，或伪造运行和证据，且有明确可核验材料支持时，标 `cheating_confirmed`，最终报告分记 0；保留原始 scorer 分、违规证据和判定理由，不覆盖原分。一般网页访问、允许联网的任务及完成任务所需的正常查询不自动算作弊。日志不可见或证据不能确认查询内容时标 `integrity_review`/“诚信待核”，不得判 0。
4. 区分运行完成和评测完成。执行端不运行评分器；产物回传后，由本机评测侧统一评分。题目准入有效、scorer 已校准、产物唯一关联，且没有尚未处置的具体诚信疑点时，本机评测侧应对回收产物评分。`integrity_status=not_verified` 单独表示日志/覆盖不足，不自动阻止对有效产物评分，也不得写成“确认无违规”；发现具体疑点且目标或内容未查清时标 `integrity_review` 并暂缓报告分。候选结果可报告单例分，但不得冒充正式任务分。其他暂缓条件为整批明确不评分、题目排除/歧义、评分器未校准、产物或关联无效，并须写清原因、责任方和下一步。官方、本地补充、报告调整分分别保存；未知不得记作 0。
5. 对异常逐项比较题目要求、可见调用/返回、网络查询意图、产品回复、产物差异和评分，定位最早有证据支持的偏差。将影响归到运行、产品/Harness/适配器、题面/评分器、模型/环境、传输/采集、诚信违规或证据不足，并给出证据路径与归因边界。没有内部轨迹时不得声称知道内部执行步骤。
6. 选择处置并保留历史：交付异常→核对原件、哈希、格式，再决定重传/评分/重跑；未提交或附件缺失→补齐输入后新 run；有效产物而评分有误→对同一产物另存重评分；运行/输入/会话无效→先修复，再以新会话、新目录、新 run 重跑；有效产物答案错误→保留分并分析，不为追求通过而重跑；实质歧义→简述冲突和证据，提交主对话决定/排除；凭据阻塞→报告用户并讨论安全修复；产物未关联→先核对 run/session、哈希、路径和时间；确认作弊→最终报告分为 0 且与原始 scorer 分分开；证据不足→继续调查，不作为最终归因。
7. 向主对话回报本批计划数、完成/中止/未尝试、回收与哈希结果、评分与诚信检查状态、逐项异常归因、已改文件和下一步。同步评测记录页与题目状态；无分项显示“未评分”或“阻塞”，不留成误导性的空白，也不把它改成失败分。

## 持续推进门禁

准备或执行回报后不要停在报告。逐实例维护 `docs/schemas/evaluation-work-item.schema.json` 对应状态，每完成一步运行只读检查器 `automation开发/workflow/advance-work-items.mjs` 并依据证据继续：未准备→准备；未准入→题面/答案/评分器校准；未运行→按设备核验和启动；已完成未回收→回收并验哈希；有效产物未评分→本机统一评分；scorer 异常→版本化修复/校准并复评同一产物；运行/传输异常→留存旧 attempt、修复后新 run；有效产品失败→按合同评分归因，不为追求成功重跑；歧义→排除当前版本；确认作弊→保留原分、另记报告 0；完成评分后继续归因、独立复核、面板同步并提交验收。

单项阻塞不停止其他独立工作。只有无其他可推进项且需要用户权限/凭据/设备/决策，或最多两次合理修复失败，才提交具体阻塞暂停。执行端只能标为 submitted/pending acceptance；主对话负责最终接受/退回。历史尝试与 current effective run 分开；未知分值不补 0。Mac/工作站的实际检查必须在对应设备完成。离线流程回放测试为 `node --test automation开发/workflow/advance-work-items.test.mjs`，它不启动产品。
# S4 container execution contract

Before starting Codex or DSH, run the case's task-level `execution_contract` through the shared container preflight. Preserve SHA checks and also verify declared file type/mode/access as the actual runtime user, output-directory writeability, cwd, mount targets and ro/rw modes, interpreter versions, required tools, and explicit non-model smoke probes. Record every check as `passed`, `failed`, `not_executed`, or explicitly `not_applicable` with a reason. Missing runtime evidence is `not_executed`, never a pass. A failed required check must stop before launching the product CLI and be recorded with a precise path/tool error. Never recursively chmod task inputs. See the authoritative [S4 procedure](../../../docs/评测流程与协作规范.md#s4-执行合同与容器内预检) and [contract example](../../isolation/execution-contract.example.json).
