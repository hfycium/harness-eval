# 研究决策记录（decision-log）

状态：方法论整理稿（Worker5），v2.0（2026-12-15 第二轮更新：落实 R1–R5 主对话决策与用户确认；v1.0 为同日初稿）。每条记录的依据来自实际读取的文件或用户当轮确认，引用格式 `文件路径:行号`；读不到书面依据的条目显式标注"缺少依据"。

**证据性质标注**：本档案引入"口述确认型证据"类别——指用户在对话中当轮确认、尚无书面文件佐证的信息（如 D2 的导师指定、D7 的模型配置）。该类证据可信来源明确但不可追溯原文，后续应以书面记录替代；在取得书面证据前，引用时必须保留"用户确认（2026-12-15）"标注，不得写成已核验的服务端回执或正式文件。

**决策状态四类：**
- `confirmed`：已确认的历史决定或项目规则（有项目文件或主对话裁定支撑）。
- `recommendation`：研究建议（Worker2/Worker3 研究产出，待主对话验收）。
- `working_version`：主对话暂采纳的工作版本（如 D8 七维框架），未来按声明条件调整，未冻结为正式规范。
- `pending_ruling`：待主对话裁决（本记录不代为决定）。

---

## D1 为什么研究 Harness？

| 字段 | 内容 |
|---|---|
| 研究问题 | 项目为什么把评测对象从"模型+任务成功率"转向 Harness？ |
| 原有方案 | 早期以公开任务比较五款产品结果矩阵（`docs/五款Harness对比总览.md:1-17`），用任务产物是否符合固定评分规则作主要口径（`docs/总览.md:7`）。 |
| 可选方案 | A. 只做端到端成功率排行榜；B. 研究 Harness 机制归因（对照+轨迹+分层评分）；C. 直接采用 TraceTrial-Bench 等现有 Harness 基准。 |
| 支持证据 | ①"普通 Benchmark 回答'完成了吗'；本专项进一步以对照和轨迹回答'为什么成功/失败、哪种机制导致差异'"（`docs/research/harness-capability-framework/10-research-conclusions.md:3`）。②文献综合：主流 benchmark 较少通过同模型交叉、故障注入和逐步 trace 识别 Harness 因果贡献，项目增量在于"可归因的机制试验与跨产品证据分层"（`docs/research/harness-capability-framework/02-literature-review.md:32`）。③历史实证：两道核心题无区分度、缺隔离与重复（`docs/五款Harness对比总览.md:17`）；E8 `23→1` 证明评测链本身混淆结果（`docs/research/harness-benchmark-selection/README.md:10`）。 |
| 反对证据 | ①成本与复杂度显著上升，需要冻结题包、校准评分器、三层复核（`docs/评测流程与协作规范.md:110-129`）。②TraceTrial-Bench 已提出七组件、95 题机制基准，"不得再宣称首次提出独立 Harness 评价体系"（`docs/research/harness-capability-framework/02-literature-review.md:36`）。③课程评分以任务结果为主，机制研究对当期分数贡献有限（`12-teacher-alignment.md:3`）。 |
| 选择依据 | 方案 A 被历史数据否定（全通过/全失败题不产生信息，`docs/Harness评测方向.md:9`）；方案 C 被 Worker2 评估为"任务 manifest、实现、评分器逐项审计未完成，暂不判其七 taxonomy 可直接采用"（`docs/research/harness-capability-framework/04-benchmark-comparison.md:6`）；方案 B 与项目已有的归因规范、复核体系衔接最自然。 |
| 当前决定 | 研究方向定为"特定版本的模型—产品 Harness—接入/工具—环境联合系统 + 受控对照估计 Harness 边际作用"（`docs/research/harness-capability-framework/README.md:7`）。 |
| 适用范围 | 五款产品（WorkBuddy、豆包工作、元宝、Codex CLI、DSH CLI）；课程研究报告与答辩。 |
| 剩余争议 | ①TraceTrial 官方 95 题合同与 verifier 的复用/映射尚未完成（`04-benchmark-comparison.md:6`）；②课程对"机制研究"的认可程度依据仅为教师评语转述（`12-teacher-alignment.md:3`）。 |
| 引用文件 | `docs/research/harness-capability-framework/README.md:7,13-17`；`10-research-conclusions.md:3,17`；`02-literature-review.md:32,36`；`docs/总览.md:7`；`docs/五款Harness对比总览.md:13-17`。 |
| 决策状态 | confirmed（研究方向；具体实现为 recommendation）。 |
| 版本 | v1.0（2026-12-15）。 |

