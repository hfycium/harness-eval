# 任务

- [x] 阅读 AGENTS.md、评测流程与协作规范、Harness评测方向、评测协调状态、三份主对话裁定/交接、归因与独立复核规范、周报。
- [x] 阅读 Worker2 能力体系研究目录（01–13）与 Worker3 Benchmark 选题研究目录（01–08 及 data/）。
- [x] 核查两项研究的 OpenSpec change 与两个评测 Skill。
- [x] 用脚本统计 130 条候选记录的实际构成（来源、版本、优先级、准入状态、机制分布），核对与 130/95 口径的差异。
- [x] 建立 OpenSpec change `add-research-methodology`（proposal/design/tasks/specs delta）。
- [x] 编写 decision-log.md：6 条研究决策记录，逐条给出文件路径+行号引用，缺失依据显式标注。
- [x] 编写 01-research-objectives.md（研究目标与问题边界）。
- [x] 编写 02-capability-framework-evolution.md（八维→十维→七维→修订七维演化证据链，标注第一轮七维文本缺失）。
- [x] 编写 03-capability-justification.md（当前七维工作版本的支撑与风险、与 TraceTrial 官方体系异同、逐维证据链）。
- [x] 编写 04-benchmark-selection-methodology.md（五阶段选题流程建议、题目状态区分、130 条台账口径）。
- [x] 脚本生成 selection-decisions.csv（130 行，字段完整，逐行来自 candidates.json）与 evidence-mapping.csv。
- [x] 编写 05-experiment-design.md、06-attribution-methodology.md、07-validity-and-threats.md。
- [x] 编写 templates/experiment-design-template.md 与 templates/attribution-template.md。
- [x] 编写 08-defense-questions.md（24 问）与 README.md。
- [x] 运行 `openspec validate add-research-methodology --strict` 校验。
- [x] 第一轮交付验收通过，主对话补充 R1–R5 决策事实。
- [x] 核对候选题库统计口径差异（TT/EX/OB/CE 前缀 vs benchmark 来源字段），写 09-selection-stats-reconciliation.md，形成统一口径与修正建议（不改 Worker3 原件）。
- [x] decision-log.md 更新至 v2.0：D2 落实 R1（导师指定=口述确认型证据+执行方式自主选择）、D5 落实 R2（方案 B 批准进入准备）、新增 D7（R3 同模型对照四层配置）、D8（R4 七维暂采纳 working version）、D9（R5 映射）；待裁决表更新为 R6/R7。
- [x] 新增 11-product-execution-mode.md：研究对象与执行方式两层区分、CLI/GUI 对比与跨端混杂。
- [x] 新增 templates/control-variables-same-model.md：四层配置区分与 14 项控制变量清单（Harness 设计差异 vs 外部变量分界）。
- [x] 新增 12-tracetrial-mapping.md 与 tracetrial-mapping.csv：多对多映射，保留官方定义，覆盖程度、无法映射机制与重复测量风险。
- [x] 新增 10-discrimination-evaluation.md：六种结果形态处置、试跑层级关系、有效性检查维度、防偏差规则。
- [x] 新增 templates/admission-checklist.md：可执行准入检查表（交实验工程负责人）。
- [x] 更新 README.md 索引与 05 文件（同模型对照设计引用）。
- [x] 第二轮 strict 校验：`openspec validate add-research-methodology --strict`。
- [ ] 主对话验收。R6 文字修正已于 2026-12-16 核对。R7 已采用（D12）。

## W5-RESEARCH-DECISION-03

- [x] 更新决策、评分与设计规范、R7 检查表和复核口径。
- [x] 交付双层模板、合成工具恢复示例及工程待办定位。
- [x] 2026-12-16 核对 R6、D11 与 S4/S7 分支，记录普通案例官方人审状态冲突，工程修复由 Worker1 跟进。

- [x] D13 记录跨产品运行身份、判例、合成账本核验及 Worker1 工程待办。

## 2026-12-19 W5-TRACE-SCORING-VALIDITY-20261219

- [x] 复核 E7、L6、V1 五份冻结评分与事件，分列协议、表示、解析、环境及预检问题。交付 [周报专题](../../../docs/research/research-methodology/15-trace-scoring-validity.md)、[证据索引](../../../docs/research/research-methodology/15-trace-scoring-validity-evidence.md)及[答辩问题](../../../docs/research/research-methodology/15-trace-scoring-validity-defense.md)。
- [x] 仅在内存中复核冻结判据与单因素样例，保留历史评分。工作站后续容器验证见证据索引 V8，独立真人裁决及五款同批执行另行跟踪。
- [x] 补充 CE-TOOLFAIL-001。按 W2-03 和 W2-04 核对两组探索对照、排除记录、专用启动器摘要和复现限制。沿用既有实验与校准，未重新运行产品或评分器。
- [x] 在[研究目录](../../../docs/research/research-methodology/README.md)登记七项材料。专题覆盖七环节分析、三类评分、三方改进和验收建议。另列周报正文、反事实与归因、原始证据、结论强度、答辩和导师整改映射。
