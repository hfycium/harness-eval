# SpreadsheetBench 115-31 版本差异与准入结论

日期：2026-12-12

## 版本差异

| 版本 | 输入/提示版本 | 题面要求 | 参考答案/比较区 | 结果解释 |
|---|---|---|---|---|
| 旧 Codex 选题试跑 | 2026-12-08 candidate-audit；tc1–tc3 输入分别为 `07bc48…af1`、`68fe6d…87a`、`1d09d8…efd1`。逐例提示哈希列于 `scope-decisions.json`。 | 旧任务语义要求从括号内提取州代码写入 S 列 | 旧答案与其旧 case 口径；旧 Codex 三例通过 | 只作为旧版本历史试跑事实保留，不迁移到当前题包。
| 当前统一包 | `2.0-unified-cross-harness`；source revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`；tc1 input SHA `07bc48…7af1`，prompt SHA `da2f65…770f7`。tc2/tc3 逐例完整 SHA 见 `scope-decisions.json`。 | 明确复制 `CS!B1:B8` 到 `S!B1:B8` | `'CS'!B1:B8,'S'!B1:B8`；固定答案 `S!B1=code`，但 `CS!B1=Names` | 统一题面要求的结果为 Names；固定答案要求 code。豆包产物遵循当前提示，官方比较仅在 S!B1 不同，不能把冲突套回旧 Codex 通过记录。

## 结论

当前版本**排除准入**。题面与固定参考答案的实质冲突不能由仓库权威证据消解。本轮不自行改题面/答案，不把旧 Codex 3/3 作为当前题包成绩；历史 prompt、input、run、output 与 raw scores 均保留。

恢复条件：由基准维护方确认唯一语义；冻结三实例同版本 prompt/input/answer/scorer 哈希并核验评分区；用正确/错误/空跑独立校准后出具新准入记录。旧分不得套用于新版本，新版本分也不追溯覆盖旧分。

证据：`runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/README.md`、`runs/review/spreadsheetbench-115-31-283-7-batch-review-20261209/README.md`、`runs/review/doubao-spreadsheetbench-rerun-20261210/run-and-scoring-record.md`、`runs/review/spreadsheetbench-admission-dispositions-20261212/115-31.md`。