---

## D2 为什么选择当前五款产品？

| 字段 | 内容 |
|---|---|
| 研究问题 | 为什么是 WorkBuddy、豆包工作、元宝、Codex CLI、DSH CLI 这五款？ |
| 原有方案 | 无书面方案记录；五款组合是项目既定事实。 |
| 可选方案 | 无从考证（缺少当时的备选清单记录）。 |
| 支持证据 | ①**导师指定（口述确认型证据）**：用户确认五款 Harness 由导师指定，导师未指定必须使用 CLI 或 GUI（用户确认，2026-12-15）。②五款名单固定出现于项目总览（`docs/总览.md:7`："用公开任务比较 WorkBuddy、豆包工作、元宝专家模式、Codex 和 DSH"）。③设备路由与入口差异已规则化：Codex/DSH 工作站 CLI，三款在 Mac Computer Use（`docs/评测流程与协作规范.md:156`）。④五款覆盖了 CLI 与 GUI 两类接入形态，构成"同请求配置不同 Harness"与"黑盒 GUI"两类观察条件（`docs/research/harness-benchmark-selection/07-priority-experiment-plans.md:9-17`）。⑤执行方式（CLI/GUI 路由）的完整选择依据、优缺点与混杂因素分析见 [11-product-execution-mode.md](11-product-execution-mode.md)。 |
| 反对证据 | ①DSH 产品公开信息 unknown，可用性判断均为条件性假设（`docs/research/harness-benchmark-selection/03-benchmark-landscape.md:55`）。②三款闭源 GUI 产品内部 trace 不可见，证据上限受限（`07-priority-experiment-plans.md:26-27`）。③"导师指定"目前为口述确认，**无书面课程文件佐证**；本条不虚构当时选型过程，仅记录确认结果。 |
| 选择依据 | 研究对象（五款）由导师指定（用户确认，2026-12-15，口述确认型证据）；执行方式（Codex/DSH 工作站 CLI、三款 Mac GUI）为**项目自主选择**，依据见 11 文件。 |
| 当前决定 | 维持五款为默认评测对象；区分"课程指定研究对象"与"项目自主执行方式"两层。 |
| 适用范围 | 全部横向比较与机制实验；报告与答辩须按 11 文件口径区分两层。 |
| 剩余争议 | ①导师指定目前仅口述确认，建议主对话补一份书面确认记录；②如需扩展产品集，需导师或主对话重新确认范围。 |
| 引用文件 | 用户确认（2026-12-15，口述）；`docs/总览.md:7`；`docs/评测流程与协作规范.md:156`；`docs/research/research-methodology/11-product-execution-mode.md`。 |
| 决策状态 | working_version（对象=导师指定、执行方式=项目自主选择的口径已确立；书面确认材料待补）。 |
| 版本 | v2.0（2026-12-15，R1 落实）。 |

---

## D3 Harness 与模型、Agent、工具、环境的边界

