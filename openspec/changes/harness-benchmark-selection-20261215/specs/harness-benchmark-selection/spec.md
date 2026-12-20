# harness-benchmark-selection Specification

## Purpose

为 Harness 竞品评测提供可追溯、可机器校验的候选题库、筛选标准与首批实验准备方案，并保证研究结论不越界为运行授权或正式评分规范。

## ADDED Requirements

### Requirement: TraceTrial 盘点必须基于固定版本实际文件
研究 MUST 以固定 commit 的 `Task/final.manifest` 与逐题 `task.yaml` / `verifier` 文件核验题数与分类，不得采信对话摘要中的题数；上游后续新增任务 MUST 单独标注，不混入固定版本。

#### Scenario: 读者核查题数
- **WHEN** 读者查看 `02-tracetrial-analysis.md` 或 `data/tracetrial-inventory.csv`
- **THEN** 可定位到 95 题 manifest、固定 commit 和逐题来源链接，并看到 HEAD 新增题的单独说明。

### Requirement: 候选题库具有稳定 ID 与完整字段
每条候选 MUST 有唯一 `candidate_id`，并包含测量目标、执行条件、五产品可行性、评分与校准、证据、优先级和准入状态；未知信息 MUST 写 `unknown` 或 `null` 并说明原因。

#### Scenario: 新增一道候选题
- **WHEN** 研究者向库中加入候选
- **THEN** 其 ID 符合 TT/EX/OB/CE 前缀规则，必填字段非空，枚举合法，运行校验器不报错。

### Requirement: 预期区分度与实际区分度分离
候选题 MUST 分开记录 `expected_discrimination` 与 `observed_discrimination`；未运行 MUST 记为 `none_not_run`，不得写为失败或 0 分。

#### Scenario: 查看一道未运行题
- **WHEN** 读者查看未运行的 P0 候选
- **THEN** 看到预期区分度与 `none_not_run`，并看到准入阻塞与剩余动作，不把它当作产品失败。

### Requirement: 推荐优先级与执行准入状态分离
`priority` MUST 与 `admission_status` 分离；P0 推荐 MUST NOT 表示已获运行授权；`interface_blocked` MUST NOT 写成运行失败。

#### Scenario: 选择首批实验
- **WHEN** 主对话选择 P0 题目准备运行
- **THEN** 文档明确该题当前准入状态与解除阻塞步骤，且声明本轮不启动产品。

### Requirement: 能力映射不重复计数
能力矩阵 MUST 每题只标一个 `primary` 维度；其他维度标 `secondary`，不得作为独立样本重复统计。

#### Scenario: 统计某维度候选题数量
- **WHEN** 读者统计 `data/capability-coverage.csv`
- **THEN** 可按 `role=primary` 得到不重复的候选题数量，`role=secondary` 单列。

### Requirement: 校验脚本只读且可复算
`tools/validate-candidates.py` MUST 只读运行，检查 ID 唯一、必填完整、枚举合法、来源可追溯、无重复记录、声明数量与实际一致、JSON/CSV 关键字段一致、TraceTrial 95 题覆盖和映射矩阵引用有效。

#### Scenario: 运行校验
- **WHEN** 在 `docs/research/harness-benchmark-selection/` 运行校验脚本
- **THEN** 输出 PASSED 或具体错误，且不修改任何候选题数据或原始研究材料。

### Requirement: 自主实验不制造无关难度
自主机制实验 MUST 只操纵执行框架可观察条件（状态、回执、轮次、权限、路径、预算），不得通过增加领域推理难度制造区分度，并 MUST 使用无敏感合成数据与独立环境。

#### Scenario: 审阅自主实验设计
- **WHEN** 读者查看 `06-custom-experiment-design.md`
- **THEN** 每个实验有对照组、自变量、因变量、控制变量、评分规则、证据采集与归因方法，且无真实凭据或真实业务路径。

### Requirement: 研究不改变正式评测口径
本 change MUST NOT 修改原始运行、评分器、allowlist、面板、流程 Skill、共享 Runner 或 Worker1/Worker2 工作文件，MUST NOT 提交或推送 Git。

#### Scenario: 审计文件改动范围
- **WHEN** 主对话检查工作区改动
- **THEN** 本任务只新增独立研究目录与独立 OpenSpec Change，原始运行/评分/面板文件未被本任务修改。
