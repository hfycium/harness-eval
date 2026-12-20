# 09 候选题库统计口径核对与统一

状态：Worker5 交付（W5-RESEARCH-METHODOLOGY-02），2026-12-15。数据来源：`docs/research/harness-benchmark-selection/data/candidates.json`（`candidate_count=130`，`generated=2026-12-15`）。本文不修改 Worker3 原始候选库；差异结论与修正建议见第四节。

## 2026-12-16 核对结果

R6 文字修正已落实。按[候选库](../harness-benchmark-selection/data/candidates.json)的 candidate_id 首段重计，TT 95、EX 11、OB 12、CE 12，共 130 条。[覆盖表](../harness-benchmark-selection/05-capability-coverage.md)已列 EX 11、OB 12。下文差异描述保留初核时点。

## 一、两套口径的实测数字

**机器可读实测**（脚本逐条计数 `candidate_id` 前缀与字段值）：

| 分类轴 | 实测值 |
|---|---|
| 按 ID 前缀 | TT 95、EX 11、OB 12、CE 12，合计 130 |
| 按 `benchmark` 字段 | TraceTrial-Bench 95、Custom 12、SpreadsheetBench 6、TheAgentCompany 3、TraceTrial-local-adaptation 1、project-local 1、其他 Benchmark 单条 12，合计 130 |
| 按 `priority` | P0 10、P1 17、P2 92、Baseline 8、Excluded 3 |
| 按 `admission_status` | reserve_p2 94、design_ready_not_admitted 12、blocked_interface 7、excluded_current_version 4、ready_baseline 4、preparation_p1 3、excluded_not_harness 2、blocked_p0_candidate / blocked_scorer_pending_blind_review / blocked_boundary_unverified / ready_evidence_closure 各 1，合计 130 |

**Worker3 文字口径**（`05-capability-coverage.md:9-18`）：TT 95、项目已有成果/候选题（EX）10、其他 Benchmark 筛选条目（OB）13、自主机制实验（CE）12，合计 130。

**Worker5 第一轮口径**：TT 95、自主实验 12、SpreadsheetBench 6、TheAgentCompany 3、其他储备 14（=E8 改编 1 + 股票分析 1 + OB 12），reserve_p2 94。

## 二、差异原因分析

1. **分类轴不同（主因）**。Worker3 的 EX/OB/CE/TT 是**功能分类**（已有成果 / 外部储备 / 自主实验 / 官方题）；Worker5 第一轮的细分是**来源字段分类**（benchmark 列取值）。两者都自洽地加总到 130，但边界记录归桶不同。
2. **恰好一条记录造成 EX/OB 各差 1**。ID 前缀实测 EX=11、OB=12，而 Worker3 文字为 EX=10、OB=13。EX-* 明细共 11 条（SB 6 + TAC 3 + `EX-TT-E8-CMD` 1 + `EX-STOCK-ANALYSIS` 1）。最可能的解释：Worker3 的文字统计把 `EX-TT-E8-CMD`（benchmark=TraceTrial-local-adaptation）或 `EX-STOCK-ANALYSIS`（benchmark=project-local）归入了"其他"桶，使 EX 少 1、OB 多 1；候选库 JSON 内没有对应的显式分类字段，无法从数据侧复原其当时归桶逻辑。**这不是数据错误**：优先级与准入状态两套口径完全一致，JSON 与 CSV 一致性校验 PASSED（`README.md:42`）。
3. **数字 130/95 本身无冲突**。三套口径的 130 与 TT 95 互相印证；`Task/final.manifest` 实测 95 行（`02-tracetrial-analysis.md:13`）。

## 三、统一统计口径（建议）

**权威来源**：`data/candidates.json` 及其校验器 `tools/validate-candidates.py`。任何文字统计与 JSON 冲突时以 JSON 为准；文字修订建议见第四节。

统一采用**两级分类**：

| 级别 | 分类 | 取值 |
|---|---|---|
| 主分类（机器可读） | 按 `candidate_id` 前缀 | TT 95 / EX 11 / OB 12 / CE 12 |
| 次级属性（来源） | 按 `benchmark` 字段 | TT 内全部 TraceTrial-Bench；EX 内 SB 6 + TAC 3 + TT-local-adaptation 1 + project-local 1；OB 内 12 个外部 Benchmark；CE 内全部 Custom |

对应关系：Worker3 的"项目已有成果 10"→ 机器口径 EX 11（多出的一条为归属两可的 E8 改编或股票分析）；"其他 Benchmark 13"→ OB 12（同理少 1）。引用统计时必须写明使用哪一级分类。

## 四、原修正建议（2026-12-15 历史）

1. `docs/research/harness-benchmark-selection/05-capability-coverage.md:11-13` 的"项目已有成果/候选题 10、其他 Benchmark 筛选条目 13"建议改为"11、12"，或在其下加注"EX-TT-E8-CMD 与 EX-STOCK-ANALYSIS 的归桶以 ID 前缀口径（EX）为准"。修改权在 Worker3/主对话。
2. 后续所有引用候选库统计的文档统一声明："计数以 candidates.json 为准，主分类按 candidate_id 前缀 TT/EX/OB/CE"。
3. `selection-decisions.csv`（research-methodology 目录）已按 JSON 逐行生成，无需修改；其 `benchmark` 字段即次级来源属性。

## 五、验证记录

- 计数脚本：本文第一节的数字由 `python` 内联统计生成（按前缀/字段分组计数），与 `tools/validate-candidates.py` 的 PASSED 结果（130 条、JSON/CSV 一致）互证。
- 未发现需要修改 JSON/CSV 的数据错误；本节差异均为文字统计的分类口径问题。
