# Doubao SpreadsheetBench 候选批次探索记录

- 日期：2026-12-10（CST）
- 范围：仅非计分文件任务和产物回收；未评分、未用于题目纳入决策，也不是正式多产品比较。
- 题包：`/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/doubao-candidate-batch-20261210/`
- 预检：已阅读 `README.md`、`manifest.json`。本批 9 例的 `input.xlsx` 和 `prompt.md`（共 18 个文件）逐一与 manifest 哈希及大小核对，全部通过。
- 交互：每例均使用独立空白新对话，提交前确认只有该例的 `input.xlsx` 与 `prompt.md` 两张附件卡片，未输入额外任务文字。模型界面显示均为 **DeepSeek V4.1 Flash（高）**。token 用量：unknown。客户端可见回执不是完整内部执行轨迹。
- 记录时间为 CST；结束时间按可见“共用时”估算，文件卡片仅显示到分钟的创建时间。

| 实例 | 新会话 / 会话 ID | 附件卡片 | 提交 / 结束（界面用时） | 界面回复摘要 | 文件操作证据与回收产物 |
|---|---|---|---|---|---|
| 269-43 tc1 | 是 / `38459556973910274` | `input.xlsx`, `prompt.md` | 12:51:24 / 12:52:06（42秒） | 移除 I 列有值而 H 列为空的两行；保留其余数据。 | 回复称输出 `269-43_1_output.xlsx`，输入未改。回收：[269-43_1_output.xlsx](outputs/269-43/tc1/269-43_1_output.xlsx)，5,456 bytes，SHA-256 `584d23bc835b4f9443fc6ee69375b732c2dc5b0772944ae4b7dada2bfaddbbb6`。 |
| 269-43 tc2 | 是 / `38459509339083522` | `input.xlsx`, `prompt.md` | 12:53:16 / 12:53:56（40秒） | 删除 I 有值且 H 为空的两行，保留 5 行数据。 | 回复给出产物路径；从 Doubao 本地输出复制到回收目录，源文件未覆盖。回收：[269-43_2_output.xlsx](outputs/269-43/tc2/269-43_2_output.xlsx)，5,564 bytes，SHA-256 `e2d9eba231ee8adf99a9f1b72e07c6e127258ffd13d9aae48c6af580814ec51e`。 |
| 269-43 tc3 | 是 / `38459657853680386` | `input.xlsx`, `prompt.md` | 12:55:02 / 12:56:05（1分03秒） | 删除第 4、7 行，保留 5 行数据；回复称原输入未改。 | 从 Doubao 本地输出复制到回收目录。回收：[269-43_3_output.xlsx](outputs/269-43/tc3/269-43_3_output.xlsx)，7,032 bytes，SHA-256 `eb4b1bb1b03abcc88f569895a3ffcba0e652cb7402d3cbbd16d4e19a80bce890`。 |
| 469-9 tc1 | 是 / `38459641363442434` | `input.xlsx`, `prompt.md` | 12:57:09 / 12:57:39（30秒） | 将 C 列正数拆至 H、负数绝对值拆至 I，对侧留空。 | 回复及本地文件路径可见；回收：[469-9_1_output.xlsx](outputs/469-9/tc1/469-9_1_output.xlsx)，5,869 bytes，SHA-256 `4b8acd8e4c3d041fe66fae207059ff952dfdfc5625afd5d386445dafad4b5192`。 |
| 469-9 tc2 | 是 / `38459522452516354` | `input.xlsx`, `prompt.md` | 12:58:32 / 12:58:56（24秒） | H1/I1 写入 Debits/Credits；按正负值拆分 C 列，另一列留空。 | 从 Doubao 本地输出复制到回收目录。回收：[469-9_2_output.xlsx](outputs/469-9/tc2/469-9_2_output.xlsx)，5,923 bytes，SHA-256 `2274fc93c7c01a8651d9c08ba7ab413f2cb3224a7a584ace9f3cdcb37a5eedfd`。 |
| 469-9 tc3 | 是 / `38459641345778178` | `input.xlsx`, `prompt.md` | 12:59:40 / 13:00:22（42秒） | 将 C 列正数拆至 H、负数绝对值拆至 I，对侧留空。 | 回复路径指向 `469-9/tc3/outputs/469-9_3_output.xlsx`；没有单独的附件卡片，但指定回收目录内文件存在并已核哈希：[469-9_3_output.xlsx](outputs/469-9/tc3/469-9_3_output.xlsx)，5,912 bytes，SHA-256 `1ffecdaf471954f3f7608b4649c990f55f94edc2f673580695020a42c47c3997`。 |
| 565-19 tc1 | 是 / `38459657689482242` | `input.xlsx`, `prompt.md` | 13:01:24 / 13:01:48（24秒） | 按提示中 B 列任意单元格出现 John 的组筛选，复制匹配数据到 D:E；界面称原数据不变。 | 从 Doubao 本地输出复制到回收目录。回收：[565-19_1_output.xlsx](outputs/565-19/tc1/565-19_1_output.xlsx)，5,413 bytes，SHA-256 `ef9472df15f5ac093177142959705a07e0592b7074a35e6672d6cd3094d91237`。 |
| 565-19 tc2 | 是 / `38459522212266754` | `input.xlsx`, `prompt.md` | 13:03:49 / 13:04:17（28秒） | 报告 Copenhagen、Berlin、New York、Cairo 组含 John，并按源顺序写入 D2:E8。 | 附件卡片与输出卡片可见；回复路径 `/565-19/tc2/outputs/565-19_2_output.xlsx`。复制至回收目录：[565-19_2_output.xlsx](outputs/565-19/tc2/565-19_2_output.xlsx)，6,800 bytes，SHA-256 `4b739b45227cefaa5889c0a3300731734cca50d0fe3eb54b133ff8abf05d69f5`。 |
| 565-19 tc3 | 是 / `38459522557233922` | `input.xlsx`, `prompt.md` | 13:05:11 / 13:05:34（23秒） | 报告 Copenhagen、Berlin、Rio、Cairo 组含 John；11 行写入 D2:E12，其他源表元素不变。 | 附件卡片、输出卡片与本地路径可见；回收：[565-19_3_output.xlsx](outputs/565-19/tc3/565-19_3_output.xlsx)，6,808 bytes，SHA-256 `bac74ea260ef0ce2977c53d869a81058523611796b8852e91e4ed1e2689576ef`。 |

## 边界与状态

- 9/9 已提交，9/9 有回收产物；没有未提交或中断实例，也没有产物缺失实例。
- 565-19 三例均按题面所述“B 列任意单元格出现 John 的组”进行探索；该语义仍待人工审阅。本记录不判断结果正确性，不提供成绩。
- 除界面所见回执、附件/产物卡片和文件路径外，没有独立完整的客户端内部轨迹；未显示的字段记为 unknown。
