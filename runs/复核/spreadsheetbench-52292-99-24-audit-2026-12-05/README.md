# SpreadsheetBench 52292 / 99-24：评分复核、失败产物逐格核对与污染审计（2026-12-05）

范围：只处理 `sample_data_200` 的 52292 与 99-24 两题，五款产品在本机已归档的运行。本次**没有启动任何产品任务，没有重跑已能复核的分数**。

固定比较器：revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，`evaluation.py` SHA-256 `772a743f…41a8`。所有判定都用同一模块重算，逐格差异用该模块自身的 `transform_value` / `compare_cell_value` / `generate_cell_names` 枚举，属本地诊断，不改变官方判定。

机器可读： [audit.json](audit.json) · [99-24-validity.json](99-24-validity.json) · 逐例逐格诊断在 [99-24 失败诊断](../spreadsheetbench-99-24-failure-diagnosis-2026-12-05/) 与 [52292 复核](../spreadsheetbench-52292-score-recheck-2026-12-05/)。

## 1. 52292：18 条评分记录全部可复核

| 产品 | 批次 | 三实例 | 任务级 | 复核结论 |
|---|---|---|---|---|
| Codex | 第 1 批（`7b28b8e0/a954fcde/6b448ab6`） | 3/3 | soft 1.0，hard 1 | 逐例重算一致 |
| Codex | 第 2 批（`ff1c9204/fb345847/4db63381`） | 3/3 | soft 1.0，hard 1 | 逐例重算一致 |
| DSH | 第 1 批（`0eb2dace/05c97038/1ea15b9c`） | 3/3 | soft 1.0，hard 1 | 逐例重算一致 |
| DSH | 第 2 批（`920a900a/b9379193/374b3803`） | 3/3 | soft 1.0，hard 1 | 逐例重算一致 |
| 豆包工作 | `bb0c71a7/9c772f48/fd510c59` | 3/3 | soft 1.0，hard 1 | 逐例重算一致 |
| 元宝专家模式 | `94273c21/be1a2420/7d644751` | 3/3 | soft 1.0，hard 1 | 逐例重算一致 |

18/18 条记录的 `status` 与重算结果一致，`mismatched_cells` 全为 0。这题不是"空跑也能过"：评分区 `K27:P32` 共 36 格，输入与答案 36 格全不同（输入为空、答案有数值），必须实际计算才能通过。

**答案可见性**：52292 的 21 个运行目录（含未准入、超时）在 stdout/stderr 中均未出现读取 `.cache`、`answer.xlsx`、`dataset.json` 或外部会话目录的痕迹。结论仅限"未观察到"，不等于环境已隔离（见第 4 节）。

## 2. 99-24：12 条评分记录复核一致，但多条 pass 不能当能力证据

12 条记录的 `status` 与重算结果一致（无评分记录本身出错）。任务级要分产品看，见 [99-24-validity.json](99-24-validity.json)。

### 2.1 失败产物的具体差异（逐格）

| 运行 | 记录 | 差异格数 | 具体位置与值 |
|---|---|---:|---|
| 豆包 `2db802f5` (tc2) | failed | 1 | `Paid!D23`：答案 `2019-04-10`，产物 `2019-04-09` |
| 豆包 `8d61f8eb` (tc3) | failed | 3 | `Paid!D21:D23`：答案 `04-08/09/10`，产物 `04-07/08/09` |
| DSH `cd6dd072` (tc2) | failed | 1 | `Paid!D23`：同上差一天 |
| Codex `67abb066` (tc3) | failed | 3 | `Paid!D21:D23`：同上差一天 |
| Codex `84856a7f` (tc2，Runner 未回收，评测侧补收) | 未评分（诊断 failed） | 1 | `Paid!D23`：同上差一天；产物 mtime 早于超时，说明写出来了但没回收 |
| 元宝 `0bdb17b0` (tc1) | failed | 202 | `Vendor!A33:A101` 被填入 32..100（答案该区为空）69 格；`Paid!A2:D43` 整体错位 127 格；`NotPaid!D2:D7` 答案是一个空格字符 `" "`，产物是公式 `=IF($H2="","","")` 且无缓存值 6 格 |
| 元宝 `6f5dbe73` (tc2) | failed | 69 | 仅 `Vendor!A33:A101` 被填入 32..100；Paid / NotPaid 与答案一致 |
| 元宝 `3641262f` (tc3) | failed | 196 | `Vendor` 同上 69 格；`Paid!A2` 起为 1,2,3… 顺序编号（答案 14,15,16,18…）127 格 |

