# 01 研究目标与问题边界

状态：方法论整理稿（Worker5，任务 W5-RESEARCH-METHODOLOGY-01），2026-12-15。本文件只整理已有研究的可追溯依据，不冻结框架、不确定正式选题。所有引用格式为 `文件路径:行号`，行号以 2026-12-15 读取时的文件内容为准。

## 研究对象

本项目的评价对象是"特定版本的模型—产品 Harness—接入/工具—环境联合系统"，并试图通过受控对照估计 Harness 的边际作用。

- 依据：`docs/research/harness-capability-framework/README.md:7`（摘要第一段，明确"建议把评价对象表述为特定版本的模型—产品 Harness—接入/工具—环境联合系统"）。
- 工作定义：`docs/research/harness-capability-framework/01-harness-definition.md:5`（"包围一个或多个模型调用、向其提供受控上下文与可执行动作，并承担动作分派、环境反馈、状态维护、恢复/升级及完成判定的软件与策略层"）。
- 边界判据：`docs/research/harness-capability-framework/01-harness-definition.md:7`（操作性边界：能改变模型可见输入、可用动作、执行/反馈、跨步状态或继续/停止决策的组件属于 Harness 分析边界）。

## 六个核心研究问题

完整决策记录见 [decision-log.md](decision-log.md)；此处仅列问题与当前决定摘要。

| # | 研究问题 | 当前决定摘要 | 决策状态 |
|---|---|---|---|
| Q1 | 为什么研究 Harness？ | 普通基准只回答"完成了吗"；本项目进一步回答"为什么成功/失败、哪种机制导致差异"（`docs/research/harness-capability-framework/10-research-conclusions.md:3`） | confirmed（研究范围经主对话交接确认，见 `docs/2026-12-15-主对话交接.md:9-12`） |
| Q2 | 为什么选择当前五款产品？ | 五款为 WorkBuddy、豆包（工作台/网页）、元宝、Codex CLI、DSH CLI（`docs/总览.md:7`）；设备路由固定（`docs/评测流程与协作规范.md:156`） | pending_ruling（"为什么是这五款而非其他"缺少专门书面论证，见 decision-log D2） |
| Q3 | Harness 与模型、Agent、工具、环境的边界？ | 按操作性功能边界逐案声明范围，不声称公认标准（`01-harness-definition.md:7,49`） | confirmed（研究建议稿，待主对话验收） |
| Q4 | 为什么仅比较任务成功率无法充分评价 Harness？ | 现有 benchmark 多为端到端成功率，过程评分和机制归因不普遍（`README.md:15`）；两道核心题无区分度、缺隔离/重复（`docs/五款Harness对比总览.md:17`） | confirmed |
| Q5 | 为什么需要机制实验和实际应用实验相结合？ | 公开任务建立基础结果，再针对故障恢复、状态保持等缺口设计专项题（`docs/Harness评测方向.md:67`）；P0 自主实验补现成题空白（`docs/research/harness-benchmark-selection/08-selection-recommendations.md:112-118`） | recommendation |
| Q6 | 为什么需要独立复核、对照实验和评分器校准？ | D11 采用机器核对、自动校准、独立 AI 与证据交叉验证；E8 `23→1` 证明评测链本身是混淆变量（`docs/research/harness-benchmark-selection/README.md:10`） | confirmed（项目规则） |

## 研究范围与限制

- 闭源产品服务端执行与私有提示不可观察，内部机制证据标 `unknown`（`docs/research/harness-capability-framework/README.md:30`）。
- 同模型对照条件未成立：服务端实际模型身份 `unknown`，只能称"同请求配置对照"（`docs/research/harness-benchmark-selection/08-selection-recommendations.md:34`）。
- 教师评语是用户转述而非正式 rubric（`docs/research/harness-capability-framework/12-teacher-alignment.md:3`）。

## 本档案与其他材料的关系

- Worker2 研究原件：`docs/research/harness-capability-framework/`（只读引用）。
- Worker3 题库与选题研究：`docs/research/harness-benchmark-selection/`（只读引用）。
- 执行规范：`docs/评测流程与协作规范.md`、`docs/归因与独立复核规范.md`（项目规则，优先于本档案的方法建议）。
- 本档案输出：`docs/research/research-methodology/`。
