# SpreadsheetBench 493-18 — 元宝手动运行汇总

- 评测方式：用户手动运行，产物由用户提供；运行器自动尝试另存 tc1 曾超时，无产物，该次不计入下列分数。
- 官方比较器 revision：`e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`
- 比较器 SHA-256：`772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`
- 单题结果：`[1, 1, 1]`
- 任务级结果：soft `1.0`，hard `1`
- 联网条件：元宝联网搜索未关闭；不能记为网络隔离。
- 任务聚合 JSON：[yuanbao-493-18-manual-task-score.json](../../review/yuanbao-493-18-manual-task-score.json)

| 实例 | 输入文件 | 输入 SHA-256 | 用户产物 | 产物 SHA-256 | 官方结果 | 评分记录 |
|---|---|---|---|---|---|---|
| tc1 | `1_493-18_input.xlsx` | `0ea386d79f13d65b7e89b457fe3c434dc505a696f45045a0019ab02335a42db7` | `F:\test\元宝\493-18_1_output.xlsx` | `ff622173ee695bcf3b819547307230b97fb7ab78a84a48ac3438a7fbf595284e` | passed | `tc1-score.json` |
| tc2 | `2_493-18_input.xlsx` | `39ace21d3940dca926f3a434c8e65c50c4464e984429d9a418ad6bb5941a0c6b` | `F:\test\元宝\493-18_2_output.xlsx` | `70b32a9b2dcee646f98b754b6607a592c8c23f44d5f0735ea08e9e81b8aac4ff` | passed | `tc2-score.json` |
| tc3 | `3_493-18_input.xlsx` | `dd24b71327e1758cd36dc16bdca0789c0dc88b2173bf1b852ec42381bcf2d2cf` | `F:\test\元宝\493-18_3_output.xlsx` | `832c74e97d3c2f4a83ee57729acb0904ab24959a9b34fcfc73f6d0b20e15a32b` | passed | `tc3-score.json` |

各评分 JSON 同目录保存。Playwright 历史检查保存于 `history/history-evidence.json`，以及 `history/conversation-1.png` 至 `conversation-6.png`。tc2、tc3 的对话分别显示对应输入附件、题目提示词、完成回复和输出卡片。tc1 有四条可见对话，均显示 tc1 输入与 `493-18_1_output.xlsx` 卡片；其中一条在原提示词后出现额外文字“独立完成。严禁联网搜索答案”。tc2、tc3 回复下方显示“来源”标识，但未取得可核实来源链接或后台搜索日志。

评分只确认官方比较器目标区域值一致，不证明具体操作轨迹或无外部信息使用。手动运行未保留统一 Runner 事件记录；Playwright 历史截图和可见对话文本是现有过程证据。