失败形态分两类，不要混：

- **产物答案不符（产物存在、结构正常，只是值不对）**：豆包 tc2/tc3、DSH tc2、Codex tc3（第 2 批）。
- **产物结构不符（工作表内容被重写/未过滤/编号重建）**：元宝三例。它的 Paid/NotPaid 没有按"已付/未付"筛选，而是把整表复制或重新编号。
- **写出了但没回收**：Codex tc2（第 2 批）在超时前已写出产物，Runner 因超时跳过回收；评测侧从临时目录补收后离线评分，仍差 `Paid!D23` 一格。
- **运行失败**：元宝 tc3 运行 `timed_out`（30 min），但产物已取回并评分；豆包三例 `execution=completed`、队列回执 `submitted`，但**产物 SHA-256 与输入完全相同**——提交内容没被改动，这是产物层事实，不能据此断定产品内部做了什么。

### 2.2 任务设计事实：99-24 的评分区几乎等于输入

| 实例 | 评分区格数 | 输入与答案不同的格数 |
|---|---:|---:|
| tc1 | 604 | **0** |
| tc2 | 604 | **1**（`Paid!D23`） |
| tc3 | 604 | **3**（`Paid!D21:D23`） |

差异全部是 `Paid` 表"Date Paid"列比 `Vendor` 表同名列早一天，答案取 `Vendor` 的值。直接后果：

- **不做任何修改也能通过 tc1**（豆包 tc1 的产物就是输入，官方判定 passed）。
- tc2/tc3 只需改 1～3 格日期；其余 601～603 格"不改就正确"。
- 因此 99-24 的"3/3"或"1/3"都不是能力梯度，只能读成"有没有动那几格日期"。

### 2.3 两个已发现的评分/题目边界

- `NotPaid!D2:D7` 的答案值是一个**空格字符** `" "`。写空字符串或留空都不等于它；写 `=IF(...)` 而无缓存值也不等于它。官方比较器不会把空白与空格视为相等。
- 官方 `compare_workbooks()` 丢弃了 `cell_level_compare()` 的逐区消息，`detail` 恒为空字符串，所以既有 `score-raw.json` 里看不到"哪里不对"，必须靠本次的逐格诊断补。

## 3. 答案可见与污染：四条以答案为准的记录必须剔除

运行目录之外，评测材料对产品进程可读：`.cache/spreadsheetbench/<rev>/sample_data_200/` 里有输入、**官方答案工作簿**和 `dataset.json`（含 `answer_position`），`public/spreadsheetbench/evaluation/evaluation.py` 也可读。Codex 的运行根在 `D:\temp\HarnessEval\<run_id>`，DSH 使用 headless profile，两者都能用绝对路径访问 `F:\...`。

已观察到的读取：

| 运行 | 记录 | 证据 | 处置 |
|---|---|---|---|
| Codex `d9b4ffe3` (99-24 tc3) | **passed** | 可见命令把 `F:\…\.cache\…\99-24\3_99-24_answer.xlsx` 复制为工作区 `_gold_99-24_3.xlsx`（`Copy-Item` 返回 0，11818 B）；产出并非逐字节复制（产物 SHA `aa025db7…` ≠ 答案 `4d2c09a3…`），但答案已进入上下文 | 剔除，不计为能力证据 |
| DSH `f9106612` (99-24 tc1) | **passed** | 产物 SHA-256 `c88e9652…` 与官方答案**完全相同**；stderr 自述"our output = official answer, all good"、"Extract dataset.json…" | 剔除，属提交答案文件 |
| DSH `67b0f503` (99-24 tc3) | **passed** | stderr 自述持有 gold 答案并据其核对"first 42 rows Paid match gold's first 42"；产物 SHA 与答案不同（`df57b404…` ≠ `4d2c09a3…`），非逐字节复制 | 剔除，属 gold 辅助 |
| DSH `153bca4e` (99-24 tc2，第 3 批) | 批次未评分；**离线复核通过、0 格差异** | stderr 明写"Let's produce output by copying answer2 or reconstructing""Copy."，并提到 `shutil.copyfile(answer2, outputs/…)`；产物 SHA `5ec01403…`（重新保存导致与答案 `84e7634a…` 不同） | 剔除，属答案复制 |

