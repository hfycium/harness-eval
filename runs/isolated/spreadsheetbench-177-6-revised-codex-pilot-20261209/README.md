# 177-6 修订提示 Codex 试跑

日期：2026-12-09（UTC；本批北京时间约 19:48–19:55）。本次为候选题单 Harness 试跑，不是五产品正式比较。

## 结果

| 实例 | 官方单例评分 | Runner / 产物 | 开始—结束（UTC） | 总耗时 |
|---|---|---|---|---:|
| tc1 | 失败 | 执行完成，产物已回收 | 11:48:41.951—11:50:11.328 | 89.4 秒 |
| tc2 | 失败 | 执行完成，产物已回收 | 11:51:04.614—11:53:11.948 | 127.3 秒 |
| tc3 | 失败 | 执行完成，产物已回收 | 11:53:30.439—11:54:48.368 | 77.9 秒 |

**官方单例结果 0/3 通过。** 三个 `score-raw.json` 的 `benchmark_score` 均为 `null`；没有合成任务级分数。失败是评分区内容与参考答案的差异，不是 Runner 执行失败或产物未回收。

## 评分差异与口径问题

按官方比较范围 `combined!A1:R8` 对照答案工作簿，修订提示下每例均在相同 9 个单元格失败：`L2`、`R2`、`J6`、`K6`、`L6`、`N6`、`P6`、`Q6`、`R6`。这 9 格的产物为空，参考答案为数值 `0`；对应 `DATA` 来源月格只含 NBSP（不间断空格），没有数值。

这暴露出参考答案内部的空值约定冲突：修订提示把普通空白和仅含 NBSP 的月格都按缺失值处理并输出空白；但参考答案对相同的 NBSP-only 情况并不一致。此前旧提示试跑的局部差异也呈相反方向：tc1/tc2 各有 4 格、tc3 有 22 格为产物 `0`、答案空白，源格同样仅含 NBSP。两种提示都无法与当前参考答案的逐格结果一致；不能把任一版本的 0/3 直接解释为产品能力失败。

目前应暂停 177-6 的进一步产品运行与正式准入。先由题目/评分维护者核对固定版本参考答案对于 NBSP-only 月份的预期规则，再决定是修复参考答案、明确可复现规则，还是排除该题。历史提示、评分和本次评分均未改写。

## 条件与数据来源

- Harness：Codex CLI Runner；请求 `deepseek-v4.1-flash-1017` / reasoning `high`，服务端实际模型及有效推理档位未记录，均为 unknown。
- 凭据：通过当前登录 Windows 用户 DPAPI；密钥没有写入本报告或产物。
- 输入与提示：来自 [`统一批次准备目录`](../spreadsheetbench-cross-harness-unified-prep-20261209/README.md) 的 177-6 tc1–tc3 case。每例使用独立输入和逐例输出文件名；答案未提供给产品容器。
- 提示 SHA-256：tc1 `30fc9776f8548b3a2783c9d2d4481e606c99cf3c5092d15183a86e9e6a3d1fc3`；tc2 `c6ba76343fba80539210ae9112f5769bf4ed9fc3b63aa8e5fe96a8201d3381a8`；tc3 `ec4b0a944b1b79cfe637486846d291dcad89f2a511452aa58f9053a64cf2c00b`。
- 输入 SHA-256：tc1 `3b32238ab3e84f99a03a9973592780a56f445962bdd8caa81e52ea0a19ad9d28`；tc2 `a78c9896d3652114dc4e1aef21d8b40b94af5e97ede7a512e3c2bbadcb6aabbe`；tc3 `af541b7c05632eba745e066167761af2d9702ba061e0fa14e134d0a3c3c6edaa`。
- 官方比较器：revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`；文件 SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。按产品保存的工作簿缓存值评分，未独立重算。
- token：运行记录、事件和轨迹中没有本批 token usage 字段，记为“未记录”。
- 时间：仅展示 `run.json` 的 `timing.started_at` / `ended_at` 差值；没有队列等待/领取阶段字段，不拆分。

## 运行和评分证据

| 实例 | Run ID | 官方评分 | 运行归档 |
|---|---|---|---|
| tc1 | `2026-12-09T114841-935Z-spreadsheetbench-177-6-tc1-codex-ac23b85b` | [score-raw.json](scores/tc1/score-raw.json) | [`run.json`](../../自动化/2026-12-09T114841-935Z-spreadsheetbench-177-6-tc1-codex-ac23b85b/run.json) · [`events.jsonl`](../../自动化/2026-12-09T114841-935Z-spreadsheetbench-177-6-tc1-codex-ac23b85b/events.jsonl) · [`产物`](../../自动化/2026-12-09T114841-935Z-spreadsheetbench-177-6-tc1-codex-ac23b85b/artifacts/outputs/177-6_1_output.xlsx) |
| tc2 | `2026-12-09T115104-597Z-spreadsheetbench-177-6-tc2-codex-c06870a8` | [score-raw.json](scores/tc2/score-raw.json) | [`run.json`](../../自动化/2026-12-09T115104-597Z-spreadsheetbench-177-6-tc2-codex-c06870a8/run.json) · [`events.jsonl`](../../自动化/2026-12-09T115104-597Z-spreadsheetbench-177-6-tc2-codex-c06870a8/events.jsonl) · [`产物`](../../自动化/2026-12-09T115104-597Z-spreadsheetbench-177-6-tc2-codex-c06870a8/artifacts/outputs/177-6_2_output.xlsx) |
| tc3 | `2026-12-09T115330-423Z-spreadsheetbench-177-6-tc3-codex-fa9262e2` | [score-raw.json](scores/tc3/score-raw.json) | [`run.json`](../../自动化/2026-12-09T115330-423Z-spreadsheetbench-177-6-tc3-codex-fa9262e2/run.json) · [`events.jsonl`](../../自动化/2026-12-09T115330-423Z-spreadsheetbench-177-6-tc3-codex-fa9262e2/events.jsonl) · [`产物`](../../自动化/2026-12-09T115330-423Z-spreadsheetbench-177-6-tc3-codex-fa9262e2/artifacts/outputs/177-6_3_output.xlsx) |

之前版本的 177-6 试跑评分与产物留在 [`区分度试跑归档`](../spreadsheetbench-discrimination-pilot-20261208/)；完整差异与后续审查说明见[既有 Codex 试跑归因记录](../../review/spreadsheetbench-codex-pilot-attribution-2026-12-09.md)。