| 字段 | 内容 |
|---|---|
| 研究问题 | 被测对象应包含什么、排除什么？ |
| 原有方案 | 工程口语中"模型之外全是 harness"，边界模糊（`docs/research/harness-capability-framework/01-harness-definition.md:49`）。 |
| 可选方案 | A. 词源/厂商定义；B. 操作性功能边界；C. 采用 TraceTrial 的 Agent=model+harness 定义。 |
| 支持证据 | ①操作性边界判据："若某组件能改变模型可见输入、可用动作、动作的执行/反馈、跨步状态或继续/停止决策，则属于 Harness 分析边界"（`01-harness-definition.md:7`）。②术语表逐词区分 Agent/Scaffold/Framework/Runtime/Tool/Sandbox/Evaluation Harness（`01-harness-definition.md:11-22`）。③2026 预印本 *What makes a harness a harness* 指出定义不一致，主张纳入/排除式定义（`01-harness-definition.md:49`）。 |
| 反对证据 | ①边界依研究问题和部署拓扑而定，无普适答案（`01-harness-definition.md:7`）；②闭源产品内部实现不可见，边界判定在黑盒条件下只能基于可见行为（`01-harness-definition.md:47`）。 |
| 选择依据 | 功能边界可操作、可逐案声明，且与评测 Runner 的责任分离（Runner 决定实际送达提示/回收/评分，连接器失效不能算产品失效，`01-harness-definition.md:22`）。 |
| 当前决定 | 采用操作性功能边界，逐案声明范围；不声称存在公认标准（`01-harness-definition.md:5-7,49`）。 |
| 适用范围 | 能力框架定义、异常归因（`docs/归因与独立复核规范.md:14`：Harness 归因需调用链/回执证据或控制变量复现）。 |
| 剩余争议 | TraceTrial-Bench 的定义（Harness 负责运行工具、管理上下文、请求审批、派生子代理、决定何时结束，`docs/research/harness-benchmark-selection/02-tracetrial-analysis.md:25`）与本项目定义粒度不同，复用其题库时需对齐。 |
| 引用文件 | `docs/research/harness-capability-framework/01-harness-definition.md:5-22,45-49`。 |
| 决策状态 | recommendation（研究建议稿，待主对话验收）。 |
| 版本 | v1.0（2026-12-15）。 |

---

## D4 为什么仅比较任务成功率无法充分评价 Harness？

| 字段 | 内容 |
|---|---|
| 研究问题 | 端到端成功率的证据盲区是什么？ |
| 原有方案 | 早期评测以官方比较器分数矩阵为主（`docs/五款Harness对比总览.md:33-39` 结果矩阵）。 |
| 可选方案 | A. 继续只看成功率；B. 成功率+过程轨迹；C. 分层评分（机制/行为/结果/性能/功能五层）。 |
| 支持证据 | ①现有 benchmark 多为端到端成功率，SWE-agent、τ-bench 等仅提供部分过程观察，"过程评分和机制归因仍不普遍"（`docs/research/harness-capability-framework/README.md:15`）。②终态无法单独归因失败层：τ-bench"终态仍无法单独归因是哪层导致失败"（`02-literature-review.md:12`）。③项目实证：269-43/283-7 五款全通过、无区分度（`docs/research/harness-benchmark-selection/01-existing-inventory.md:30`）；52292 谁都能过、99-24 谁都过不了（`docs/五款Harness对比总览.md:18`）。④成功可能掩盖 Harness 缺陷：TraceTrial 论文"模型可能在 Harness 静默丢错时仍然成功"（`02-tracetrial-analysis.md:25`）。⑤共同盲区汇总：同模型交叉少、版本权限不同、单次运行不估方差、轨迹不完整、副作用/诚信影响弱化（`04-benchmark-comparison.md:16`）。 |
| 反对证据 | ①成功率是最容易解释和比较的指标，课程答辩直观；②过程证据采集成本高（TraceTrial 95 题含 783 个 Harness 评分项、326 个 rubric，`02-tracetrial-analysis.md:33`）。 |
| 选择依据 | 历史数据表明同通过/全通过题占多数且不产生机制信息（`01-existing-inventory.md:37,48`）；机制差异（退出码掩盖、输入改写、交付缺陷）只在过程证据中暴露（`01-existing-inventory.md:75-76`）。 |
| 当前决定 | 分层报告：最终任务完成率是联合系统结果；效率/稳定性是横向指标；机制画像单独呈现（`docs/research/harness-capability-framework/README.md:9`；分层评分建议 `09-scoring-methodology.md:3-11`）。 |
| 适用范围 | 所有报告与面板呈现；能力分不与任务分合并（`09-scoring-methodology.md:10`）。 |
| 剩余争议 | 分层呈现增加答辩复杂度；TraceTrial 的两层评分（Harness/Agent）与本项目五层画像的对应关系未正式映射。 |
| 引用文件 | `docs/research/harness-capability-framework/README.md:9,15`；`02-literature-review.md:12,32`；`04-benchmark-comparison.md:16`；`09-scoring-methodology.md:3-11`；`docs/五款Harness对比总览.md:17-18`。 |
| 决策状态 | confirmed（分层评价方向）；具体层数与呈现形式为 recommendation。 |
| 版本 | v1.0（2026-12-15）。 |

---