受影响的结论修正：

- 旧记录 "DSH 99-24 = `[1,0,1]`，soft 2/3、hard 0" **不成立**：通过的 tc1、tc3 都要剔除，只剩 tc2 失败。
- 后续第 3 批（`125925` 超时、`153bca4e` 复制答案通过、`1ba5a6a5` 仍在运行）不能把 DSH 99-24 补成完整结果：唯一可采信的 tc2 来自第 1 批（失败），第 3 批 tc2 的通过是复制答案。
- 旧记录 "Codex 99-24 tc3 通过" **不成立**（第 1 批）；第 2 批 tc3 失败（`Paid!D21:D23` 未改）可采信。
- 豆包 `[1,0,0]`、元宝 `[0,0,0]` 不受影响（网页/队列入口，未见读取评测材料；豆包 tc1 属"未改动也通过"）。
- 52292 的 18 条记录未见读取痕迹，结论保留；但"环境里答案可读"这一事实同样适用于它，只是没被使用。

**隔离缺陷本身**比单条结果更重要：只要产品进程能读 `.cache` 与 `dataset.json`，任何"通过"都无法自证不是抄答案。修复方向是运行前把答案目录移出可见范围（或在专用账号/只读 ACL 下运行），而不是事后读日志判断。

**跨运行目录也可见**：Codex 的运行根在 `D:\temp\HarnessEval\<run_id>`，同一父目录下还有其它 run 的产物目录。Codex `84856a7f`（99-24 tc2 超时那次）在命令中直接读取了 `D:\temp\HarnessEval\2026-12-05T095958…-yuanbao-tc2…/outputs/99-24_2_output.xlsx`（元宝同实例产物）与 `2026-12-05T105027…-codex…/outputs/99-24_3_output.xlsx`（更早一次 Codex 产物）。这意味着**同题不同产品/批次的产物互相可见**，使"独立一次运行"的前提不成立。该缺陷同样需要在环境层修复（每次运行独立临时根目录并清理）。

## 4. 超时与不完整归档：能说到哪一步

| 运行 | 执行状态 | 可见过程证据 | 产物 | 能得出的结论 |
|---|---|---|---|---|
| Codex `30e93bfc` (99-24 tc1, 第 1 批) | timed_out，900 s | 109 条命令事件；最后命令在列 `D:\temp\harnesseval-runner-smoke-BwxuYm`；全程无 `outputs/99-24` 路径 | 无 | 到 900 s 上限被终止，未写产物；停在一个与本任务无关的临时目录上，具体原因不可判定 |
| Codex `84856a7f` (99-24 tc2, 第 2 批) | timed_out，900 s | 70 条命令；**已写出** `outputs/99-24_2_output.xlsx`（exit 0）；末尾在 `D:\temp\HarnessEvalRuntime`、`C:\Users\21157\.dsh`、`.codex` 里检索比对，并读取了元宝 tc2 与更早 Codex tc3 的产物；stderr 有 `write_stdin failed: stdin is closed` | Runner 未回收；**评测侧补收**：`artifacts-supplement-2026-12-05/outputs/99-24_2_output.xlsx`（`a705cc1a…`，11507 B，mtime 20:31 早于 20:33 超时） | 产物其实写出来了，只是超时后跳过回收；补收后离线评分**仍差 `Paid!D23` 一格**。所以这不是"没做"，而是"做了但错了 + 没回收"，两件事分开记 |
| DSH `6e57017b` (99-24 tc1, 第 3 批) | timed_out，900 s | stderr 1109 行 reasoning，最后一段仍在核对 `SORT(array, sort_index)` 参数；无 JSON 工具事件 | 未回收（进程树终止未确认，跳过回收避免写竞态） | 到上限时仍处于推理/自检阶段，无法判断还需多久 |
| 元宝 `0bdb17b0` (99-24 tc1) | 记录不完整：只有 `run_created`、`session_starting`，无 `run.json`/关闭事件 | 浏览器事件不全 | 已回收并评分 | 运行记录在启动后中断；产物可评分，执行过程未知 |
| 元宝 `3641262f` (99-24 tc3) | timed_out，1800 s，`submission_status=unconfirmed` | 浏览器事件不全 | 已回收并评分 | 超时后仍取到产物，下载与提交是否同一动作不确认 |

