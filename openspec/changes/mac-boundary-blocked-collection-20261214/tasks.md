# Tasks

- [x] 通过项目专用 SSH 配置连接 Mac，确认远端身份与目标目录，回读 `results/` 全部文件。
- [x] 在 Mac 端重跑 `shasum -a 256 -c SHA256SUMS.txt`，565-19 包 7/7 `OK`，并 `find` 确认无任何输出工作簿。
- [x] 回收 5 个预检证据文件到 `runs/review/mac-workbuddy-565-19-blocked-20261214/results/`，本机重算 SHA-256 与远端清单 5/5 一致。
- [x] 按 `docs/schemas/evaluation-work-item.schema.json` 写入 tc1–tc3 三个工作项，`advance-work-items.mjs` 校验 0 错误。
- [x] 复验会议表格/会议反馈合成题包远端完整性 12/12 `OK`，确认 `mac-followup-20261214/` 仍只有操作卡、无 `results/`。
- [x] 对 Mac 残留 `respondent_counts.xlsx` 做哈希去重，确认属 2026-12-13 已评分材料，不重复评分。
- [x] 写 README 说明阻塞根因、准入状态、未做事项与下一动作；明确不重跑、不记失败/0 分。
- [x] 在 README 与 design 中记录 `advance-work-items.mjs` 建议与流程规则的差异，避免被误读为授权新运行。
- [x] 通过 OpenSpec 严格校验本变更；提交主对话验收，不自行关闭工作项。

- [x] 2026-12-16 current-state refresh: rechecked Mac 565-19 and cross-harness package hashes, six TAC result directories and 565 output tree; staged an input-only v2 Mac backlog batch preserving catalog-relative inputs, verified the local manifest and all remote hashes, and recorded conditional versus prohibited execution scope in the handoff. No product task was run.
- [x] 2026-12-16 Mac Computer Use-unavailable return: retrieve and verify the 12-file result list against the supplied checksum, record submitted=0 and the unavailable UI-control as the direct attempt blocker, preserve product-boundary unknown separately, and prepare an isolated continuation-attempt directory without creating a product run or score.
- [x] Receive Mac attempt02 and verify all 16 listed SHA-256 files locally; update work-items/coordination with UI observations, unknown product-read status, unrun canaries, Doubao new-session block, and missing Yuanbao stock session without creating a product run or score.
