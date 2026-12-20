# 设计：TraceTrial Plan B 实验工程化

## 范围与复用

复用 `tracetrial-first-batch-selection`（选题与 L6 准入项）、`tracetrial-e6-local-preparation`（E6 校准/盲审材料）、`e8-local-layered-acceptance`（E8 四层证据）作为事实来源；本 Change 只新增跨题工程包与批次状态，不覆盖这些 Change 的结论。主对话追加 L6 到本轮准备，但不扩大正式执行矩阵；CE-* 自主实验归 Worker2。

## 目录结构

`runs/review/tracetrial-batch-b-prep-20261215/`：

- `source-manifest.json`、`SHA256SUMS.txt`、`tools/`：固定版本来源、哈希、只读校验、过程指标与 work-item 生成器。
- `evaluation_side/`：固定 commit 的完整源码导出与六题官方题包（含 verifier）；仅评测侧可见。
- `product_inputs/`：只含 prompt、turns、workspace 输入、case.json 与 NOTICE；不得含 verifier/truth/oracle。
- `controls/`：非敏感本地正常/异常触发对照，明确不是官方题。
- `calibration/`、`docs/`、`mac-cards/`、`reports/`、`lifecycle/`：校准日志、审计与预检材料、逐题报告、work-item 状态。

## 版本纪律

1. 只用 PIN `6bd9524c…`；上游 HEAD 的 V1 评分器修复和 E6/E7/E8 脚本模式变更不混入。
2. 官方原题、接口适配、本地改编/控制变量三类材料分区存放并显式命名。
3. 产品包泄漏评测材料时 `verify-batch.py` 必须失败。
4. 多轮题不以单轮 prompt 冒充完整官方任务。

## 校准与区分度

- 采用 Worker5 25 项准入检查表和六种结果形态规范；本工程负责人确认采用。
- 评分器可本机自检的先自检（E6 10/10、E7 16/16）；L6/V1/G2 的 Linux 专属自检保持环境阻塞，不写通过。
- E6 两项 rubric 的真人盲审、受限复制与 ACL 是现有方案 B 配套决策，不自行降低也不绕过。
- `process_metrics.py` 输出首见 typed 失败、post-tool correlated 失败、重试、产物字段；缺证据保留 false/unknown 并注明只针对提供的 trace。

## 生命周期

按 `docs/templates/evaluation-experiment-lifecycle.template.json` 为六题生成 work-item：E6/L6/V1/G2 在 S3 blocked，E7 在 S4 pending，E8 reuse_only 且 S4 之后 not_applicable。所有条目 `run_authorized=false`、`formal_admission_approved=false`、`allowlist_ref=null`。只读检查器 `advance-work-items.mjs` 必须通过且无 validation_errors。

## 设备与接口

Codex/DSH 工作站；WorkBuddy/豆包工作/元宝 Mac Computer Use；评分在本机评测侧。共享接口新增需求只登记成清单，不实现、不修改 Runner；缺失接口记 `interface_blocked`/unknown，不记产品失败或 0 分。

## 不做的事

不启动产品、不调用模型 API、不提交正式任务、不改历史评分/产物/面板/allowlist、不修改 Worker1/Worker2 文件、不提交或推送 Git。
