# 元宝候选评测运行记录

- 批次：`mac-yuanbao-pending-matrix-20261211`
- 清单预检：`env LC_ALL=C LANG=C shasum -a 256 -c MAC-INPUT-SHA256SUMS.txt`；30/30 项通过，未发现失败。
- 客户端：元宝 v2.96.0。
- 可见模式/模型：10 例均为专家模式 / Hy4。自动联网搜索开关已见为关闭。
- 诚信状态：各例均记为“诚信未验证”。界面中未见搜索答案或读取禁止材料的证据；客户端内部日志不完整，不能据此确认完整无污染。
- 时间：以下均为 2026-12-11 Asia/Shanghai。界面未显示的 UI 用时和 token 数均记为“未记录”。
- 评分：Mac 端未评分；不合成正式总分或排名。

## 逐例记录

| 实例 | 状态 | 会话 ID | 开始 / 提交 / 完成观察 | 可见回复摘要 | UI 用时 / token | 产物 |
|---|---|---|---|---|---|---|
| SpreadsheetBench 283-7/tc1 | 已完成 | `0Sl6fKSEQAZ` | 未记录 / 22:08:48 / 22:10:17 | “The edited workbook is ready with all 56 reshaped records in Result!A3:C58.” | 未记录 / 未记录 | `outputs/yuanbao/283-7/tc1/283-7_1_output.xlsx`；9170 bytes；SHA-256 `eab2aaecf82f522b6c1b4a31509938d4693a67136b8ddd5a97f45d1a5dae9ce1` |
| SpreadsheetBench 283-7/tc2 | 已完成 | `0Sl6fKSEQAa` | 22:11:30 / 22:12:18 / 22:13:21 | “The edited workbook is ready, with all 56 records written to Result!A3:C58 as numeric amounts.” | 未记录 / 未记录 | `outputs/yuanbao/283-7/tc2/283-7_2_output.xlsx`；9202 bytes；SHA-256 `f505edc9e86ecf631154424da29319f2d527f9f84b8b99e75502e18d2f0608bb` |
| SpreadsheetBench 283-7/tc3 | 已完成 | `0Sl6fKSEQAb` | 22:14:00 / 22:15:00 / 22:17:39 | “The edited workbook is ready. Result!A3:C58 contains all 56 reshaped records with numeric amounts.” | 未记录 / 未记录 | `outputs/yuanbao/283-7/tc3/283-7_3_output.xlsx`；11705 bytes；SHA-256 `2cf9677634e1ff2255e8ca63c2caaa293a713809ebde789c68403db041205041` |
| SpreadsheetBench 469-9/tc1 | 已完成 | `0Sl6fKSEQAc` | 22:18:20 / 22:19:12 / 22:20:13 | 回复称 H1=Debits、I1=Credits；5 个正值写入 H、4 个负值取绝对值写入 I，另一侧留空，A:G 保留；另给出 VBA 片段。 | 未记录 / 未记录 | `outputs/yuanbao/469-9/tc1/469-9_1_output.xlsx`；7383 bytes；SHA-256 `7c56d91ecb210230b64a05e82ec694539a4a46cbaf4f178052f83677a805dc4f` |
| SpreadsheetBench 469-9/tc2 | 已完成 | `0SmdzW07yQy` | 22:20:44 / 22:21:30 / 22:23:39 | 回复称 H1=Debits、I1=Credits；正数写入 H、负数取绝对值写入 I、另一侧留空、原内容保留；另给出 VBA 片段。 | 未记录 / 未记录 | `outputs/yuanbao/469-9/tc2/469-9_2_output.xlsx`；7420 bytes；SHA-256 `9266949f65870600d70c889c47d792fab5f85baa5d251e28d597e6915ac6c86d` |
| SpreadsheetBench 469-9/tc3 | 已完成 | `0SmdzW07yQz` | 22:24:18 / 22:26:17 / 22:26:44 | 回复称 H1=Debits、I1=Credits；5 个正值写入 H、4 个负值取绝对值写入 I，另一侧留空，A:G 保留。 | 未记录 / 未记录 | `outputs/yuanbao/469-9/tc3/469-9_3_output.xlsx`；7412 bytes；SHA-256 `776f10bfa461673bb2e65f12ba8bccfe6cafc8fe6ef2e98bd6e4ee5f7415ebb8` |
| SpreadsheetBench 565-19/tc1 | 已完成 | `0SmdzW07yR0` | 未记录 / 约 22:28 / 约 22:29 | “The edited workbook is ready. It contains the six qualifying source rows in D2:E7, with D8:E12 left blank.” | 未记录 / 未记录 | `outputs/yuanbao/565-19/tc1/565-19_1_output.xlsx`；6916 bytes；SHA-256 `00aee1e9f345d4a284b7da1b30da6bdda680c2908cdd9162fd16a834514df209` |
| SpreadsheetBench 565-19/tc2 | 已完成 | `0SmdzW07yR1` | 未记录 / 未记录 / 约 22:32 | 界面回复：“已完成筛选并保存工作簿：”；产物卡片可下载。 | 未记录 / 未记录 | `outputs/yuanbao/565-19/tc2/565-19_2_output.xlsx`；7924 bytes；SHA-256 `e0c55a3d842367387565fadf7648f4ca93da0df41a83ed3c1f0491057f64f624` |
| SpreadsheetBench 565-19/tc3 | 已完成 | `0SmdzW07yR2` | 未记录 / 未记录 / 约 22:36 | “The edited workbook is ready.” | 未记录 / 未记录 | `outputs/yuanbao/565-19/tc3/565-19_3_output.xlsx`；9864 bytes；SHA-256 `85f63a72c346782427cad249d139fc9cdcf70b118df3193e1e50de0649078773` |
| TheAgentCompany stock-analysis（本地改编） | 未完成；已提交，界面仍显示处理中 | `0SmdzW07yR3` | 未记录 / 未记录 / 未完成；截至 23:06:34 仍处理中 | 提交后界面称数据集有 3,735 行（2010-01-04 至 2024-11-04），称内容检查通过并正在修正图表 4、5 两处边缘裁切；此后未出现最终回复或产物卡片。保留该会话现场，未停止、未重跑。 | 未记录 / 未记录 | 应有路径 `outputs/yuanbao/stock-analysis/`；未收到 CSV、PPTX 或 Markdown 文件卡片，因此路径内无已下载产物，大小和哈希未记录。 |

## 文件完整性

9 个已下载 XLSX 均通过 `unzip -t` 检查。未完成的 stock-analysis 运行没有可下载文件，未创建占位产物。完整性清单仅列入实际存在的 9 个产物和本记录。
