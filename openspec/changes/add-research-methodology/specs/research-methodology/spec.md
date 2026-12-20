# add-research-methodology Specification

## Purpose

把已有的能力体系研究与候选题库整理成可追溯、可解释、可核查的研究方法论档案，支撑最终研究报告与答辩；区分历史决定、研究建议与待裁决事项。

## ADDED Requirements

### Requirement: 研究决策可追溯
决策记录 MUST 覆盖核心研究问题，每条含研究问题、可选方案、支持/反对证据、选择依据、当前决定、适用范围、剩余争议、文件级引用（路径+行号或章节）、决策状态与版本；缺少书面依据时 MUST 显式标注"缺少依据"。

#### Scenario: 答辩人员追问某项研究决策
- **WHEN** 被问"为什么仅比较任务成功率无法充分评价 Harness"
- **THEN** 可在 decision-log.md 中找到该决策的原始引用、可选方案与剩余争议，并能沿引用回到来源文件。

### Requirement: 维度演化过程完整且不虚构
能力维度演化记录 MUST 依据实际存在的文件整理八维、十维候选、修订七维各版本及增删合并依据；没有独立书面记录的版本 MUST 标注证据局限，不得编造版本差异。

#### Scenario: 核查某版本差异
- **WHEN** 读者核对"工作区边界为何降为横向检查"
- **THEN** 引用指向 Worker2 研究文件的实际行号，且未发现无来源的版本叙述。

### Requirement: 选题台账逐题可复现
selection-decisions.csv MUST 由脚本从 Worker3 题库 JSON 逐行生成并保留生成脚本；正式选题未确定的条目决策状态保持 pending；台账字段覆盖候选理由、入选/排除依据、执行与评分条件、证据要求、混杂因素与关联证据。

#### Scenario: 复算台账
- **WHEN** 重新运行生成脚本
- **THEN** 输出与库内 candidates.json 的 130 条记录一一对应，且不产生未在题库中出现的选题决定。

### Requirement: 建议流程与已发生记录分开
方法论文档 MUST 区分"建议流程"（如五阶段选题流程、实验模板）与"已发生记录"（如历史运行、主对话裁定）；不得把建议写成已执行。

#### Scenario: 阅读选题方法论
- **WHEN** 读者查看五阶段流程
- **THEN** 文中明示该流程为建议，未在历史上按此流程完整执行。

### Requirement: 待裁决事项显式移交
能力框架冻结、正式选题批准、同模型对照资格、维度升格（如横向工作区检查）等事项 MUST 列为待主对话裁决项，本档案不代为决定。

#### Scenario: 主对话验收本档案
- **WHEN** 主对话查看待裁决清单
- **THEN** 每项含问题、现状、可选处理与关联证据链接。

### Requirement: 课程指定对象与自主执行方式分开
产品选择记录 MUST 区分"课程指定的研究对象"与"项目自主选择的执行方式"两层；口述确认型信息 MUST 标注证据性质（如"导师指定（用户确认，2026-12-15）"），不得虚构选型历史或写成已核验回执。

#### Scenario: 答辩被问产品选择
- **WHEN** 被问"为什么是这五款"或"为什么 CLI/GUI 接入"
- **THEN** 分别引用导师指定（口述确认标注）与执行方式论证文件，两层不混淆。

### Requirement: 同模型对照按四层配置区分表述
同模型对照设计 MUST 区分用户确认配置、客户端实际生效配置、API 请求模型标识与推理参数、服务端实际身份四层；结论表述强度 MUST 与已有证据层一致；不得因服务端身份未核验而阻塞其他实验准备。

#### Scenario: 报告同模型对照结论
- **WHEN** 撰写 Codex×DSH 对照结果
- **THEN** 报告写明结论依据到哪一层（如"同请求配置"），且控制变量清单已逐 run 填写。

### Requirement: 维度映射保留官方原始定义
七维工作版本与 TraceTrial 官方分类的映射 MUST 为多对多、机器可读（CSV）与 Markdown 双格式，保留官方原始定义；MUST 标注覆盖程度、无法映射的机制与重复测量风险；映射不用于改写任一方定义或声称分类优越。

#### Scenario: 选题重映射
- **WHEN** 把候选题临时标签替换为七维口径
- **THEN** 可沿映射矩阵找到官方组件、代表候选题与重复测量控制要求。

### Requirement: 统计口径以机器可读数据为准
候选题库统计 MUST 以 candidates.json 及其校验器为权威来源，文字统计与 JSON 冲突时以 JSON 为准；分类口径差异 MUST 形成核对文档并给出修正建议，不直接修改他人原件。

#### Scenario: 两份报告数字不一致
- **WHEN** EX/OB 计数在不同文档中相差一条
- **THEN** 核对文档解释分类轴差异并声明统一口径，数据文件保持不变。

### Requirement: 正式实验前进行区分度与有效性评价
每道实验进入运行层级前 MUST 通过区分度与有效性检查表（难度梯度、正常对照、故障条件、评分有效性、过程区分度、重复实验、证据可得性）；六种结果形态各有明确处置；禁止按正式结果选择性删题或通过调整评分规则人为制造差异。

#### Scenario: 题目五款全部通过
- **WHEN** 某题正式运行后五产品全部通过且过程一致
- **THEN** 记录为 Baseline 事实保留在库，不删除题目、不判题目无效，机制分析转向过程指标。

### Requirement: Separate task and mechanism reporting
The methodology SHALL preserve the original scorer, version, result and denominator and freeze calibrated per-experiment seven-dimension criteria before formal runs. It SHALL reuse existing coverage without double counting and report task, mechanism, efficiency and stability, and attribution with evidence levels separately without composite ranking.

#### Scenario: Missing trace
- **WHEN** an applicable criterion lacks observable evidence
- **THEN** record unknown without zero, disclose applicable and effective denominators and coverage, separate five-product common observations from product-specific results and avoid inferring internal causes from behavior

### Requirement: Independent review and scoped admission
The record SHALL distinguish independent AI review from human review, avoid new routine human gates and document adopted R7 checks.

#### Scenario: Official human review unavailable
- **WHEN** official rules require human review and only AI review exists
- **THEN** disclose AI identity and isolation, keep official scoring incomplete and label any local evaluation exploratory

#### Scenario: S4 passed
- **WHEN** a priority case passes S4
- **THEN** allow only a scoped Codex exploratory pilot under this decision and require separate formal admission before expansion

### Requirement: Cross-harness execution identity
The methodology SHALL distinguish shared case_id, target harness_id and per-attempt run_id. Duplicate checks SHALL include case version, harness, applicable sub-instance, experimental condition, group and planned repetition. Neither case ID nor input hash alone SHALL suppress another harness.

#### Scenario: Shared frozen input
- **WHEN** Codex has completed a case and DSH is proposed for the same frozen input
- **THEN** check DSH history and admission independently without treating Codex as a duplicate

#### Scenario: Planned contrasts
- **WHEN** a harness changes condition, normal or fault group, or planned repetition
- **THEN** record distinct planned units without overwriting prior attempts

#### Scenario: Completed unit
- **WHEN** the same planned unit has completed
- **THEN** require duplicate review, documented rationale, authorization, predecessor and a new run ID for a rerun

#### Scenario: Unresolved dispatch
- **WHEN** a matching attempt is pending, running or of unknown status
- **THEN** prohibit automatic redispatch until reconciled even if an earlier attempt has a rerun authorization