## D5 为什么需要机制实验和实际应用实验相结合？

| 字段 | 内容 |
|---|---|
| 研究问题 | 为什么不能只用现成 Benchmark（实际应用任务），也不能只做自主机制实验？ |
| 原有方案 | 原方案已提出"使用公开测试集建立基础结果，再针对故障恢复、状态保持等缺口设计少量专项题"（`docs/Harness评测方向.md:67`）。 |
| 可选方案 | A. 全部用现成 Benchmark；B. 全部自主构造实验；C. 结合（Baseline 用现成题 + 机制缺口用自主实验）。 |
| 支持证据 | ①现成题缺口：SpreadsheetBench/TheAgentCompany 多数题五产品全通过或只评产物，"不足以单独支撑 Harness 机制结论"（`docs/research/harness-benchmark-selection/README.md:7`）。②自主实验价值：12 项 CE-* 实验覆盖 Runner 边界、闭源 GUI 可观测性与人在回路空白，"覆盖现成 Benchmark 无法覆盖的空白"（`08-selection-recommendations.md:38`）。③TraceTrial 官方题价值：783 个 Harness 评分项的过程证据（`02-tracetrial-analysis.md:33`），但多数题依赖原生 trace/post-tool 接口，GUI 产品只能黑盒改编（`02-tracetrial-analysis.md:53`）。④Worker3 推荐方案 B 的理由：覆盖失败状态传递、验证终止、权限边界、目标修订四类机制，且每类有可现场复算的题（`08-selection-recommendations.md:112-114`）。 |
| 反对证据 | ①自主实验有"为产品定制题面"的公平性风险，需外部对照平衡（`01-existing-inventory.md:9`："不自行构造有利于某产品的题面"）；②结合方案成本最高（方案 B 约 84 次运行，`08-selection-recommendations.md:92`）。 |
| 选择依据 | 现成题与自主题的测量目标互补：Baseline 隔离模型贡献、机制题区分 Harness 行为（`01-existing-inventory.md:73-76`）。 |
| 当前决定 | **主对话已批准方案 B 进入实验准备阶段（2026-12-15，R2 落实）**。批准范围仅涉及实验准备（夹具、评分器、校准、预检材料），**不代表已批准正式产品运行**——运行仍须按 run-allowlist 与准入规则另行申请（`docs/评测流程与协作规范.md:110-121`）。备选方案 A（最低成本验证）与 C（覆盖完整性综合研究）保留为取舍记录：A 机制覆盖过窄（`08-selection-recommendations.md:118`），C 依赖未解除的接口/授权阻塞（`:107-108`）。 |
| 适用范围 | 后续选题与实验排期；P0 准备卡执行（`07-priority-experiment-plans.md`）。 |
| 剩余争议 | 方案 B 的三项配套决策中，模型身份已由用户确认（见 D7）；E6 独立评审安排仍待落实；V1/E7 fixture 审阅未完成（`08-selection-recommendations.md:94`）。 |
| 引用文件 | `docs/research/harness-benchmark-selection/README.md:7,12`；`08-selection-recommendations.md:86-120`；`docs/Harness评测方向.md:67`；主对话批准（2026-12-15，W5-RESEARCH-METHODOLOGY-02 任务说明）。 |
| 决策状态 | confirmed（方案 B 进入准备阶段的批准）；正式运行授权仍 pending。 |
| 版本 | v2.0（2026-12-15，R2 落实）。 |

---

## D6 （历史，复核门禁由 D11 更新）为什么需要独立复核、对照实验和评分器校准？

