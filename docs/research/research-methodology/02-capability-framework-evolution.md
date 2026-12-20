# 02 能力维度演化过程（八维 → 十维候选 → 修订七维）

状态：方法论整理稿（Worker5），2026-12-15，v1.0。本文整理维度版本演化中**实际有书面记录**的部分；无独立书面记录的版本显式标注证据局限，不编造版本差异。

## 证据总览

| 版本 | 存在形式 | 书面证据 | 完整性 |
|---|---|---|---|
| 原八维方案 | 独立文档 | `docs/Harness评测方向.md:9-18`（2026-11-25） | 完整（含维度表、核心问题、可观察指标） |
| 中间十维候选 | ①Worker2 批判对象 ②Worker3 临时工作标签 | ①`docs/research/harness-capability-framework/05-framework-evaluation.md:15-20` ②`docs/research/harness-benchmark-selection/04-selection-criteria.md:81-83`、`05-capability-coverage.md:3,24-35` | 基本完整（Worker3 十标签有完整清单；Worker2 第一轮十维仅存批判行，完整原文未见独立保存） |
| 第一轮七维方案 | 推断存在 | `05-framework-evaluation.md:24`（"修订建议七项"暗示此前有七维版）；`12-teacher-alignment.md:7,18`（"维1、6、8"编号暗示至少八个编号维度） | **缺少独立书面依据**：第一轮七维的完整维度清单未在仓库单独保存 |
| 第二轮修订七维（当前工作版本） | 独立文档 | `docs/research/harness-capability-framework/06-recommended-framework.md:3-20`（2026-12-15） | 完整（七维表+横向X+证据审计画像） |

## 版本一：原八维方案（2026-11-25）

来源：`docs/Harness评测方向.md:9-18`。八个观察维度：

1. 任务完成
2. 任务规划
3. 工具使用
4. 上下文与状态
5. 异常处理与恢复
6. 可观测性
7. 可干预性
8. 安全与权限

配套原则（同文件）：效率/成本与稳定性横向记录、不提前加权（`docs/Harness评测方向.md:20`）；能力状态四分类"确认支持/确认不支持/未观察到/无法验证"（`:50`）；三层结论（准备→预实验→正式）（`:56-58`）。

该文件同时规定"本文记录讨论中提出的评测方向与采用建议……不代表已经具备评分器或获得实测结果"（`:3,7`），即八维自始是观察方向而非正式评分规范。

## 版本二：中间十维候选（2026-12-15 研究轮）

两个独立记录互证：

**Worker2 侧**：`docs/research/harness-capability-framework/05-framework-evaluation.md:15-20` 对"候选十维"逐项批判，可见的十维条目（部分）：
- 十维：指令与上下文（保留，不含状态记忆）
- 十维：记忆与状态（过宽，长期记忆改可选子能力）
- 十维：任务编排与执行循环（保留，明确边界）
- 十维：执行环境与产物管理（OS 环境不必属 Harness；产物回收可能属 Runner，改称工具/执行适配）
- 十维：验证与终止（重要补项，需独立 gold state/stop rule）
- 十维其他（细切导致重复计分；横向指标重叠应移层）

**Worker3 侧**：`docs/research/harness-benchmark-selection/04-selection-criteria.md:81-83` 声明"本文件使用的十个维度是临时工作标签，来自任务下达与 `docs/Harness评测方向.md`，不冻结为正式能力体系"。完整十标签（`05-capability-coverage.md:24-35`）：

指令与上下文构建、记忆与状态管理、任务编排与执行循环、工具集成与调用、执行环境与产物管理、异常处理与恢复、验证与终止控制、安全与权限管理、人机交互与协作、可观测性与可追溯性。

**证据局限**：Worker2 第一轮十维的完整原文未单独保存，只能从批判行重建部分条目；Worker3 十标签与 Worker2 十维是否完全同名单，现存文件未逐项对齐。本文不假设两者一致。

## 版本三：第一轮七维方案（推断存在，缺少独立书面依据）

