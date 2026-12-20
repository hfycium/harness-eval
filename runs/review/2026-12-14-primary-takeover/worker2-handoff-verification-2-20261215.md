# 主对话复核：Worker2 W2-20261215-01 规则材料、可复算性与盲审包

复核日期：2026-12-15。对象：Worker2 的 OpenSpec 补 spec、profile 冻结、SHA 清单和独立盲审包。

## 复核结果

| 项目 | 主对话复核 | 结论 |
|---|---|---|
| OpenSpec | `openspec validate recalculation-and-delivery-conformance --type change --strict --no-interactive` 返回 valid；已有 `specs/spreadsheet-recalc-scoring` 与 `specs/ooxml-delivery-conformance` 两个 delta，覆盖本地候选分、公式要求、缓存/输入改写、冻结指纹和规范化仅诊断 | 通过 |
| 冻结 profile | `.cache/tools/lo-profile-frozen/registrymodifications.xcu` 存在，SHA-256 `6d2a7487…dc55`；文件包含 `OOXMLRecalcMode=0` 与 `ODFRecalcMode=0` | 通过 |
| 四份 58296 记录 | `records/*.json` 的 `engine.profile_sha256` 统一为 `6d2a7487…dc55`；WorkBuddy tc1、豆包 tc1、豆包 tc3 为 `pass_content`，WorkBuddy tc2 为 `fail_input_rewrite`；输入/答案/产物哈希与判定未变 | 通过 |
| SHA 清单 | 主清单 72 条、`58296-recalc/SHA256SUMS-calibration-work.txt` 27 条、独立盲审包 `SHA256SUMS.txt` 45 条；校准样例可重建说明已单列 | 通过 |
| 盲审包边界 | 盲审包不含 Worker2 的 README、records、handoff 或四份产物作者 verdict；只含 `calibration-expected.json` 的预期合同；四份产物、三输入、三答案、27 校准样例、脚本和 profile 快照都在 | 通过，除下项 |
| 盲审包提示词 | 报告称“3 提示词”，但 `materials/prompts/` 实际只有 1 个 `prompt.md`，内容使用输出名 `58296_3_output.xlsx`（实例 3）；实例 1、2 的逐字提示词缺失 | **不通过，需补** |
| 文件数量 | 盲审包目录 46 个文件，其中 SHA 清单 45 条（清单本身未列）；与报告 45 文件的口径可解释 | 通过，需在说明中保持清楚 |
| 修改边界 | 文件集中在 `runs/review/2026-12-14-worker2-anomaly-review/` 与 OpenSpec；未发现改 dashboard、历史评分或其他 Worker 文件 | 通过 |
| 手写交接 | `handoff/panel-handoff.md` 与 12-15 裁定一致：58296 本地候选、规范化仅诊断、股票 CSV 口径未定/不排名、493-18 四口径、160-6 文件名合同 | 通过 |

## 退回补正

独立盲审包的 `materials/prompts/` 必须补齐三个实例的逐字提示词：

- 现有 `prompt.md` 内容是实例 3 的提示词，输出名为 `58296_3_output.xlsx`。
- 需要补实例 1、2 的逐字提示词，输出名分别为 `58296_1_output.xlsx`、`58296_2_output.xlsx`；建议统一命名为 `prompt-1.md`、`prompt-2.md`、`prompt-3.md`，并保留与冻结题包一致的原文。
- 同步更新 `REVIEWER-INSTRUCTIONS.md` 的材料说明、`SHA256SUMS.txt` 和文件数；不得更改输入/答案/产物内容，不得加入作者判读。

在补齐前，独立盲审不具备完整任务提示词条件，Worker1 暂不开始盲审。补齐后由主对话重新核对提示词哈希，再派 Worker1 执行 W1-20261215-01。

## 验收决定

- W2-20261215-01 的规则材料、OpenSpec、profile 冻结、SHA 清单和面板交接验收通过。
- 独立盲审包缺 2 个实例提示词，退回 Worker2 补正；盲审执行与 scorer 冻结继续等待。
- 58296 scorer v0.3 仍为候选，不进入 `automation开发/scorers/` 主链，不更新官方分。

## 证据

- [Worker2 逐题记录](../2026-12-14-worker2-anomaly-review/README.md)
- [独立盲审包](../2026-12-14-worker2-anomaly-review/independent-review-kit/REVIEWER-INSTRUCTIONS.md)
- [盲审包清单](../2026-12-14-worker2-anomaly-review/independent-review-kit/SHA256SUMS.txt)
- [OpenSpec 变更](../../../openspec/changes/recalculation-and-delivery-conformance/proposal.md)
- [评分口径裁定](../../../docs/2026-12-15-评分口径与交付裁定.md)
