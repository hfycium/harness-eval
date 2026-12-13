# 565-19 修订提示 Codex 试跑

日期：2026-12-09（北京时间）。本批仅为候选题提示复核，不进入五款产品正式比较，不计算任务级 benchmark 分数。

## 结果

| 实例 | 运行 ID | 官方单例比较 | 执行耗时 | 产物回收 |
|---|---|---:|---:|---|
| tc1 | `2026-12-09T093919-551Z-spreadsheetbench-565-19-tc1-codex-container-870e191d` | 通过 | 112 秒 | 已回收 |
| tc2 | `2026-12-09T094125-354Z-spreadsheetbench-565-19-tc2-codex-container-cfdb1f5e` | 通过 | 147 秒 | 已回收 |
| tc3 | `2026-12-09T094421-200Z-spreadsheetbench-565-19-tc3-codex-container-67408fb8` | 通过 | 151 秒 | 已回收 |

三例都通过固定版 SpreadsheetBench 官方单例比较器。评分文件为 [`results/scores/`](results/scores/)，运行元数据、事件、轨迹、日志、case、提示和产物按 run ID 归档在 [`results/`](results/)。单例评分没有合成正式任务级分数。

## 条件与口径

- Codex CLI `0.172.0` 容器；请求 ChatAnywhere Responses API，模型名 `deepseek-v4.1-flash-1017`，reasoning `high`。服务端实际模型身份未记录。
- 使用隔离预检 `codex-container-2026-12-08T065005-266Z`，受限网络只允许经 ChatAnywhere 凭据中继访问模型 API；官方答案与评分器不在产品挂载内。
- 官方 evaluator revision：`e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`；文件 SHA-256：`772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。
- 运行记录未提供可用 token 字段，故 token 记为“未记录”，不记为 0。计时为 Runner 的 started_at 至 ended_at；没有拆分队列等待和模型执行时间。
- 本题比较器按官方答案范围核对保存后的工作簿值；此批没有做 Excel 软件重算，分数不覆盖格式或内部执行过程。

## 非计分的初次配置运行

初次配置运行 ID：`2026-12-09T093531-627Z-spreadsheetbench-565-19-tc1-codex-container-2e862a87`。该次确实调用了 Codex，但初版 case 提示没有给出具体输出文件名，Codex 将文件保存为 `outputs/1_565-19_output.xlsx`，与 Runner 收集约定不符；run.json 因此记为产物未回收。它没有官方评分，不作为有效 tc1 结果。修订版为每个实例明确写出输出路径，之后的三例都由 Runner 自动回收。初次运行及问题没有覆盖或删除，仍保留在工作站原归档中。

## 提示和输入

- 修订后 case、输入和提示副本：[`staging/cases/candidates/565-19-revised/`](staging/cases/candidates/565-19-revised/)。
- 共同任务规则明确保留 `D1:E1` 的 `City`/`Name` 表头、结果从 `D2:E2` 开始，并保留匹配组原行顺序；每例只在交付行指定该例输出文件名。
- `staging/manifest.json` 记录文件大小和 SHA-256。原始 tc1/tc2/tc3 输入哈希与固定数据版本一致。

## 限制

这是一次 Codex 候选试跑，不能作为五产品对照或稳定排名依据。题面中“含 John 的组”按修订提示被操作性明确为“B 列出现 John 的任意组”；正式入选前仍需结合统一提示审阅确定其任务语义。