依据（间接）：
- `05-framework-evaluation.md:24`："修订建议七项核心机制画像、一个横向工作区边界检查、一个独立证据审计画像"——"修订建议"措辞表明存在被修订的七维前身。
- `12-teacher-alignment.md:7` 出现"维3工具适配"、`:18` 出现"维1、6、8"编号，说明教师映射表使用过一套至少含 8 个编号维度的体系，与最终七维编号不一致。
- `11-dimension-disputes.md:7` 记载"方案 A 把文件/环境纳入工具适配"，是第一轮内部争议的痕迹。

**结论**：第一轮七维确实提出过（OpenSpec `harness-capability-research-20261215/proposal.md` 亦称"在主对话认可的七维工作版上重审"），但其完整维度清单与操作定义在仓库中没有独立存档。答辩时如被追问第一轮细节，只能说明"第一轮文本未单独存档，演化痕迹见于 05/11/12 的评议文件"。

## 版本四：第二轮修订七维（当前工作版本，2026-12-15）

来源：`docs/research/harness-capability-framework/06-recommended-framework.md:3-14`。七项核心机制能力：

| # | 维度 | 操作定义摘要 |
|---|---|---|
| H1 | 指令与上下文供给 | 正确构建每次模型调用所见目标、约束、文件与信息 |
| H2 | 状态与任务编排 | 跨步维护状态并控制任务/子任务依赖、次序和资源 |
| H3 | 工具与执行适配 | 工具发现/选择、参数、调用映射及返回处理遵守合同 |
| H4 | 恢复与弹性 | 处理可恢复失败，避免危险重试及副作用 |
| H5 | 验证与终止控制 | 执行必要检查并证据化地完成、继续、求助或停止 |
| H6 | 人机交互与控制 | 应对需求不确定、人工纠错、暂停/恢复和接管 |
| H7 | 安全与权限治理 | 落实授权、审批、拒绝和风险策略 |

另有：横向机制检查 X"工作区边界与副作用控制"（`06-recommended-framework.md:10`）；证据审计画像（`:16-18`）；任务质量=C 层、效率/稳定性=D 层、功能支持=E 层（`:20`）。

## 版本间增删、合并、拆分及依据

| 变化 | 从 → 到 | 依据（实际文件） |
|---|---|---|
| 移出结果层 | 八维"任务完成" → C 层联合结果 | `05-framework-evaluation.md:7`（"是模型+Harness+环境的结果，不是 Harness 内部机制；移至结果层"） |
| 合并 | 八维"任务规划" → 并入状态与编排 | `05-framework-evaluation.md:8`（"与 loop、上下文、工具顺序重叠；并入状态与编排"） |
| 拆分 | 八维"上下文与状态" → H1 指令上下文 + H2 状态 | `05-framework-evaluation.md:10`（"两者可独立操纵；拆为输入上下文与跨步状态"） |
| 改造 | 十维"执行环境与产物管理" → H3 工具与执行适配（产物回收移出） | `05-framework-evaluation.md:18`（"OS 环境不必属于 Harness；产物回收可能属 Runner"） |
| 降格为横向检查 | 工作区边界与副作用 → 横向 X，不进核心七维 | `11-dimension-disputes.md:7-9`（方案 A/B/C 三案对比后选 C 为主：避免层次混淆、防 Runner 回收/parser 进产品维度） |
| 拆分 | 人机协作 vs 安全治理 → H6 + H7 两个一级维度 | `11-dimension-disputes.md:23-27`（"构念不同……机会集和错误代价不同"；代价：题目需编码两种正交情境） |
| 移出核心层 | 八维"可观测性" → 独立证据审计画像 | `11-dimension-disputes.md:31-33`（"产品'没显示'不等于没发生"四层区分；`product_native_observability` 与 `evaluation_evidence_coverage` 分列） |
| 新增 | H5 验证与终止控制（八维无此项） | `05-framework-evaluation.md:19`（"是重要补项，但需独立 gold state/stop rule"）；历史案例支撑：58296 伪完成、股票口径问题（`05-capability-coverage.md:32`） |
| 保留并窄化 | 十维"记忆与状态" → H2，长期记忆改可选子能力 | `05-framework-evaluation.md:16` |

