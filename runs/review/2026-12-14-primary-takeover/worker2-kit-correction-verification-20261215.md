# 主对话复核：Worker2 盲审包提示词补正

复核日期：2026-12-15。对象：Worker2 任务 W2-20261215-02，补独立盲审包实例 1、2、3 的逐字提示词。

## 复核结果

| 项目 | 主对话复核 | 结论 |
|---|---|---|
| 三个提示词 | `independent-review-kit/materials/prompts/` 现有 `prompt-1.md`、`prompt-2.md`、`prompt-3.md`；分别使用 `58296_1_output.xlsx`、`58296_2_output.xlsx`、`58296_3_output.xlsx` | 通过 |
| 与冻结题包一致 | 三个提示词与 `runs/review/mac-all-pending-candidates-20261210/tasks/spreadsheetbench/58296/tcN/prompt.md` 的 SHA-256 逐一匹配 | 通过 |
| 说明与清单 | `REVIEWER-INSTRUCTIONS.md` 已列出三个提示词及对应输出名；`SHA256SUMS.txt` 新增三个提示词条目，共 48 条 | 通过 |
| 哈希完整性 | 按盲审包 `SHA256SUMS.txt` 逐条重算，48 条全部匹配，0 缺失、0 不符；目录共 49 个文件（含清单本身） | 通过 |
| 工作簿一致性 | 盲审包的 3 个输入、3 个答案、4 个产物共 10 个工作簿与冻结原件/原始产物哈希逐一匹配 | 通过 |
| 作者结论隔离 | 盲审包仍不含 Worker2 的 README、records、handoff 或四份产物作者 verdict；只有 `calibration-expected.json` 的预期合同 | 通过 |
| 当前状态 | `review-form-blank.md` 仍为空白，未发现评审者填写件；Worker1 盲审尚未开始 | 未开始 |

## 验收

- W2-20261215-02 补正验收通过；W2-20261215-01 的独立盲审包现在材料齐备。
- 下一步由主对话把 `W1-20261215-01` 发给 Worker1：只读盲审包，先提交独立判断，再与 Worker2 结论比对。提示词见 [2026-12-15 下一轮派工提示词](../../../docs/2026-12-15-下一轮派工提示词.md)。
- 盲审提交前不显示 Worker2 的四份产物 verdict；scorer v0.3 仍为候选，不冻结、不迁移。
- 主对话另用同一 scorer 对四份产物做了机器复跑，结果与 Worker2 记录一致；这是已看过结论后的复跑，不是独立盲审。详见 [主对话机器复跑](recalc-main-recheck-20261215.md)。
- 本轮无产品运行、无历史评分修改。

## 证据

- [盲审包说明](../../2026-12-14-worker2-anomaly-review/independent-review-kit/REVIEWER-INSTRUCTIONS.md)
- [盲审包清单](../../2026-12-14-worker2-anomaly-review/independent-review-kit/SHA256SUMS.txt)
- [空白复核表](../../2026-12-14-worker2-anomaly-review/independent-review-kit/review-form-blank.md)
- [Worker2 第二次复核](worker2-handoff-verification-2-20261215.md)
