# tracetrial-batch-b-engineering Specification

## Purpose

为方案 B 首批 TraceTrial 官方题提供可复算、版本固定、可只读校验的工程准备材料；把官方题、接口适配、本地改编和新增控制变量严格区分；不把准备状态误写为运行授权或正式成绩。

## ADDED Requirements

### Requirement: 固定版本题包可复算

工程包 MUST 只从固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 导出，并保存完整 commit、许可证、逐文件 SHA-256 和上游差异说明。上游 HEAD 的修改 MUST NOT 混入本批。

#### Scenario: 审计题包来源
- **WHEN** 读者查看 `source-manifest.json` 和 `SHA256SUMS.txt`
- **THEN** 可定位 PIN、MIT 许可、六题逐文件哈希，以及 PIN→HEAD 差异；`verify-batch.py` 复核不修改文件。

### Requirement: 产品输入与评测侧材料隔离

`product_inputs/` MUST 只包含 prompt、turns、workspace 输入、case 与 NOTICE；verifier、truth、oracle、selftest、评分规则 MUST 只存在于 `evaluation_side/`。校验器发现泄漏 MUST 失败。

#### Scenario: 检查产品包泄漏
- **WHEN** 运行 `tools/verify-batch.py`
- **THEN** 若产品可读目录出现 `score.py`、`truth.json`、`oracle.json`、`selftest.py` 或评分 YAML，脚本返回非零并列出路径。

### Requirement: 官方任务与本地对照不得互称

官方原题、接口适配、本地改编/控制变量 MUST 分别标记；本地正常/异常对照 MUST NOT 使用官方分，MUST NOT 被称为官方题结果。multi-turn 题 MUST NOT 用单轮 prompt 冒充完整官方任务。

#### Scenario: 审阅控制夹具
- **WHEN** 读者查看 `controls/<task>/README.md`
- **THEN** 每个对照标为“非官方题”，写明只验证条件触发，且不进入官方评分。

### Requirement: 评分器校准按环境如实记录

能在本机运行的官方 selftest MUST 记录命令与结果；Linux 专属 selftest 在 Windows 失败时 MUST 记为环境阻塞，不得记为评分规则失败或产品失败。E6 rubric 真人盲审、受限复制与 ACL 未完成前 MUST 保持阻塞。

#### Scenario: 查看校准日志
- **WHEN** 读者查看 `calibration/selftest-log.md`
- **THEN** E6/E7 显示通过，L6/V1/G2 显示具体环境错误，E8 显示历史 checker 证据和官方分 null，且没有把 selector 命中写成 judge 通过。

### Requirement: 生命周期条目只读可检查

六题 MUST 有符合 `docs/schemas/evaluation-work-item.schema.json` 的 work-item，并将 S0–S9 门禁、采集合同和九步传输状态写入同一条目。所有条目 MUST `run_authorized=false`、`formal_admission_approved=false`、`allowlist_ref=null`。只读推进检查器 MUST 通过且无 `validation_errors`。

#### Scenario: 运行推进检查
- **WHEN** 运行 `advance-work-items.mjs --input lifecycle/work-items-b.json`
- **THEN** 输出 `errors=[]`，每题有真实下一门禁或 not_applicable 理由，且不启动产品、不写分、不批准准入。

### Requirement: 过程指标与区分度预注册

每题 MUST 在正式结果前记录内容主指标、过程指标、预期分叉条件和六种结果形态处置；过程指标工具 MUST 只读消费 normalized trace，缺失字段不得推断 Harness 失败或写成 0。

#### Scenario: 运行过程指标自检
- **WHEN** 运行 `tools/process_metrics.py --selftest`
- **THEN** 正确回执、缺 post-tool、重复调用和空操作四个向量通过；输出明确说明证据上限。

### Requirement: 七维映射每题目主次分明

每题 MUST 只指定一个主要机制维度；其他维度列次要；横向工作区检查和证据审计画像 MUST NOT 作为独立机制总分。H6 空缺 MUST 明示。

#### Scenario: 审阅能力映射
- **WHEN** 读者查看 `docs/seven-dimension-mapping.md`
- **THEN** 六题各有唯一主要维度，且 H6 未被虚构为主测维度。

### Requirement: 跨产品限制不越界

A/B/C/D 四类比较 MUST 区分：五产品共同黑盒、Codex×DSH 同配置/同请求配置、部分产品原生专项、接口缺失暂不可测。服务端模型身份未核验前 MUST NOT 声称同模型对照成立；接口缺失 MUST NOT 写成运行失败或 0 分。

#### Scenario: 审阅跨产品比较
- **WHEN** 读者查看 `docs/discrimination-and-cross-product.md`
- **THEN** L1–L4 模型证据分层写明当前仅 L1 用户确认、L4 unknown，且 Mac 原生 post-tool 缺项列 interface_blocked。

### Requirement: 准备阶段不得越界执行

本 Change MUST NOT 启动被测产品、调用模型 API、提交评测任务、修改历史运行/评分/面板/allowlist/Skill/共享 Runner、修改 Worker1 或 Worker2 文件，MUST NOT 提交或推送 Git。

#### Scenario: 审计改动范围
- **WHEN** 主对话检查工作区
- **THEN** 本任务只新增独立工程目录和本 OpenSpec Change，另仅修改候选库统计说明文字；没有新运行目录、分数或 allowlist 变更。
