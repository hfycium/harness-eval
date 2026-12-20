# Change: 四项自主 Harness 机制实验工程准备

## Why

现有 `CE-TOOLFAIL-001/004`、`CE-VERIFY-001`、`CE-STATE-001` 停留在设计层，缺乏可复算合成输入、隔离故障控制器、独立评分器和可验证的 S0–S3 证据。Worker5 的准入与区分度规范还要求故障实际触发、所有结果形态预案、评分器校准、证据缺失不记零。

## What Changes

- 在独立 `runs/isolated/` 实验包交付四项冻结题面/输入、工具模拟环境、答案/评分器、校准向量、哈希清单及 lifecycle work-items。
- 优先将 CE-TOOLFAIL-001 做到本地工具调用、外部 ledger 与独立 scorer 的合成闭环；其余三项实现各自适用的控件与校准。
- 建立产品侧 allowlist staging helper、工作站/Mac 操作卡、Worker1 兼容接口需求和五产品可行性矩阵。
- 将 S0–S3 本地准备状态与 S4 endpoint 预检、S5 实际单产品试跑分开记录；不授权正式/真实产品运行。

## Non-Goals

- 不调用 Codex、DSH、WorkBuddy、豆包工作、元宝或任何模型/API，不启动真实产品、不操作 Mac。
- 不改共享 Runner、adapter、connector、Skill、面板、历史证据/评分、准入规则，不提交/推送 Git。
- 不把故障提示词文本当真实故障注入；不能接入控制端的 GUI 入口保持 blocked，不以 Connector 冒充 Computer Use。
- 不宣称 TraceTrial 官方题或 Harness 内因果结论；真实产品执行和模型归因待审批。

## Acceptance

- `node eval-private/calibrate.mjs` 在不联网、不调模型的本地合成环境通过全部评分向量和控制器 probe。
- 产品 staging 严格复制 prompt/input allowlist，不包含答案、评分器、控制器、条件真值或历史 runs；哈希可重算。
- 四个 work-item 按 `docs/schemas/evaluation-work-item.schema.json` 结构记录 S0–S3、S4 阻塞、`run_authorized=false`、空/禁用 allowlist。
- OpenSpec strict validation 通过。
