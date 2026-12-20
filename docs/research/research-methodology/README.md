# 研究方法论与答辩证据体系（research-methodology）

状态：Worker5 交付（任务 W5-RESEARCH-METHODOLOGY-01/02），v2.0（2026-12-15）。OpenSpec change：`openspec/changes/add-research-methodology/`（strict 校验通过）。

## 2026-12-19 轨迹与评分有效性

W5-TRACE-SCORING-VALIDITY-20261219 复核 E7、L6、V1 五次探索运行与 CE-TOOLFAIL-001 四个有效条件格，保留排除记录与复现限制。

[完整专题](15-trace-scoring-validity.md) · [周报正文](15-trace-scoring-validity-weekly.md) · [归因和反事实](15-trace-scoring-validity-matrix.md) · [证据索引](15-trace-scoring-validity-evidence.md) · [结论强度](15-trace-scoring-validity-strength.md) · [答辩问题](15-trace-scoring-validity-defense.md) · [导师要求及整改](15-trace-scoring-validity-remediation.md)

## 2026-12-16 D13 已批准

[跨 Harness 实例身份及查重规范](14-run-identity.md)含判例、离线核验和 Worker1 修复要求。

## 2026-12-16 实施核对

R6 文字修正已落实。D11 常规复核规则已同步，官方真人例外仍有一处检查器缺口，见[复现记录](execution-decisions-20261215.md#20261216)。本次未新增运行授权。

## 当前决策 · 2026-12-15 W5-RESEARCH-DECISION-03

[执行交接](execution-decisions-20261215.md) · [双层评分](13-scoring-methodology.md) · [模板](templates/dual-layer-scoring.md) · [合成示例](templates/tool-failure-example.md)。旧版状态按 D10–D12 更新。

## 定位

把 Worker2 的能力体系研究（`../harness-capability-framework/`）与 Worker3 的选题研究（`../harness-benchmark-selection/`）整理成**可追溯、可解释、能支持最终报告和答辩**的方法论档案。本目录只读引用两份研究原件，不修改任何原始运行、评分、面板或历史分数；不冻结能力框架、不确定正式选题。

## 文件导航

| 文件 | 内容 | 状态口径 |
|---|---|---|
| [01-research-objectives.md](01-research-objectives.md) | 研究对象、六个核心研究问题摘要、范围与限制 | 引用式整理 |
| [02-capability-framework-evolution.md](02-capability-framework-evolution.md) | 八维→十维候选→七维→修订七维演化证据链；第一轮七维文本缺失的显式标注 | 已发生记录 |
| [03-capability-justification.md](03-capability-justification.md) | 当前七维工作版本逐维证据链、完整性核查、支撑与风险 | **非定论**（工作版本） |
| [04-benchmark-selection-methodology.md](04-benchmark-selection-methodology.md) | 130 条候选实测构成、五阶段选题流程（建议）、题目状态术语表、台账口径 | 建议流程 vs 已发生记录分开 |
| [05-experiment-design.md](05-experiment-design.md) | 实验设计类型总表与既有约束 | 引用式整理 |
| [06-attribution-methodology.md](06-attribution-methodology.md) | 责任类别、证据强度、归因流程、8 个历史案例示范 | 引用式整理 |
| [07-validity-and-threats.md](07-validity-and-threats.md) | 构念/内部/外部/统计效度威胁与表述纪律 | 风险清单 |
| [08-defense-questions.md](08-defense-questions.md) | 24 个答辩问题：建议回答/证据/追问/尚缺材料 | 预案 |
| [09-selection-stats-reconciliation.md](09-selection-stats-reconciliation.md) | 130 条候选库统计口径核对（TT/EX/OB/CE vs 来源字段），统一口径与修正建议 | 核对记录 |
| [10-discrimination-evaluation.md](10-discrimination-evaluation.md) | 实验区分度与研究价值评价：六种结果形态处置、试跑层级、有效性检查、防偏差规则 | 已采用 R7 |
| [11-product-execution-mode.md](11-product-execution-mode.md) | 课程指定研究对象 vs 项目自主执行方式；CLI/GUI 对比与跨端混杂因素 | R1 落实 |
| [12-tracetrial-mapping.md](12-tracetrial-mapping.md) | 七维工作版本与 TraceTrial C/E/G/L/O/T/V 的多对多正式映射 | R5 落实 |
| [decision-log.md](decision-log.md) | 13 条研究决策记录（D1–D13；confirmed / recommendation / working_version / pending_ruling）+ 待裁决 R1–R7 | 决策记录 v2.0 |
| [selection-decisions.csv](selection-decisions.csv) | 130 行逐题决策台账（脚本生成） | decision_status 默认 pending |
| [evidence-mapping.csv](evidence-mapping.csv) | 维度证据链映射（43 行） | 引用位置可核查 |
| [tracetrial-mapping.csv](tracetrial-mapping.csv) | 映射矩阵机器可读版（17 行） | R5 交付 |
| [templates/experiment-design-template.md](templates/experiment-design-template.md) | 统一实验设计模板 | 建议工具 |
| [templates/attribution-template.md](templates/attribution-template.md) | 责任归因模板 | 建议工具 |
| [templates/control-variables-same-model.md](templates/control-variables-same-model.md) | 同模型对照控制变量模板（四层配置区分） | R3 落实 |
| [templates/admission-checklist.md](templates/admission-checklist.md) | 实验准入检查表（区分度/有效性门禁，交实验工程负责人） | 已采用 R7 |
| [_working/build_selection_decisions.py](_working/build_selection_decisions.py) | 台账生成脚本（可复现） | 复算入口 |

## 台账复算

```bash
cd docs/research/research-methodology
python _working/build_selection_decisions.py \
  ../harness-benchmark-selection/data/candidates.json \
  selection-decisions.csv
```

预期输出：130 行（pending=126，excluded_ruled=4）。四道排除题有主对话书面裁定（见 `decision-log.md` 待裁决表与裁定文件链接）；其余 126 条 decision_status 保持 `pending`，待正式选题裁决后更新。

## 使用边界

- 引用行号以 2026-12-15 文件内容为准；上游文件变更后需复核行号。
- 03 文档的支撑与风险不得摘成"框架已验证"；04 的五阶段流程不得写成已执行历史；R7 已采用。
- 口述确认型证据（导师指定五款、DeepSeek V4.1 配置）引用时保留"用户确认（2026-12-15）"标注，不写成已核验回执（见 decision-log 头部说明）。
- 待主对话/相关负责人裁决事项集中列在 `decision-log.md` 末尾（R1 已落实、R2 已批准准备、R3/R4/R5 已落实，R6 文字已修正，R7 已采用）。