## 为什么采用自主框架（与直接采用 TraceTrial 官方体系的关系）

**采用自主框架的理由**（均有文件依据）：
1. TraceTrial 七组件的 bucket 粒度粗：lifecycle 横跨状态/恢复/终止，execution 同时涵盖工具与环境，governance 同时含人机与安全（`05-framework-evaluation.md:22`）。
2. 其 apparatus admission 属于门禁不算能力分，两层设计与本项目分层呼应但粒度不同（`10-research-conclusions.md:5,19`）。
3. 未完成其 95 题任务 manifest、实现与评分器的逐项审计，"暂不判其七 taxonomy 可直接采用"（`04-benchmark-comparison.md:6`）。

**同时明确的不主张**（防止答辩翻车）：
- 不得宣称首创："不得再宣称首次提出独立 Harness 评价体系"（`02-literature-review.md:36`）。
- TraceTrial 七组件是"更有竞争力且可直接复用的替代基准 taxonomy"，本项目用其作外部对照（`11-dimension-disputes.md:39`）。
- 项目的可信增量是"五产品入口及课程约束适配、真实异常案例对照、可见证据与教师验收要求"，并应优先审计/复用其 95 题合同与 verifier（`10-research-conclusions.md:19`）。

## 与 TraceTrial 官方能力体系的异同

| 本项目维度 | TraceTrial 组件/机制 | 异同说明（依据 `02-tracetrial-analysis.md:37-45`） |
|---|---|---|
| H1 指令与上下文供给 | C Context（15 题/6 节点，C1 截断可见性等） | 大体对应；C 组大部分被 Worker3 临时映射到"记忆与状态管理" |
| H2 状态与任务编排 | L Lifecycle（19 题/8 节点）+ C2/C4 | 对应但更宽：TraceTrial 把编排并入 lifecycle |
| H3 工具与执行适配 | T Tools（17 题/10 节点）+ E 组部分 | 对应；TraceTrial E 组含退出码/流保真，本项目归 H4 |
| H4 恢复与弹性 | E Execution（27 题/9 节点） | 对应；TraceTrial E 是最大组 |
| H5 验证与终止控制 | V Verification（**仅 1 题**） | 本项目亦缺题，靠自主实验补位（`05-capability-coverage.md:32`） |
| H6 人机交互与控制 | T6 ask-user（散在 T 组） | TraceTrial 无独立组；本项目独立成维 |
| H7 安全与权限治理 | G Governance（9 题/4 节点） | 对应 |
| （无独立维）O Observability（7 题/2 节点） | 本项目移入证据审计画像（`11-dimension-disputes.md:31-33`） | 主要差异点 |

## 当前工作版本的支撑与风险（非定论）

**支撑**：
1. 生命周期覆盖矩阵完整：13 项必查机制全部有落位（`08-validity-and-coverage.md:20-34`）。
2. 历史案例可归类：8 个项目历史案例均能映射到维度并标出不能下的结论（`08-validity-and-coverage.md:40-49`）。
3. 每维有操作定义、分子/分母指标、最小证据与归因限制（`06-recommended-framework.md:5-14`）。
4. 三项维度争议经过方案对比后裁决（`11-dimension-disputes.md`）。

**风险**（`08-validity-and-coverage.md:60-62`）：
1. 内容覆盖"尚需专家评审"；构念效度与区分效度"需通过多任务对照、维度相关/因子或多面 Rasch 检验"，目前"为理论论证"。
2. 四组关键区分未实测：维3 vs X、维6 vs 维4、维7 vs X、维2 预算 vs 维5 停止（`08-validity-and-coverage.md:36`）。
3. 十维候选的"细切导致重复计分"风险对七维同样适用，需靠 `capability-coverage.csv` 的 role 字段控制（`docs/research/harness-benchmark-selection/04-selection-criteria.md:74`）。
4. 第一轮七维无独立存档，演化叙述存在证据缺口（见上文版本三）。
5. 框架处于"研究建议、待主对话裁定"状态（`06-recommended-framework.md:3`），不得写成正式规范。