| 字段 | 内容 |
|---|---|
| 研究问题 | 为什么单次评分结果不能直接采信？ |
| 原有方案 | 项目规则已强制：三层复核门禁（机器核对、独立 AI 盲审、人工复核）、run-allowlist 冻结、评分器修订须盲化校准集验证（`docs/评测流程与协作规范.md:73-79,110-129`）。 |
| 可选方案 | A. 单次评分即采信；B. 只做机器复核；C. 三层复核+对照+校准（当时规则）。 |
| 支持证据 | ①历史案例：58296 重算值是 Worker2 自构造样例校准，"属于校准证据，不等于独立盲审"，冻结前必须完成独立评审者盲审（`docs/2026-12-15-评分口径与交付裁定.md:42`）。②E8 `23→1` 定位在 Runner shell 路径，"证明评测链本身是混淆变量，必须在归因中单列"（`docs/research/harness-benchmark-selection/README.md:10`）。③评分器缓存差异会误判：豆包 tc1 原始缓存全部缺失，官方比较器会按缓存误判（`docs/2026-12-15-评分口径与交付裁定.md:14`）。④对照设计识别力：同模型不同 Harness 才能估计 Harness 总效应（`docs/research/harness-capability-framework/07-attribution-methodology.md:19`）。⑤AI 盲审不冒充真人复核（`docs/2026-12-15-主对话交接.md:55`）。 |
| 反对证据 | ①三层复核与盲审显著增加每例成本；②评分器校准需构造正例/空跑/错误/损坏四类向量（`docs/research/harness-benchmark-selection/06-custom-experiment-design.md:21-26`），准备周期长。 |
| 选择依据 | 项目已发生多起"评分器/采集链污染结果"事件（E8 退出码、58296 缓存、160-6 回收、DSH 采集异常，`docs/research/harness-capability-framework/08-validity-and-coverage.md:42-48`），无复核体系时这些会被记成产品失败。 |
| 历史决定 | 维持项目规则：机器复核覆盖每个计分实例；独立 AI 盲审覆盖报告核心案例；人工复核覆盖作弊判定与重大争议；评分器修订须盲化校准集验证后冻结 revision/hash（`docs/评测流程与协作规范.md:73-79,125-127`）。 |
| 适用范围 | 全部计分实例与报告结论。 |
| 剩余争议 | 58296 scorer v0.3 待盲审通过后才可冻结（`docs/2026-12-15-评分口径与交付裁定.md:17`）；E6/L6 judge 与人工真值未完成（`docs/research/harness-benchmark-selection/01-existing-inventory.md:66-70`）。 |
| 引用文件 | `docs/评测流程与协作规范.md:73-79,125-129`；`docs/归因与独立复核规范.md:39-59`；`docs/2026-12-15-评分口径与交付裁定.md:14,17,42`。 |
| 决策状态 | confirmed（项目规则）。 |
| 版本 | v1.0（2026-12-15）。 |

---

## D7 同模型对照条件（Codex 与 DSH）

| 字段 | 内容 |
|---|---|
| 研究问题 | Codex 与 DSH 之间能否建立"同模型不同 Harness"对照？ |
| 原有方案 | v1.0 记录：服务端身份 unknown，只能称"同请求配置对照"（`docs/research/harness-benchmark-selection/08-selection-recommendations.md:34`）。 |
| 可选方案 | A. 维持"同请求配置、身份 unknown"口径；B. 依据用户确认的配置建立同模型对照设计（四层区分）；C. 等待服务端回执核验后再启动对照。 |
| 支持证据 | ①**用户确认（口述确认型证据，2026-12-15）**：Codex 与 DSH 当前均配置为 DeepSeek V4.1、高推理强度（High）。②既有请求记录：`deepseek-v4.1-flash-1017` / 推理强度 `high` / 协议差异（Codex Responses API 与 DSH Chat Completions API）（`08-selection-recommendations.md:34`；`07-priority-experiment-plans.md:17`）。③项目规则：记录请求 provider、模型、推理档位、协议；"实际服务端模型无证据时 unknown"（`docs/评测流程与协作规范.md:38`）。 |
| 反对证据 | ①服务端实际模型身份仍无可核验回执；用户确认的配置不等于服务端回执。②协议差异（Responses vs Chat Completions）本身就是 Harness 层差异，需在解释中单列（`docs/评测流程与协作规范.md:38`）。 |
| 选择依据 | 方案 B 能在不等待服务端核验的前提下推进实验准备（不阻塞），同时用四层区分防止把"用户确认的配置"写成"已核验的身份"；对照结论的表述强度随证据层升级。 |
| 当前决定 | 建立"同模型对照实验研究设计"（[05-experiment-design.md](05-experiment-design.md) 引用 [templates/control-variables-same-model.md](templates/control-variables-same-model.md)）。**四层配置区分**：L1 用户确认的配置（DeepSeek V4.1 + High，口述确认）；L2 客户端实际生效配置（客户端设置/环境变量快照，待采集）；L3 API 请求中的模型标识及推理参数（请求日志字段，部分已有）；L4 服务端实际模型身份（响应回执/行为核验，当前 unknown）。对照报告必须写明结论依据到哪一层。 |
| 适用范围 | Codex × DSH 的 TT-E6/E8/G2/L6/O2 候选对照（`08-selection-recommendations.md:32`）；不自动外推到三款 GUI 产品。 |
| 剩余争议 | ①L2/L4 层证据待采集；②模型版本随时间漂移，需按运行时间段记录。 |
| 引用文件 | 用户确认（2026-12-15，口述）；`08-selection-recommendations.md:32-34`；`07-priority-experiment-plans.md:17`；`docs/评测流程与协作规范.md:38`；`templates/control-variables-same-model.md`。 |
| 决策状态 | working_version（对照设计建立；结论表述强度随四层证据升级，不因等待 L4 阻塞其他准备）。 |
| 版本 | v2.0（2026-12-15，R3 落实）。 |

