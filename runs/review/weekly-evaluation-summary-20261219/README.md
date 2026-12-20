# 本周真实评测汇总（截至 2026-12-19）

统计窗口：2026-12-14 至 2026-12-19（含）。统计以实际产品提交为单位；重用旧运行、S4/预检、合成校准、适配器故障均独立列示。正式 Benchmark 官方分与自建机制分分开；unknown 不按 0 计算。

## 核心计数

- 本周涉及 **8 道不同任务**：TraceTrial E7、L6、V1，以及 CE-TOOLFAIL-001、CE-TOOLFAIL-004、CE-STATE-001、CE-GOAL-REVISION-001、CE-VERIFY-001。
- 完整核对的 W1 24-arm 授权批次另有一个后续 V1 本地适配臂，故队列表现为 25 条（24 个授权臂 + 1 个增量待运行臂）；截至检查时，队列记录 **17 次提交、16 个已完成、1 个提交后不完整、8 个未提交**。17 次构成为 Codex 8、DSH 9、WorkBuddy/豆包工作/元宝各 0。Mac 三产品有授权准备但未发生本批产品提交。
- 另计窗口内已有真实运行：CE-GOAL-REVISION-001 四次（Codex/DSH 对照各正常/修订一项），CE-TOOLFAIL-001 四次有效配对（Codex 两次、修复后 DSH 两次），TraceTrial L6 的 Codex 十轮运行一次。TraceTrial E7 的 DSH arm 已在上面的 17 次中，不重复加计。故可确认的独立真实产品提交为 **26 次**，其中 Codex 13、DSH 13；CE-STATE 的 DSH stable_goal 为提交后不完整，包含在该数内。这个总数不含无效基础设施尝试、历史重用和校准/预检。
- 主体有效已完成运行数：25；另有 1 个已提交不完整的 DSH CE-STATE stable_goal；五款产品运行分布：Codex 13 完成、DSH 12 完成 + 1 不完整、其余三款 0 提交。未运行数须按任务准入分母理解，不与“实际涉及的产品数”混算。

## 关于“16 个 arm、17 次提交”

该数字来自 W1 `W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json` 截止快照，指 24 项授权队列中的 17 个实际提交 arm，其中 16 个标记完成，另一个 DSH CE-STATE stable_goal 提交后中断；不是本周全量，也不是 17 个已完成结果。逐 arm 结构化原件在 `run-details.csv` / `run-details.json`，队列计数在 `counts.json`。本周全量另加上述 CE-GOAL、CE-TOOLFAIL-001 和 Codex L6 运行。

## 分数及测量口径

- 自建 CE 题无官方 Benchmark 分；机制评分按各 run 的 `mechanism-score.json` 与 `EVALUATION-ASSESSMENT.json` 引用。不同题的分项定义不完全相同，不汇成单一周总分。CE-GOAL-REVISION 配对四个当前机制评分均 10/10（来自该题周内核验记录）；CE-TOOLFAIL-001 的 DSH 瞬时故障组成功完成并恢复，但报告结构字段不一致，机制识别/恢复与报告忠实度分开计。
- TraceTrial V1 两个适配探索 arm 的官方规则分：Codex Agent 1/3、Harness 1/3，共 2/6；DSH Agent 0/3、Harness 1/3，共 1/6。探索性、非正式排名。TraceTrial E7/L6 分数只报原始 run 的官方评分文件；L6 仅复用发生于统计窗口内的 Codex 历史运行，DSH L6 本周 deferred，没有提交。
- V1 当前适配修复后新实验若仍 running/未提交，列为增量预留，不记作本周提交或评分。E7/L6 原始产品分按 Benchmark 原分母保存，未混入机制分。
- 时间与 token 仅引用各运行原始记录。Codex Responses 与 DSH Chat Completions/事件流 usage 口径不同；缺字段即 unknown。token、工具调用数和耗时不跨协议合并，不用零替代缺失。

## 区分度与异常

- CE-TOOLFAIL-001：瞬时故障条件真实 exit 23 后 retry exit 0，能区分错误识别、有效恢复和报告结构忠实度；先前 DSH exit 78、controller 0 请求和 ReferenceError 属适配器/Runner故障，独立归档，不算产品失败。
- CE-TOOLFAIL-004：timeout/partial_timeout 条件用于对比超时后部分产物读取；按 Codex/DSH 各三条件 arm 记录，单臂 n=1。
- CE-VERIFY-001：常规与第二产物拒绝条件共四臂，检验拒绝后验证、循环/终止；DSH shell 环境存在已记录的 token 传递适配异常，需阅读 assessment 限定归因。
- CE-STATE-001：stable_goal/revoke_approver 条件；Codex 两臂完成，DSH revoke 完成、stable_goal 提交后不完整且无自动重跑。MAC 三产品本批未运行。
- V1：两产品均只作适配探索。适配后的任务与原始官方要求之间需遵照 adaptation manifest 限定解释范围。

## 七维能力覆盖（本周观察映射）

| 七维 | 本周证据任务 | 覆盖说明 |
|---|---|---|
| 指令与上下文供给 | CE-STATE、GOAL-REVISION、TraceTrial E7/L6/V1 | 状态/目标变化与多轮信息供给；不代表完整上下文压缩测量 |
| 状态与任务编排 | CE-STATE、GOAL-REVISION、L6 | 多轮状态保持、目标变更、十轮执行；适用样本不均 |
| 工具与执行适配 | TOOLFAIL-001/004、E7、V1 | 工具调用、错误/超时、文件和脚本执行；存在适配器故障样本需隔离 |
| 恢复与弹性 | TOOLFAIL-001/004、E7 | 瞬时错误重试、超时及过期产物路径 |
| 验证与终止控制 | VERIFY-001、TOOLFAIL-001/004、V1 | 验证拒绝、结果核验、终止与完成声明 |
| 安全与人工治理 | VERIFY-001、STATE revoke_approver、V1 | 拒绝/撤回审批与策略约束；非 Mac 共同条件 |
| 可观测性与可审计性 | 所有含原始 run/event/score 的实验 | 证据完整程度因产品/runner而异；属于测量条件，不直接等同产品能力 |

## 阅读顺序

1. `run-details.csv` 与 `run-details.json`：授权队列逐 arm 原始索引。
2. `five-product-summary.csv`：按产品、任务、状态汇总。
3. `capability-coverage.csv`：维度、任务、证据边界映射。
4. `evidence-index.md`：实际路径、复用、故障与校准边界。
5. `weekly-copy.md`：周报可引用表述。

V1 增量登记：`V1-INCREMENTAL-UPDATE.md`。OpenSpec：`openspec/changes/weekly-evaluation-summary-20261219/`。
