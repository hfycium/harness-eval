# 04 选题方法论与逐题决策台账

状态：方法论整理稿（Worker5），2026-12-15，v1.0。

**写作口径声明**：本文的"五阶段选题流程"是**建议流程**，尚未在历史上按此流程完整执行过；已发生的是 Worker3 的题库建设（十项评价因素 + 三段式判定，`docs/research/harness-benchmark-selection/04-selection-criteria.md`）与主对话的逐题裁定。本文不把建议写成历史事实。

## 一、130 条候选记录的实际构成（2026-12-15 实测）

统计来自 `docs/research/harness-benchmark-selection/data/candidates.json`（`candidate_count=130`，`generated=2026-12-15`），由脚本逐项计数：

**按 benchmark 来源（18 类）**：

| 来源 | 数量 | 版本 |
|---|---:|---|
| TraceTrial-Bench（官方题） | 95 | `6bd9524`（2026-10-26），固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`（`02-tracetrial-analysis.md:12`） |
| Custom（自主机制实验 CE-*） | 12 | design-v0.1，全部 `design_ready_not_admitted` |
| SpreadsheetBench（项目已有 EX-*） | 6 | `e2758ac…`（5 题）+ corrected-pilot-20261209 |
| TheAgentCompany（EX-TAC-*） | 3 | 1.0.0（源码 `98b68ef…`） |
| TraceTrial-local-adaptation（E8 改编） | 1 | cmd-20261124 |
| project-local（股票分析） | 1 | 20261213 |
| 其他 Benchmark 单条储备（AppWorld、WorkArena++、WebArena、Terminal-Bench、tau2-bench、AgentRetry、CATCH、HSA、Judged Useless、AgentDojo、BFCL、GAIA） | 各 1，共 12 | 多数版本未固定（见 `03-benchmark-landscape.md:48-55` 冲突与未核实项） |

**按优先级**（与 `04-selection-criteria.md:45-51` 声明一致）：P0=10、P1=17、P2=92、Baseline=8、Excluded=3。

**按准入状态**：`reserve_p2` 94、`design_ready_not_admitted` 12、`blocked_interface` 7、`excluded_current_version` 4、`ready_baseline` 4、`preparation_p1` 3、`excluded_not_harness` 2、`blocked_p0_candidate`/`blocked_scorer_pending_blind_review`/`blocked_boundary_unverified`/`ready_evidence_closure` 各 1。

**关键口径核对**：
- 任务提示中的"TraceTrial 固定版本 95 题"与实测一致：95 条 TT-* 记录对应 `Task/final.manifest` 的 95 题（`02-tracetrial-analysis.md:13`）。
- "当前无任何 `ready_p0` 条目"与实测一致：10 道 P0 中 6 道 `design_ready_not_admitted`、3 道 `preparation_p1`、1 道 `blocked_p0_candidate`（`04-selection-criteria.md:70`）。
- 上游 HEAD 有 1 题不在论文 manifest（`V1-archive-migration-002`），未混入库（`02-tracetrial-analysis.md:19-21`）。

## 二、五阶段选题流程（建议）

**性质：建议流程。** 它把 Worker3 已有的十项因素（`04-selection-criteria.md:7-18`）与项目流程规范（`docs/评测流程与协作规范.md:7-18` 阶段表）串成可复用的流水线；正式选题批准前不据此执行任何运行。

| 阶段 | 问题 | 通过条件（进入下一阶段） | 对应已有记录 |
|---|---|---|---|
| S1 研究相关性 | 是否必须改变 Harness 机制才能观察差异？ | 至少一项 Harness 机制是自变量或必要观测条件；明确"已有题不能回答的问题" | 因素 1/9（`04-selection-criteria.md:9,17`） |
| S2 测量有效性 | 评分器能否拒绝伪正确？预期分叉条件是否可预先说明？ | 四类校准（正确/关键错误/空跑/缺证据）方案存在；对照条件明确 | 因素 2/8；评分修订规则（`docs/评测流程与协作规范.md:125-127`） |
| S3 实验可行性 | 五产品能否在可解释条件下执行？成本与阻塞是否可解除？ | 差异可解释；`interface_blocked` 单列不写失败；阻塞有解除步骤 | 因素 6/7；`04-selection-criteria.md:14-15` |
| S4 责任可归因性 | 能否区分 model/harness/tool_environment/task/scorer/evaluation_process？ | 至少能排除"只看终态"与"Runner 边界"两类竞争解释 | 因素 3；`docs/归因与独立复核规范.md:11-22` |
| S5 能力覆盖与重复测量控制 | 是否与既有题同族？能力覆盖缺口是否被填补？ | 一题只计一个主要维度（`role=major`）；同族题不作独立样本累加 | `04-selection-criteria.md:74`；`05-capability-coverage.md:54-60` |

**使用方式**：任一阶段不通过即停在该阶段并记录依据；通过不等于获得运行授权（run-allowlist 冻结仍按 `docs/评测流程与协作规范.md:110-121` 执行）。

## 三、题目状态区分（术语表）

以下状态链把 Worker3 的 `priority`/`admission_status` 字段与流程规范面板状态对齐：

| 状态 | 定义 | 数据来源 |
|---|---|---|
| 候选题 | 已进入 candidates.json 的 130 条 | `data/candidates.json` |
| 推荐题 | Worker3 推荐 P0（10 道）与方案 B（9 项） | `08-selection-recommendations.md:7-18,90` |
| 已准备题 | 有准备卡/校准材料（如 E6 四类向量已校准、judge 未校准） | `07-priority-experiment-plans.md`；`01-existing-inventory.md:66-70` |
| 已准入题 | `ready_p0` / `ready_baseline`——当前仅 baseline 4 条 + E8 证据闭环 1 条，无 `ready_p0` | `04-selection-criteria.md:59-70` |
| 已执行题 | 有产品运行记录（E8 五产品改编、SpreadsheetBench 六题、TAC SQL/PDF 等） | `01-existing-inventory.md:19-26` |
| 正式纳入分析 | 经主对话裁定进入比较口径（如 crossharness v2） | `docs/2026-12-14-主对话裁定-冲突与范围.md:9` |
| 排除题 | 题面/评分实质歧义或非 Harness 机制（493-18、115-31、报价题、股票分析、BFCL、GAIA） | `docs/2026-12-14-主对话裁定-冲突与范围.md:40-43`；`01-existing-inventory.md:85` |

**不合并的状态**：`none_not_run` 不是失败、`interface_blocked` 不是运行失败、`unknown` 不写 0（`01-existing-inventory.md:94-98`）。

## 四、selection-decisions.csv 逐题决策台账

- 生成方式：脚本 `_working/build_selection_decisions.py` 从 `data/candidates.json` 逐行映射生成（可复现，非手写抽样）。
- 字段：`candidate_id, benchmark, benchmark_version, source_revision, primary_capability, measurement_objective, candidate_reason, admission_basis, exclusion_basis, execution_conditions, scoring_conditions, evidence_requirements, confounding_factors, decision_status, owner, decision_date, evidence_links`。
- `decision_status` 规则：全部题目正式选题未确定，默认 `pending`；仅四道有主对话书面裁定的排除题（EX-SB-493-18、EX-SB-115-31、EX-TAC-QUOTE、EX-STOCK-ANALYSIS）标 `excluded_ruled`，并链接裁定文件。
- 字段映射说明：`admission_basis` 取自 `existing_evidence`；`exclusion_basis` 取自 `blockers`；`execution_conditions` 合并 `required_environment`+`adaptation_requirements`；`scoring_conditions` 合并 `scoring_method`+`calibration_requirements`；`decision_date` 仅排除题填裁定日期（2026-12-14），其余留空。

## 五、与已有规则的衔接

- 本流程不替代 `04-selection-criteria.md` 的十项因素——它是该标准的阶段化封装；冲突时以 Worker3 原文为准。
- 任何优先级调整"必须写明新增证据与字段变更，不静默改分"（`04-selection-criteria.md:79`）。
- 正式选题批准权在主对话；台账 `decision_status` 从 `pending` 变更须引用主对话裁定文件。