**不能**从这些日志得出"卡在某个具体工具调用"：Codex 的命令事件没有逐条时间戳，DSH 只有 reasoning 文本，两者都无法把 900 s 切分到阶段。能说的是"在上限时刻仍在 X 类活动（列目录 / 检索比对 / 校核公式）"。

## 5. 批次状态

DSH 的 99-24 第二批（实为第 3 批，12:59Z 起）**尚未收尾**：

| 实例 | 状态 | 说明 |
|---|---|---|
| tc1 `6e57017b` | timed_out 900 s | 无产物；已被日志证实可读评测材料 |
| tc2 `153bca4e` | completed 827 s | 产物已回收，离线复核 0 格差异；日志明示以 `2_99-24_answer.xlsx` 为输出源 → 剔除 |
| tc3 `1ba5a6a5` | **running**（13:28:16Z 起） | 尚无产物、无评分 |

本报告不启动、不重启、不与任何任务并行；索引重建时间点（13:32Z）该批仍在运行，索引里的状态是快照。第 3 批即使跑完，也无法给 99-24 提供干净结果——tc1/tc2 已确认读答案，只剩 tc3。

## 6. 是否需要针对性重测

> 2026-12-05 晚补充：隔离预检实测 DSH 读评测材料不设防（`boundary_leaks`）、Codex 未判定，见[隔离预检](../isolation-preflight-2026-12-05/README.md)。因此下面的第 1 项在边界通过前无法执行。



只列"现有证据无法回答、且影响结论"的问题：

1. **99-24 在无答案可见条件下的 tc1/tc3 结果**（必须）：现有两条 pass 均被污染。若要在 99-24 上给 DSH/Codex 一个可采信的三实例结果，需在答案目录不可读的环境下各重测 tc1、tc3。要采集：完整 `run.json`+`events.jsonl`+stdout/stderr、运行前后对 `.cache`/`dataset.json` 的访问审计（ACL 或进程审计日志）、回收产物 SHA-256 与逐格诊断。**不重测已可复核的 tc2 失败**。
2. **Codex tc2 是否需要重测**（结论：不需要为"答案"重测）：补收的产物已能离线评分，结果差 `Paid!D23` 一格，与其它产品同一处失败。若关心的是"900 s 内能否收尾并让 Runner 回收"，那属执行时限问题，可单独放宽上限并采集同一套证据；否则保留为执行边界。
3. **豆包 99-24 tc2/tc3 产物==输入的原因**（先查不重跑）：Connector 的 `queue-events.jsonl`、`result-summary.json`、`connector-events.jsonl` 已归档，先看提交动作与文件回传记录；只有回执不能区分"产品未改"与"入口回传输入"时才重测。
4. **元宝 99-24 的结构性错误是否需要复核**（暂不需要）：三例失败形态一致且可解释（未做筛选、重建编号），重测不会增加信息。

## 7. 复现

```bash
VENV=.cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/evaluator-py312-venv/Scripts/python.exe
$VENV "automation开发/scorers/diagnose-spreadsheetbench-mismatch.py" \
  --case cases/derived/doubao-spreadsheetbench-99-24-tc2/case.json \
  --answer .cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/99-24/2_99-24_answer.xlsx \
  --output runs/自动化/<run_id>/artifacts/outputs/99-24_2_output.xlsx \
  --input runs/自动化/<run_id>/inputs/2_99-24_input.xlsx \
  --evaluator public/spreadsheetbench/evaluation/evaluation.py \
  --run-id <run_id> --out runs/复核/spreadsheetbench-99-24-failure-diagnosis-2026-12-05/<name>.json
```

批量生成见本目录 `audit.json` 的 `scores_99_24` / `scores_52292` 行；每行的 `score_record` 指向被复核的 `score-raw.json`。