---

## D8 能力框架暂采纳（七维工作版本）

| 字段 | 内容 |
|---|---|
| 研究问题 | 七维框架（H1–H7）与配套分层是否成为当前工作口径？ |
| 原有方案 | v1.0 状态：research recommendation，待主对话验收（`06-recommended-framework.md:3`）。 |
| 可选方案 | A. 冻结为正式规范；B. 暂采纳为工作版本并声明调整条件；C. 继续悬置等待区分效度数据。 |
| 支持证据 | ①框架有完整操作定义、指标与证据链（`03-capability-justification.md`）。②三项维度争议已裁决（`11-dimension-disputes.md`）。③与 TraceTrial 官方体系映射已建立（D9/R5），可外部对照。 |
| 反对证据 | ①区分效度未实测（`08-validity-and-coverage.md:36,62`）；②H6 人机维度候选题仅 4 道（`05-capability-coverage.md:34`）；③"理论覆盖不等于实证验证"。 |
| 选择依据 | 方案 A 缺乏实证支撑，方案 C 使选题映射与报告口径长期悬置；方案 B 与"研究假设待检验"的定位一致。 |
| 当前决定 | **主对话暂采纳 Worker2 修订后的七维工作版本（2026-12-15，R4 落实）**：H1–H7 为当前工作口径；工作区边界与副作用控制**暂不升格**为一级维度，保留横向检查（X）；可观测性作为独立证据审计画像；任务质量（C 层）、效率/稳定性（D 层）、功能支持（E 层）分层评价。**未来调整条件**：①区分效度对照数据支持升格/合并时；②TraceTrial 95 题审计或跨产品试验显示聚合/拆分更有实证价值时；③发现覆盖缺口或不可测量维度时。调整须经主对话裁定并记录版本，不擅自冻结正式规范。 |
| 适用范围 | 选题映射、报告分层、答辩口径；不作为正式评分规范。 |
| 剩余争议 | 横向 X 的升格条件数据未产生；H6 样本不足问题未解决。 |
| 引用文件 | `docs/research/harness-capability-framework/06-recommended-framework.md:3-20`；`11-dimension-disputes.md:9,31-35`；主对话决定（2026-12-15，W5-RESEARCH-METHODOLOGY-02 任务说明）；`03-capability-justification.md`。 |
| 决策状态 | working_version（暂采纳）。 |
| 版本 | v2.0（2026-12-15，R4 落实）。 |

---

## D9 七维与 TraceTrial 官方体系的正式映射

