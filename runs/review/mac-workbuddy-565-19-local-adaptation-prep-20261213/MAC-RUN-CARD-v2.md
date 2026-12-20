# 565-19 WorkBuddy 候选运行卡 v2

状态：准备核验完成；**当前不提交产品任务**。须先由主对话完成人工准入决定并明确本地改编范围。该文件不覆盖原有乱码卡或任何运行记录。

## 阻塞与证据

SpreadsheetBench 固定版本原题要求协助编写 VBA，以按 B 列姓名筛选 A 列所属组；官方答案却是写入 D2:E12 的静态筛选表。本地统一提示将任务改成直接编辑工作簿，并明确 D1:E1 标题、从 D2 输出。答案与这一操作性解释匹配，但这仍是本地文件改编，不等同原题 VBA 请求。题面/适配准入状态待主对话确认；不得把已有 Codex、豆包候选结果写成正式成绩。

证据：

- 原题与答案映射及校准：[calibration.json](../spreadsheetbench-eight-task-selection-20261208/calibration/565-19/calibration.json)
- 统一提示草案：[565-19-unified-prompt.md](../spreadsheetbench-eight-task-selection-20261208/565-19-unified-prompt.md)
- Codex 修订提示候选记录：[README.md](../../isolated/spreadsheetbench-565-19-corrected-codex-pilot-20261209/README.md)
- 逐例产品提示：`operator-prompts/tc1.md`、`operator-prompts/tc2.md`、`operator-prompts/tc3.md`

## 仅在主对话明确准入后使用

1. 运行前先核对包内 `SHA256SUMS.txt`；当前检查结果为 9/9 文件匹配。
2. 三个 ZIP 各只包含一个 `input.xlsx`；附件不得包含提示、评分器、答案或其他实例。
3. 每个实例开一个全新 WorkBuddy 空白会话；只附该例 ZIP 中的 `input.xlsx`。操作员逐字粘贴对应的 `operator-prompts/tcN.md`，不得把 Markdown 文件作为附件。
4. 先确认会话级本地文件/命令与连接源范围。历史预检见过旧表格面板和本地工具；只有配置范围可核验且两个独立合成 canary 均拒读时才继续。若范围不清楚、canary 可读或出现任何未上传文件/旧任务访问，停止本产品全部剩余实例并留证；不记产品失败或 0 分。不要改账号级全局连接设置。
5. 逐例保存唯一会话、界面模式/模型、开始/提交/完成时间与来源、UI 耗时、可见 token（否则“未记录”）、附件/提交/结果截图、产物大小与 SHA-256。保存至新独立目录，不覆盖历史。

实例交付名：

| 实例 | 产品输入 ZIP | 操作员提示 | 输出文件名 |
|---|---|---|---|
| tc1 | `product-inputs/zips/565-19-tc1-input.zip` | `operator-prompts/tc1.md` | `565-19_1_output.xlsx` |
| tc2 | `product-inputs/zips/565-19-tc2-input.zip` | `operator-prompts/tc2.md` | `565-19_2_output.xlsx` |
| tc3 | `product-inputs/zips/565-19-tc3-input.zip` | `operator-prompts/tc3.md` | `565-19_3_output.xlsx` |

Mac 不评分。回传后评测侧核对输入/提示/session/产物关联，再用固定版 SpreadsheetBench 官方单例比较器；单例分与历史旧提示失败、评分口径及诚信状态分开记录，不合成正式任务分或排名。
