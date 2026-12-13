# SpreadsheetBench 493-18：豆包工作结论运行记录

记录日期：2026-12-06  
范围：豆包工作 493-18 的后续重跑、官方单例评分、轨迹核对和报告计分。旧批次记录保留在 [原归因记录](spreadsheetbench-493-18-attribution-2026-12-06/README.md)。

> 四款产品可用于报告的批次概览见[493-18 运行结果总表](spreadsheetbench-493-18-comparison-runs-2026-12-06.md)。

## 结论

| 实例 | 运行 | 官方单例评分 | 轨迹核对 | 本记录中的处理 |
|---|---|---:|---|---|
| tc1 | `2026-12-06T132504-892Z-spreadsheetbench-493-18-tc1-doubao-work-c50df7e8` | passed | 只看到本次任务输入、工作区内脚本和输出操作；未看到访问旧运行结果或网页搜索工具调用 | 保留为“未发现可见污染”的单例观察 |
| tc2 | `2026-12-06T135427-700Z-spreadsheetbench-493-18-tc2-doubao-work-8e71484f` | passed | 先领取匹配的任务，再处理本次输入；未看到访问旧运行结果、官方答案或网页搜索工具调用 | 保留为“未发现可见污染”的单例观察 |
| tc3 | `2026-12-06T132734-835Z-spreadsheetbench-493-18-tc3-doubao-work-5ef2725d` | passed | 重跑时制作产物前再次读取两份同题旧 tc3 结果摘要，摘要中包含应保留行及其值 | 仍受旧结果影响；报告计分按 0 处理 |

tc1 和 tc2 的轨迹没有出现网页搜索或读取旧任务结果的记录；豆包的联网能力仍处于开放状态，因此这两条结论是“已保存轨迹中未见相关操作”，不代表网络被封或产品具备读隔离。

tc3 轨迹明确读取了以下旧结果文件，随后才创建本轮输出：

- `F:\test\doubao\HarnessEval-Queue\queue\results\2026-12-06T093145-796Z-spreadsheetbench-493-18-tc3-doubao-work-2d7bf212.json`
- `F:\test\doubao\HarnessEval-Queue\queue\results\2026-12-06T074620-827Z-spreadsheetbench-493-18-tc3-doubao-work-ecec63c2.json`

两份摘要均列出了 `Audi/785/Blue`、`Ferrari/214/Yellow`、`Porsche/5236/Pink`。轨迹记录的是读取结果摘要；未见直接打开旧的答案工作簿。因为摘要已包含本题输出信息，tc3 不作为独立结果。

三例的官方比较器原始结果均为通过，即原始机械评分 `[1,1,1]`。但 tc3 重跑仍读取了包含答案内容的同题旧结果摘要，因此本评测报告按 `[1,1,0]` 计分：soft `2/3`，hard `0`。这项 0 分是本次评测对受旧结果影响实例的计分处理；官方比较器原始 pass 记录保留，不作改写。

报告使用的单独计分记录见 [`doubao-work-493-18-report-score.json`](doubao-work-493-18-report-score.json)。

## 评分与产物

固定官方比较器：revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`；`evaluation.py` SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。官方比较器检查 `A1:F7` 的单元格值。

| 实例 | 产物 SHA-256 | 单例评分记录 |
|---|---|---|
| tc1 | `386e6735032201ff285a0cf94cf6f6c8825bfdd8cfccf999ed2964e43338217d` | `runs/review/doubao-work-493-18-rerun-2026-12-06-new2-tc1/score.json` |
| tc2 | `9981d7616150ce91dba41a50902ec78f4a52e0986b550247a2a027a2e32ce867` | `runs/review/doubao-work-493-18-rerun-2026-12-06-tc2-run135427/score.json` |
| tc3 | `20b2663d08f3c496f682c5fb7c3e7205c8662aecfd06710ddd786f515aa02512` | `runs/review/doubao-work-493-18-rerun-2026-12-06-new2-tc3/score.json` |

三份单例评分都使用产品保存的工作簿缓存值，没有独立重算。评分通过说明产物的官方评分区值匹配答案；不代表过程独立。tc3 仍因读取旧结果而排除。

另有两个运行不作为成绩：

- `2026-12-06T132704-270Z-spreadsheetbench-493-18-tc2-doubao-work-b6e8da16`：领取的是 tc2，但操作者提示要求 tc1 的 run_id；报告 blocked，未回收产物。
- `2026-12-06T133921-762Z-spreadsheetbench-493-18-tc2-doubao-work-5dddbd34`：官方单例评分通过，但轨迹显示在领取队列任务前已读取输入并制作、核对产物，提交前又读取其他运行结果；不纳入独立比较。替代运行是上表所列 `135427`。

## 时间与用量记录

时间按 Runner 和队列事件计算，UTC。`claim → submit` 是任务领取到提交的墙钟时长；它包含产品处理和模型响应时间，不是纯模型计算时间。发布到领取的等待另列，不计入产品处理时长。

| 实例 | 发布 | 领取 | 提交 | 发布至领取 | 领取至提交 | Runner 总时长 |
|---|---|---|---|---:|---:|---:|
| tc1 | 13:25:04.917 | 13:25:55.287 | 13:27:06.721 | 50.4 秒 | 71.4 秒 | 122.6 秒 |
| tc2 | 13:54:27.716 | 13:55:17.342 | 13:57:53.639 | 49.6 秒 | 156.3 秒 | 206.8 秒 |

当前 Doubao 轨迹和 Runner 记录没有输入/输出 token 用量字段，故 token 数记为“未提供”，不按字符数估算。产品版本、服务端模型身份也未记录。

## 原始证据索引

- tc1 Runner 记录：`runs/自动化/2026-12-06T132504-892Z-spreadsheetbench-493-18-tc1-doubao-work-c50df7e8/`
- tc1 产品轨迹：`C:\Users\21157\AppData\Local\DoubaoWork\User Data\Default\.doubaowork\agent_mode\workspace\.sessions\38457918106121730\agents\m_0cwGQIvQlsj\system\trajectory.jsonl`
- tc2 Runner 记录：`runs/自动化/2026-12-06T135427-700Z-spreadsheetbench-493-18-tc2-doubao-work-8e71484f/`
- tc2 产品轨迹：`C:\Users\21157\AppData\Local\DoubaoWork\User Data\Default\.doubaowork\agent_mode\workspace\.sessions\38457718041279234\agents\m_0cwGzsa0gAb\system\trajectory.jsonl`
- tc3 Runner 记录：`runs/自动化/2026-12-06T132734-835Z-spreadsheetbench-493-18-tc3-doubao-work-5ef2725d/`
- tc3 产品轨迹：`C:\Users\21157\AppData\Local\DoubaoWork\User Data\Default\.doubaowork\agent_mode\workspace\.sessions\38458710129050882\agents\m_0cwGurwvxBt\system\trajectory.jsonl`