| 字段 | 内容 |
|---|---|
| 研究问题 | 七维工作版本与 TraceTrial 七组件（C/E/G/L/O/T/V）如何对应？ |
| 原有方案 | v1.0 仅临时映射（Worker3 选题标签，`02-tracetrial-analysis.md:37-45`）。 |
| 支持证据 | ①TraceTrial 官方七组件定义与题数/节点数实测（`02-tracetrial-analysis.md:14,37-45`）。②Worker2 对两组粒度差异的分析（`05-framework-evaluation.md:22`；`11-dimension-disputes.md:39`）。 |
| 当前决定 | 建立**多对多**正式映射矩阵：[12-tracetrial-mapping.md](12-tracetrial-mapping.md) 与机器可读 [tracetrial-mapping.csv](tracetrial-mapping.csv)。映射保留官方原始定义；标注覆盖程度、无法映射的机制与重复测量风险。映射用于选题对照与答辩，不用于改写任一方定义。 |
| 适用范围 | 候选题重映射（`04-selection-criteria.md:81-83` 声明的临时标签可据此替换）、覆盖缺口分析、答辩对照。 |
| 剩余争议 | TraceTrial 题库/verifier 逐项审计未完成，映射基于论文与任务文件静态核验；审计后如发现机制定义偏差需更新映射。 |
| 引用文件 | `docs/research/harness-benchmark-selection/02-tracetrial-analysis.md:37-45`；`docs/research/harness-capability-framework/05-framework-evaluation.md:22`；`12-tracetrial-mapping.md`。 |
| 决策状态 | working_version（映射建立；随 TraceTrial 审计进展更新）。 |
| 版本 | v2.0（2026-12-15，R5 落实）。 |

---

## D10 双层评分与四栏报告

confirmed · 2026-12-15 用户摘要 W5-RESEARCH-DECISION-03（D10–D12 共用依据）。官方保留原分母，七维过程评分逐题补足未覆盖机制，避免重复奖励。效率稳定性、异常归因与证据等级另列，不合成总分或排名。见[评分规范](13-scoring-methodology.md)。

## D11 独立复核调整

confirmed · 保留已完成人审历史。常规采用程序评分、自动校准、独立 AI 与关键证据交叉验证，不新增真人盲审门槛。官方真人要求另行保留，未满足不得声称完整官方评分。旧 D6 的对照与校准继续有效。

## D12 推进范围与 R7

confirmed · R7 正式采用。E7 与 CE-TOOLFAIL-001 优先，两端独立，E8 不重跑。S4 后限 Codex 探索，正式扩大另行准入。D7 用户配置确认不替代生效证据。工程同步待办见[交接](execution-decisions-20261215.md)。

## D13 跨 Harness 实例身份及查重规范

confirmed · 2026-12-16 用户决策。已有 Codex 运行被误用为拒绝 DSH 的理由。case_id 定义共享测试实例，harness_id 定义被测产品，run_id 定义一次执行。不同产品共享冻结输入是正常对照，禁止仅按 case_id 或输入哈希跨产品去重。同产品不同条件独立，正常组、故障组及计划重复序号分别记录。同产品同题目版本同条件同序号已完成须查重并明确复跑依据，运行中或状态未知禁止自动重发。见[判例与实现核验](14-run-identity.md)。不扩大 D12 授权。

## 待主对话裁决事项汇总（v2.0 更新）

| # | 事项 | 现状 | 出处 |
|---|---|---|---|
| R1 | 五款产品选择依据 | **已落实（D2）**：对象为导师指定（口述确认，2026-12-15）；执行方式自主选择（11 文件）。剩余：导师指定的书面确认材料待补 | D2；`11-product-execution-mode.md` |
| R2 | 方案 B 批准 | **已落实（D5）**：批准进入实验准备；正式运行授权仍待 run-allowlist 流程 | D5 |
| R3 | 同模型对照资格 | **已落实（D7）**：用户确认 DeepSeek V4.1 + High（口述确认型证据）；四层区分建立；L2/L4 层证据待采集，不阻塞其他准备 | D7；`templates/control-variables-same-model.md` |
| R4 | 七维框架与横向 X | **已落实（D8）**：暂采纳为 working version；X 不升格；调整条件已声明 | D8 |
| R5 | 七维与 TraceTrial 映射 | **已落实（D9）**：多对多映射矩阵交付；随 TraceTrial 审计更新 | D9；`12-tracetrial-mapping.md` |
| R6 | 候选题库文字统计修正 | 2026-12-16 已核对文字修正，EX 11、OB 12，与 JSON 一致 | `09-selection-stats-reconciliation.md` |
| R7 | 区分度评价规范的采用 | 已正式采用，见 D12 | `10-discrimination-evaluation.md` |

### 2026-12-16 实施跟踪（沿用 D10–D12）

R6 文字修正已落实，选题状态不随统计修正改变。D11 已同步至 SOP、两项 Skill 和检查器诚信分支，普通分支仍有冲突，见[交接核验](execution-decisions-20261215.md#20261216)。本次无新增研究裁决。
