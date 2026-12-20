# TraceTrial Plan B 实验工程化

状态：2026-12-15，W3-TRACETRIAL-ENGINEERING-01。主对话已批准方案 B **进入实验准备阶段**；本 Change 不申请 S7 正式准入或产品运行。

## Why

方案 B 的选题已决策，但 E6/L6/V1/G2/E7 仍缺少可复算的固定题包、哈希、正常/异常条件、评分器校准记录、生命周期状态与 Mac 操作卡；E8 历史证据需要与新专题明确串联且不重跑。现有 `tracetrial-first-batch-selection`、`tracetrial-e6-local-preparation`、`e8-local-layered-acceptance` 覆盖选题和局部准备，不覆盖跨题工程包与批次状态，因此新增本 Change，并复用其材料与结论。

## What Changes

- 在 `runs/review/tracetrial-batch-b-prep-20261215/` 建立独立工程目录，不修改历史运行、评分、共享 Runner、allowlist 或他人文件。
- 以固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 导出评测侧题包与产品输入包，冻结逐文件 SHA-256；MIT 许可声明保留。
- 为 E6/L6/V1/G2/E7 建立本地正常/异常触发对照、评分器自检记录、过程指标工具与 Mac Computer Use 操作卡；E8 只做历史证据复用。
- 按 S0–S9 与 work-item schema 建立六个只读生命周期条目；无正式批准、无 allowlist、无运行。
- 采用 Worker5 准入检查表与区分度规范作为本批工程采用版本，明确 A/B/C/D 跨产品层级与七维工作映射。

## Capabilities

### New Capabilities

- `tracetrial-batch-b-engineering`: 固定版本的 TraceTrial 工程包、哈希、校准、过程指标、生命周期与执行端预检材料规范。

### Modified Capabilities

- 无。

## Impact

- 新增独立研究/工程目录与 OpenSpec Change；不修改正式评分规则、执行 allowlist、面板、历史运行或 Worker1/Worker2 文件。
- `docs/research/harness-benchmark-selection/05-capability-coverage.md` 仅修正统计文字口径（EX 11/OB 12），不改候选记录和证据。
- 任何正式试跑仍需另建 allowlist、S7 批准和执行端预检。
