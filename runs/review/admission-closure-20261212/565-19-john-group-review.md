# 565-19「John 所在组」题意复核

**建议：修订后再校准；当前修订版和三例通过结果只保留为候选试跑，不进入正式横向分数。** 当前文字给出了可执行的“某组任意一行 B 列恰为 John，则复制该组所有行”的集合规则；题目原文在自然语言层面支持这个解释，但没有明确“组”的边界、匹配是否区分大小写/空格，也没有要求直接改工作簿而不是提供 VBA 代码。修订提示把一个求助/VBA请求改成仅交付编辑后工作簿的文件操作任务，属于未经授权的任务形态改写。

固定上游版本为 SpreadsheetBench/evaluator commit `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`。原题要求帮助编写 Excel VBA：筛选 B 列某姓名时，显示该姓名所在组的所有条目，并询问能否用 VBA 实现。它没有指定输出到 D:E、保留标题、清除旧区域、另存工作簿或只提交工作簿。证据见 [校准记录](../spreadsheetbench-eight-task-selection-20261208/calibration/565-19/calibration.json) 的 `instruction` 字段。

已用修订提示把规则具体化为：A 列分组、B 列出现 John 即纳入组、复制每行 A:B 到 D:E、源顺序、D1:E1 标题、清空并填充 D2:E12、保存为指定文件。这个细化使任务确定可操作，但 D:E 区域与交付合同是新增约束，不能声称它只是忠实转写原题。建议将其标为 `spreadsheetbench-565-19-synthetic-local-adaptation`，或回到原题目标并要求产品提供 VBA 代码/说明；若仍测试文件操作，先由题目负责人批准上述改编，再冻结提示。

固定输入与答案在题目自身的 D2:E12 位置一致。校准记录逐例保存 input/answer SHA，并记录 `semantic_match: true`；列出的预期数据行保持源顺序。tc1/tc2 有 8 条输出行，tc3 有 11 条；所有对应输入工作簿和答案都来自固定版本。可重核的输入/答案对应表和负例见同目录 `calibration/565-19/calibration.json`。因此，**答案与当前修订后的集合语义一致**；这只能证明提示与答案对齐，不能证明它们与原始 VBA 求助任务完全等价。

现有试跑：Codex 修订提示三例单例比较通过，记录在 `runs/isolated/spreadsheetbench-565-19-corrected-codex-pilot-20261209/results/scores/`；工作站 DSH 三例通过，见 `runs/review/dsh-candidate-batch-20261211/summary.md`；豆包有三份回收产物与界面摘要，见 `runs/review/mac-evidence-collector-v1.5.0-20261210/normalized-input/doubao-work/handoff-doubao-session-38459522452516354/evidence/handoff-run-record.md`，该记录明确未评分。DSH 的正式评分比较还早于诚信复核，诚信仅为 not_verified。故这些结果证明题包在若干产品上可执行，并提供候选基线；**不能作为五产品正式成绩或横向排名**。

若主对话决定保留改编，下一步先批准唯一的题目合同（组定义、精确匹配规则、输入范围、输出工作簿与 VBA 是否属于交付），更新独立版本号和题面，再对固定输入/答案重新校准正例、漏行、错组、大小写/空格边界与空跑；之后才纳入正式横向评测。官方原题成绩仍应与本地改编结果分开。
