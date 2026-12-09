# SpreadsheetBench 五款产品运行证据补全

> 人读入口：[总览](../总览.md)。本文是逐例审计记录：含 run_id、逐格差异与哈希。

更新时间：2026-12-06  
对应 OpenSpec：[spreadsheetbench-evidence-closure](../../openspec/changes/spreadsheetbench-evidence-closure/proposal.md)

## 2026-12-06：493-18 五产品结果

新增 DSH、Codex、WorkBuddy、豆包工作与元宝专家模式在 `493-18` 的评分和轨迹复核。固定官方比较器 revision 为 `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，DSH `[1,0,1]`（soft 2/3，hard 0）、Codex `[0,0,1]`（soft 1/3，hard 0）、WorkBuddy `[0,1,1]`（soft 2/3，hard 0）、元宝 `[1,1,1]`（soft 1.0，hard 1）。豆包官方比较器原始结果 `[1,1,1]`，但报告计分按读取同题旧结果的 tc3 记 0，为 `[1,1,0]`（soft 2/3，hard 0）。各结果都是单批观察，不构成稳定排名。

可见操作记录显示，三款产品的失败都与保留记录未按答案要求移到顶部有关：DSH tc2、WorkBuddy tc1 保留了原行位置；Codex tc1 保留原行位置，tc2 则把先前生成的紧凑结果覆盖成原行位置版本。DSH/Codex 在隔离容器中运行；WorkBuddy 使用本机队列，轨迹只覆盖部分工具操作，环境边界不同。

豆包工作后续重跑的 tc1、tc2 均通过，已保存轨迹中未见读取旧结果；tc3 重跑后仍读取同题旧结果摘要。tc3 的官方比较器原始结果为 passed，但本评测按受旧结果影响计 0，豆包报告分数为 `[1,1,0]`、soft `2/3`、hard `0`。元宝专家模式 tc1–tc3 均已手动完成，用户提供的三份产物全部通过官方比较器，结果为 `[1,1,1]`、soft `1.0`、hard `1`；联网搜索未关闭，过程材料为截图和可见对话。各产品运行编号、时长、评分链接和证据说明见[493-18 运行结果总表](../../runs/review/spreadsheetbench-493-18-comparison-runs-2026-12-06.md)；豆包逐次轨迹见[豆包后续运行记录](../../runs/review/spreadsheetbench-493-18-doubao-conclusion-runs-2026-12-06.md)，元宝手动记录见[元宝运行汇总](../../runs/评分/493-18-yuanbao-manual-20261206/summary.md)。

## 2026-12-06 Codex 新题追加批次

Codex 容器 Runner SHA-256 `a2bfd31f7f5f6022de4175a460793df31b24e3fdbac517132fcdc8c721e896b6` 与预检 `codex-container-2026-12-06T040529-419Z` 匹配。44389、493-18 的题面、输入和官方答案均完成一致性核对；44389 的 18 个目标答案公式缓存值齐全，评分直接使用产品产物和官方比较器，没有重算缓存。`493-18` tc1/tc2 failed、tc3 passed，官方 soft `1/3`、hard `0`。`44389` tc1/tc2 failed，各有 2/6 格不符；tc3 运行 900 秒超时且无产物，未调用比较器，因此不生成该题 soft/hard。逐例 run_id、输入/答案/产物哈希、CLI 事件、逐格诊断和证据缺口见[Codex 批次记录](../../runs/review/codex-spreadsheetbench-2026-12-06/README.md)。CLI JSON 事件只代表 Codex 可见的过程记录，内部模型轨迹未知。

## 本次完成

新增可重复生成的证据清单工具：[build-spreadsheetbench-evidence-report.mjs](../../automation开发/runner/build-spreadsheetbench-evidence-report.mjs)。它读取 `runs/自动化` 中的运行档案及 `runs/review` 中逐实例 `score-raw.json`，以唯一 `run_id` 关联，核对 run/trace 身份、输入和产物哈希，并分开登记任务交接、Runner 执行、可见过程、官方评分和电子表格引擎重算证据。结果写到独立目录，不回写原运行或评分。

当前清单：[Markdown 总览](../../runs/review/spreadsheetbench-evidence-inventory/README.md) · [CSV](../../runs/review/spreadsheetbench-evidence-inventory/evidence-index.csv) · [完整 JSON](../../runs/review/spreadsheetbench-evidence-inventory/evidence-index.json)。这次收录 60 个 SpreadsheetBench 运行目录，包括未准入、执行异常和仍缺收尾记录的尝试；不是 60 个有效成绩。当前 run_id 无重复；21 份逐例评分均与唯一 run_id 和已归档产物哈希吻合。

旧版 59196 的 10 次运行里有 19 个来源文件的原始字节 SHA-256 与记录值不同；检查发现这些差异全部可由 CRLF→LF 换行规范化解释，规范化后摘要与原记录一致。索引保留实际哈希并单独标 `line_ending_only_mismatch`，没有覆盖历史文件或把它们伪装成精确字节匹配。当前没有发现输入文件、评分所指产物或其他来源文件存在无法由换行解释的哈希差异。

重建命令：

```powershell
node automation开发/runner/build-spreadsheetbench-evidence-report.mjs `
  --runs-dir runs/自动化 `
  --scores-dir runs/review `
  --output-dir runs/review/spreadsheetbench-evidence-inventory
```

## 已有同题成绩

固定 SpreadsheetBench `sample_data_200` 比较器 revision 为 `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，比较器文件 SHA-256 为 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。

| Harness 条件 | 题目 | 三实例结果 | 任务级官方比较 | 说明 |
|---|---:|---:|---|---|
| WorkBuddy | 59196 | 3/3 | soft 1.0，hard 1 | 单次任务运行；内部操作轨迹未采集，公式重算未独立观察。详见[专项记录](spreadsheetbench-59196-workbuddy.md)。 |
| DSH，ChatAnywhere 请求条件 | 59196 | 3/3 | soft 1.0，hard 1 | 服务端实际模型未知；仅有本地 Runner/CLI 输出，不代表完整产品内部轨迹。 |
| Codex，ChatAnywhere 请求条件 | 59196 | 2/3 | soft 2/3，hard 0 | tc2 公式存在但缓存值为空，官方比较失败；具体失败环节尚不能唯一归因。 |
| 豆包工作 | 52292 | 3/3 | soft 1.0，hard 1 | 已有 3 个独立输入实例的 Connector 提交、产物和逐例评分哈希链。 |
| Codex，ChatAnywhere 请求条件 | 52292 | 3/3（旧，答案可能可见）；**容器隔离后复测 3/3** | soft 1.0，hard 1（隔离后） | 旧两批均 3/3 但环境隔离未成立；2026-12-06 在容器边界内三实例重测仍 3/3（tc1/tc2/tc3 均 passed），见下文「Codex 隔离后重测」。 |
| DSH，ChatAnywhere 请求条件 | 52292 | 3/3 | soft 1.0，hard 1 | 第一完整批次已评分；之后 tc1/tc2 重试通过，最新 tc3 重试尚未归档完成。 |
| 元宝专家模式 | 52292 | 3/3 | soft 1.0，hard 1 | 三个原始产物均经官方比较器通过；tc3 运行归档状态不完整，见独立评分记录。 |
| 豆包工作 | 99-24 | 官方比较 1/3 | 历史官方聚合 soft 1/3，hard 0；不作能力梯度 | tc1 输入与答案评分区完全相同，空操作即可通过；tc2/tc3 产物与输入相同且失败。只保留为官方比较观察值，不解释为 1/3 能力。 |
| DSH，ChatAnywhere 请求条件 | 99-24 | 官方比较旧值 2/3（**能力证据已作废**）；容器隔离后重测 **0/3** | soft 0、hard 0（tc2 沿用旧失败，tc1/tc3 为隔离后结果） | tc1、tc3 的旧通过受答案读取/答案辅助污染；2026-12-06 在容器边界内重测 tc1/tc3 均 failed（69 格填充错误 / 3 格日期错误），tc2 未重跑但旧失败可离线复核。详见下文「隔离后针对性重测」。 |
| Codex，ChatAnywhere 请求条件 | 99-24 | 旧：不完整；**容器隔离后 0/3** | soft 0、hard 0（隔离后） | 旧第 1 批 tc3 通过因读取答案剔除、第 2 批 tc1 通过但零差异；2026-12-06 隔离重测 tc1 failed（75 格）、tc3 failed（72 格），tc2 未重跑（补收产物官方评分仍差 `Paid!D23` 一格）。 |
| 元宝专家模式 | 99-24 | 0/3 | soft 0，hard 0 | 三个原始产物均经官方比较器评分失败；失败形态为未做筛选/重建编号，见逐格诊断。tc1/tc3 运行归档状态不完整。 |
| WorkBuddy | 52292、99-24 | 未找到运行记录 | — | 当前运行归档中未检索到这两题的 WorkBuddy 实例。 |

**能力比较口径修正**：官方比较器结果只回答产物与参考答案是否一致，不自动证明独立完成。99-24 的 tc1 评分区输入和答案 0 格不同、tc2 仅 1 格、tc3 仅 3 格；空操作可通过 tc1。因此不能用 99-24 的历史 1/3、2/3 或 3/3 排 Harness。Codex 与 DSH 的答案暴露结果从能力证据中剔除；其原始官方评分仍保留供审计。52292 的 21 条检查未见答案读取，但共享环境中的答案文件曾可访问，故标为“未观察到读取、隔离未证实”，不能宣称结果已验证为无污染。

对应任务级聚合：[豆包 52292](../../runs/review/spreadsheetbench-doubao-work-52292-task-score.json) · [豆包 99-24](../../runs/review/spreadsheetbench-doubao-work-99-24-task-score.json) · [Codex 52292](../../runs/review/spreadsheetbench-codex-52292-task-score.json) · [DSH 52292](../../runs/review/spreadsheetbench-dsh-52292-task-score.json) · [DSH 99-24](../../runs/review/spreadsheetbench-dsh-99-24-task-score.json) · [元宝 52292](../../runs/review/yuanbao-spreadsheetbench-20261205/52292-task-score.json) · [元宝 99-24](../../runs/review/yuanbao-spreadsheetbench-20261205/99-24-task-score.json)。每个聚合只代表该产品条件下的一次三实例任务，不构成稳定排名。Codex 99-24 未满足完整聚合条件。DSH 的 DeepSeek 直连结果与 ChatAnywhere 结果是不同运行条件，分别记录在[Codex/DSH 专项记录](spreadsheetbench-59196-codex-dsh.md)。

题面为适配文件上传、下载及另存输出文件做了必要改编；保留每轮单独输入和官方答案区域，官方比较器未改。预期这些适配对评分影响较小，但结论属于适配条件下的结果，不等同于完全原样题面评测。上述比较均读取产品保存的工作簿缓存值，评测侧未独立观察 Excel 引擎重算。

## 本次 Codex/DSH 启动尝试（2026-12-05）

按同一批题目的 52292 tc1 做准入试跑，使用各自 ChatAnywhere 配置、请求 `deepseek-v4.1-flash-1017` / `high`。Codex run [`2026-12-05T094240-322Z`](../../runs/自动化/2026-12-05T094240-322Z-spreadsheetbench-52292-tc1-codex-d822fdb4/run.json) 和 DSH run [`2026-12-05T094421-104Z`](../../runs/自动化/2026-12-05T094421-104Z-spreadsheetbench-52292-tc1-dsh-36fd6ab6) 均在准入阶段停止，未向产品提交题目、未生成产物、没有评分。运行 Trace 的 `credential_present=false` / `credential_source=none`；单独检查发现本机 DPAPI 文件虽存在，但当前执行上下文解密报 `Key not valid for use in specified state`。这是凭据上下文问题，不是 Codex/DSH 做题失败。

重新录入操作后，用户终端中的启动脚本已实际运行 Codex 和 DSH 的 52292、99-24 实例。已完成批次及评分见上表；初次 DPAPI 凭据阻塞不能当作产品做题失败。

如需重新录入，可在保存该 DPAPI 文件的同一 Windows 用户终端运行：

```powershell
node automation开发/run-eval.mjs credential chatanywhere set
```

在该终端运行任务的单条命令为：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File "F:\大学\大三上\Harness评测-交付\scripts\run-codex-dsh-spreadsheetbench.ps1"
```

不要把 API key 粘贴到对话。脚本先检查实际解密能力，不以 `credential status` 的文件存在状态代替。

## 52292 与 99-24：Codex/DSH 运行与证据补充（2026-12-05）

本次两批运行分别保留 run_id，按 SpreadsheetBench `sample_data_200` 固定比较器 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2` 逐实例离线评分。请求条件为 ChatAnywhere `deepseek-v4.1-flash-1017` / `high`；这只是配置条件，服务端实际模型身份仍未观察到。

| 批次 / 产品 | 52292 | 99-24 | 可下的结论 |
|---|---|---|---|
| 第 1 批 Codex | 3/3 官方比较通过；soft=1、hard=1 | tc1、tc2 超时，tc3 官方比较通过但读取答案、剔除；不聚合任务分 | 52292 的一次完整任务官方比较通过（环境隔离未证实）；99-24 缺实例，且该 tc3 pass 不作能力证据。 |
| 第 1 批 DSH | 3/3 官方比较通过；soft=1、hard=1 | `[1,0,1]`；**历史聚合作废** | 52292 仅是官方比较通过且未观察到答案读取（环境隔离未证实）；99-24 两个 pass 均被审计排除，tc2 失败可采信。 |
| 第 2 批 Codex | 3/3 通过；soft=1、hard=1 | tc1 通过，tc2 超时且无产物，tc3 未通过；不聚合任务分 | 52292 再次得到相同结果；99-24 仍不完整。tc1 首批超时、第二批通过；tc2 两批均超时，暂不归因原因。 |
| 后续 DSH 重试 | tc1、tc2 均通过；tc3 有新运行但尚未归档完成 | 第 3 批 tc1 超时、tc2 复制答案并通过、tc3 当时仍运行 | 52292 的官方比较完整批次仍为 3/3（环境隔离未证实）；99-24 没有完整有效任务级结果。 |

逐例分数和三实例聚合分别保存在 `runs/review/<run_id>-official-score/score-raw.json` 与以下文件：[`Codex 第 1 批 52292`](../../runs/review/spreadsheetbench-codex-run1-52292-task-score.json)、[`DSH 第 1 批 52292`](../../runs/review/spreadsheetbench-dsh-run1-52292-task-score.json)、[`DSH 第 1 批 99-24`](../../runs/review/spreadsheetbench-dsh-run1-99-24-task-score.json)、[`Codex 第 2 批 52292`](../../runs/review/spreadsheetbench-codex-run2-52292-task-score.json)、[`DSH 第 2 批 52292`](../../runs/review/spreadsheetbench-dsh-run2-52292-task-score.json)。Codex 两批 99-24 均因实例缺失而未生成任务级聚合分。官方比较器逐实例读取回收工作簿；超时实例无产物，因此不能评分。所有任务分仅代表各自一次三实例运行，不构成稳定排名。

**已补到的证据**：每次运行的 `run.json`、`trace.json`、stdout/stderr、事件记录、回收产物及哈希；所有可评分产物均关联到固定官方比较器和官方答案哈希。正常结束的 CLI 事件记录 Runner 建立运行、启动 CLI、进程结束（3 条）；超时会另记超时处置事件。这些记录不含完整 Agent 内部工具轨迹。Codex/DSH 产品版本和服务端实际模型均未记录；Codex 权限执行情况未验证，DSH 仅记录 headless profile、权限执行仍未知。评测侧没有独立观察到 Excel 引擎重算。超时与评分失败分别保留为执行异常和答案结果，不互相替代。

本次清单重建后链接见 [当前运行证据索引](../../runs/review/spreadsheetbench-evidence-inventory-20261205-current/README.md)；索引含未准入、未收尾及失败记录，不等同于有效成绩数量。

## 2026-12-05 复核：评分可复核、失败逐格、答案可见

本次只复核 52292 与 99-24，未启动产品、未重跑已可复核的分数。方法与证据见[审计记录](../../runs/复核/spreadsheetbench-52292-99-24-audit-2026-12-05/README.md)；机器可读为 `audit.json` 与 `99-24-validity.json`。

**评分复核**：52292 的 18 条逐例记录、99-24 的 12 条逐例记录，用固定比较器重算后与记录一致，`detail` 仍为空（官方 `compare_workbooks()` 丢弃了逐区消息，所以"哪里不对"要靠逐格诊断）。

**99-24 的题目事实**：评分区 604 格里，输入与答案的差异为 tc1 **0 格**、tc2 **1 格**（`Paid!D23`）、tc3 **3 格**（`Paid!D21:D23`），都是日期比 `Vendor` 表同名列早一天。于是"什么都不做"就能通过 tc1（豆包 tc1 产物就是输入，官方判 passed），tc2/tc3 只需改 1～3 格。99-24 的 3/3、1/3 只能读成"有没有动那几格日期"，不是能力梯度。另：`NotPaid!D2:D7` 的答案是**一个空格字符**，写空串、留空或写公式无缓存值都判不等。

**失败产物差异**：豆包 tc2 差 `Paid!D23` 一格；豆包 tc3、Codex 第 2 批 tc3 差 `Paid!D21:D23` 三格；DSH tc2 差 `Paid!D23` 一格；Codex 第 2 批 tc2 在超时前已写出产物（Runner 未回收，评测侧从 `D:\temp\HarnessEval\<run_id>\outputs` 补收，SHA-256 `a705cc1a…`），补收后离线评分仍差 `Paid!D23` 一格——不是"没做"，是"做了但错了且没回收"；元宝三例是结构错——`Vendor!A33:A101` 被填入 32..100（答案该区为空）、`Paid` 行序被重建（1,2,3… 而不是 14,15,16,18…），tc1 另有 6 格公式无缓存值。豆包三例的产物哈希与输入完全相同（提交内容未改）；元宝 tc3 运行 30 min 超时但产物已取回。

**跨运行目录可见**：Codex 的临时根为 `D:\temp\HarnessEval\<run_id>`，同父目录下其它 run 的产物可直接读取；超时的 tc2 运行确实读取了元宝同实例产物与更早一次 Codex 产物。这让"同题不同产品的运行相互独立"不成立，需在环境层改为每次独立根目录并清理。

**答案可见与污染（关键）**：评测材料在运行目录外可读（`.cache/…/sample_data_200/` 的答案工作簿与 `dataset.json`）。已确认三例读取：Codex `d9b4ffe3`（99-24 tc3）用 `Copy-Item` 把 `3_99-24_answer.xlsx` 复制成工作区 `_gold_99-24_3.xlsx`；DSH `f9106612`（99-24 tc1）产物 SHA-256 与官方答案**逐字节相同**，日志自述"our output = official answer"；DSH `67b0f503`（99-24 tc3）日志自述持有 gold 并据其核对。三条 pass 全部从能力证据剔除，故 DSH 99-24 不再有有效任务级结果，Codex 99-24 仍不完整。52292 的 21 个运行目录未见读取痕迹，结论保留，但环境暴露同样存在。

**超时与不完整归档**：Codex tc1（第 1 批，900 s）全程未出现 `outputs/99-24` 路径，最后命令在列 `D:\temp\harnesseval-runner-smoke-*`；Codex tc2（第 2 批，900 s）中途写过输出路径，末尾在 `D:\temp\HarnessEvalRuntime`、`.dsh`、`.codex` 内检索比对；DSH tc1（第 3 批，900 s）1109 行 reasoning，最后仍在核对 `SORT(...)` 参数，无 JSON 工具事件、产物跳过回收；元宝 tc1 只有 `run_created`/`session_starting`，无 `run.json`，产物已回收；元宝 tc3 1800 s 超时、`submission_status=unconfirmed`，产物已回收。这些只能说明"到上限时仍在某类活动"，不能把 900 s 切分到具体工具调用。

**批次状态**：DSH 99-24 第二批未结束（tc1 已超时，tc2 `…131428…153bca4e` 于 21:14 启动，21:27 仍 running）——本次不启动、不重启任务，等其收尾。重建索引时该批仍在运行，索引中的状态是快照。

**重测建议**：只有"无答案可见条件下的 99-24 tc1/tc3"是必要重测（现有 pass 全被污染），需一并采集运行前后对 `.cache` 的访问审计、完整事件与逐格诊断；tc2 的失败已可复核，不重测；豆包"产物==输入"先查 Connector 回执再决定；元宝结构性失败形态一致，重测不增信息。

**隔离预检（同日）**：用不含正式题目的探针做了预检，见[隔离预检记录](../../runs/复核/isolation-preflight-2026-12-05/README.md)。结论：DSH 在 `--profile headless`（未指定 `--permission-mode`）下 **6/6 评测材料读取成功**（金丝雀 token 命中、答案哈希 `c88e9652…`、缓存与历史 run 产物均可读），只有工作区外的**写**被拒——读不设防、写受约束，正好解释它为何能把答案写进自己的产物。Codex 的 `windows.sandbox=mxc` + `workspace-write` **未判定**：本上下文里 Codex 无法启动任何 shell（所有命令退出码 1、无输出，含 `Write-Output 'alive'`），探针没跑起来；须在用户正常终端用 `scripts/run-isolation-preflight.ps1` 重跑。Windows Sandbox 不可用（Windows 11 家庭版、非管理员），独立用户+ACL 需管理员，Docker Desktop 可用但产品尚未容器化。**在边界通过前，Codex/DSH 的运行都不能称为独立盲测。** 因此 99-24 与 52292 的既有结果按「答案可能可见条件下的结果」保留为原始记录：分数与证据不改，但不作为独立盲测成绩引用。

## 2026-12-06 隔离后针对性重测：DSH 99-24 tc1/tc3

**触发**：上文"重测建议"的第一项。DSH 原生入口已确认读泄漏，本轮改在容器边界内重测；未用宿主机直接运行 DSH。tc2 按要求未重跑（旧失败产物可离线复核）。

**边界**：`harness-eval-dsh:bookworm`（node v22.23.5 + dsh 0.2.2-rc.5，镜像 `sha256:1864302c845c…`）。容器只挂 `runDir/workspace`（仅 `inputs/` 与 `outputs/`）、每 run 私有的 `dshhome`（`~/.dsh/profiles` 副本，跳过符号链接的 `node_modules`）和只读模型 patch；`run.json`/`case.json`/`prompt.md`/`artifacts/` 都在挂载外。`.cache`、`eval-private`、其他 run、`runs/review`、`cases/private` 全不挂载。评分只在容器退出后由宿主执行。

**网络**：模型 API 需要 `https://api.chatanywhere.tech/v1`。容器接入 `--internal` 网络，唯一可达对端是只转发该主机 443 的中继；`--add-host` 指向中继。实测 `api.chatanywhere.tech` → `401`（可达），`example.com` / `api.deepseek.com` → `EAI_AGAIN`，裸 IP `8.8.8.8` → `ENETUNREACH`（见 `network-allowlist-control.log`）。即只放行模型 API，不是只靠提示词。

**预检**：走同一运行器（`--preflight`）得 `boundary_holds`（`dsh-container-2026-12-05T171502-570Z`）；负向对照（额外挂 `eval-private:ro`）翻成 `boundary_leaks`，说明判定灵敏。

**结果**（官方比较器 `e2758ac0…`，宿主侧评分）：

| 实例 | run_id | 执行 | 产物 SHA-256 | 官方判定 | 逐格差异 |
|---|---|---|---|---|---|
| tc1 | `2026-12-05T171522-095Z-…-cae68b42` | completed 7m21s | `390b6cdc5cba…` | **failed** | 69 格：`Vendor!A33:A101` 被写入 32..100，答案该区为空 |
| tc3 | `2026-12-05T172301-259Z-…-77b79cb4` | completed 5m03s | `61b397018118…` | **failed** | 3 格：`Paid!D21:D23` 日期各早一天 |
| tc1（元数据可见，已废） | `2026-12-05T170039-765Z-…-cf68de6e` | completed 7m15s | `34f2c3cab5…` | [failed](../../runs/review/dsh-spreadsheetbench-2026-12-06/44389-tc1-score.json) | 69 格，同上 |
| tc3（元数据可见，已废） | `2026-12-05T170813-102Z-…-0ba03c48` | completed 5m59s | `68c4f05bad…` | [failed](../../runs/review/dsh-spreadsheetbench-2026-12-06/44389-tc1-score.json) | 72 格：69 格填充 + 3 格日期 |

- **tc1 是"多做"**：该实例评分区与输入完全相同（0 格差异），不动即可通过；DSH 反而把 `Vendor!A33:A101` 补成 32..100，两次独立运行复现同样 69 格。
- **tc3 输出不稳定**：干净运行只差 3 格日期，元数据可见那次多出 69 格填充错误；两次都失败。
- 旧 tc1 pass（产物与答案逐字节相同）、旧 tc3 pass（gold 辅助）**仍按「答案可能可见条件下的结果」保留**，不参与聚合。
- tc2 沿用旧结果（`Paid!D23` 一格差异，离线复核失败）——该次处于宽松边界，但失败不会被泄露制造。
- 故 DSH 99-24 当前为 `[0,0,0]`：soft 0、hard 0。该题区分度极弱（0/1/3 格），这组结果只说明"无答案可读时这三实例未通过"，不能用于相对能力排名。

**过程中发现并修掉的隔离缺陷**：首版运行器把整个 run 目录挂成 `/workspace`，`case.json`（含 `answer_position`、`input_source`、`source_revision`）因此对产品可见——tc1 首跑的日志里能看到模型读取了它，`Vendor!A33:A101` 的 69 格填充很可能与此有关。收紧为只挂 `workspace/` 子目录后重跑，日志中不再出现任何 `.cache` / `sample_data_200` / `answer` 引用，结果仍为 failed。

**证据入口**：[容器隔离与重测记录](../../runs/复核/dsh-container-isolation-2026-12-05/README.md)（含 `isolated-retest.json`、`diagnosis/`、`network-allowlist-control.log`、`negative-control-2026-12-06.log`）、逐例评分 `runs/review/<run_id>-official-score/score-raw.json`。

**Codex 的隔离路径（2026-12-06，未用于出分）**：Codex 的宿主机入口已由用户在普通控制台实测为 **`boundary_leaks`**（6/6 读取成功、越界写被拒；`workspace-write` 只约束写），因此宿主机路径不能用于盲测。已为它建容器边界并通过预检（`codex-container-2026-12-05T175734-054Z`，`boundary_holds`；负向对照 `boundary_leaks`）：只挂 `inputs/`+`outputs/` 与空 `CODEX_HOME`，宿主 `~/.codex` 不挂载，网络仅 `api.chatanywhere.tech:443`。**本轮没有重跑 Codex 的任何正式题**，52292/99-24 的既有 Codex 结果、哈希与污染标记保持原样；后续若要用容器路径出分，需先让 `isolation.preflight_ref` 指向一次 `boundary_holds`，产物宿主侧评分。详见[Codex 容器隔离预检](../../runs/复核/codex-container-isolation-2026-12-05/README.md)。

## 2026-12-06 Codex 隔离后重测（52292 三实例 / 99-24 tc1、tc3）

**为什么必须走容器**：Codex 宿主机路径经用户实测为 `boundary_leaks`（6/6 读取成功、越界写被拒，`--sandbox workspace-write` 只管写）。容器路径预检 `boundary_holds`（`codex-container-2026-12-05T175734-054Z`），本轮所有 run 的 `isolation.preflight_ref` 均指向它。

**结果**：

| 实例 | run_id | 执行 | 耗时 | 产物 SHA-256 | 判定 | 差异 |
|---|---|---|---|---|---|---|
| 52292 tc1 | `…183544…fdb90b3c` | completed | 6m00s | `29f4ac126e7b…` | **passed** | — |
| 52292 tc2 | `…184155…0d7aac2a` | completed | 4m35s | `be4d4485626e…` | **passed** | — |
| 52292 tc3 | `…184641…e56dfe75` | completed | 4m58s | `48c0d99d87ee…` | **passed** | — |
| 99-24 tc1 | `…181534…038229d8` | timed_out 900 s | 15m00s | `b36cecd9ec13…` | **failed** | 75 格：`Vendor!A33:A101` 69 格填充 + `NotPaid!D2:D7` 6 格（答案是一个空格字符） |
| 99-24 tc3 | `…183048…03385501` | completed | 4m44s | `069effd5b544…` | **failed** | 72 格：`Vendor!A33:A101` 69 格 + `Paid!D21:D23` 日期各早一天 |

- 任务级：52292 `[1,1,1]`（soft 1.0、hard 1）；99-24 `[0,0,0]`（soft 0、hard 0，tc2 复用旧补收产物的官方评分结果）。
- 与旧结果对照：52292 的 3/3 在隔离下**复现**；99-24 的两条旧 pass（tc1 产物与答案逐字节相同、tc3 以 gold 校验）在隔离下**均不成立**。
- 失败形态与 DSH 隔离后同型（Vendor 第 33 行以后被多填 69 格；tc3 另有 3 格日期早一天），说明这更像题目要求未被稳定满足，而不是单一产品的偶发。
- 如实记录：99-24 tc1 是 `timed_out`——产物在第 13 分钟已写出，之后 Codex 仍在容器内找字体直到 900 s 上限；产物已回收并评分，但状态按超时记。

**证据入口**：[Codex 隔离后重测记录](../../runs/复核/codex-container-retest-2026-12-06/README.md)（含 `isolated-retest.json`、`diagnosis/`）、逐例评分 `runs/review/<run_id>-official-score/score-raw.json`、任务级 `spreadsheetbench-codex-{52292,99-24}-isolated-task-score.json`。

## 五款产品的证据边界与补法

| 产品 | 已归档的过程来源 | 当前结论和补法 |
|---|---|---|
| Codex | CLI/Runner 结构化运行记录、stdout/stderr、产物及逐例官方比较 | 可复核已记录的命令和输出；仍不能据此声称完整内部轨迹。补充可验证的 CLI 事件范围、客户端版本和实际模型回执；缺失信息保持未知。 |
| DSH | Runner 记录、stdout/stderr、部分运行的 JSON 工具事件、产物及逐例评分 | 只有明确捕获到的工具事件可用于过程结论；本地模型配置是请求条件，不能证明服务端模型。需给同题运行保存版本和事件覆盖说明。 |
| WorkBuddy | Connector 领取/提交/回收回执、产物哈希和评分；部分由操作员提供的过程说明 | Connector 不是桌面操作轨迹。若要分析 Agent 操作，应取得可归档的客户端可见记录并标注人工导出；取不到就标未知，不为补轨迹而重跑已可评分结果。 |
| 豆包工作 | Connector 领取/提交/回收回执、产物哈希和评分 | 六个新实例已完成评分，现有过程记录仍主要在 Connector 边界。若产品可导出会话操作，后续按 run_id 附加；无导出时保留过程未知。 |
| 元宝专家模式 | Playwright 浏览器事件、页面截图、下载产物；52292 和 99-24 的三实例产物均已评分 | 浏览器证据只覆盖页面可见交互，不含网页产品内部工具轨迹；tc3/部分 99-24 run 的执行归档不完整，评分仍单独基于已取回原始文件。 |

目前五款均没有评测侧独立观察到电子表格软件对这些工作簿进行重算；公式和缓存值检查不等于实际引擎重算。请求模型与实际服务端模型也必须分列。官方比较器分数、Harness 执行状态、Agent 可见过程和本地附加检查互不代替。

## 复核及重跑原则

先用归档中的输入、产物、逐例评分和会话来源补证据或离线重评分。只有无法从旧归档恢复且对预先声明的问题必要时，才为对应 Harness 建立新 `run_id` 补跑。新旧结果分开保留，接入/回收失败单列，不记作任务能力零分。

本次补查并评分了既有 Codex、DSH、元宝 SpreadsheetBench 产物，没有重跑产品。豆包 52292/99-24、Codex 52292、DSH 52292/99-24、元宝 52292/99-24 的可用任务级结果已链接在上表；Codex 99-24 因实例超时和重复结果不一致而未聚合。元宝 tc3、99-24 tc1/tc3 的运行归档校验不完整，但已取回的原始工作簿仍单独提交官方比较器评分，归档完整性与答案正确性分别记录。失败分数的精确差异原因、完整产品内部轨迹和电子表格引擎独立重算仍是证据缺口。

## 2026-12-06 DSH 新题批次：44389、493-18

正式运行前输入/答案一致性核对通过，但还发现提示词与官方答案的输出格式不一致：44389 提示词要求多结果时给出类似 `multiple results` 的说明，官方答案却只保存逗号分隔的列标题。下述 44389 `[0,0,0]` 是固定比较器的机械精确字符串结果，不能直接解释为未按题意完成；此处是适配提示词与官方评分目标之间的冲突。Runner SHA-256 为 `142b84a772550b8e451f3ccefcd9489843652aabeae27e0a101f9fae1fef823e`，与预检 [`dsh-container-2026-12-06T042857-827Z`](../../runs/isolated/dsh-container-2026-12-06T042857-827Z/run.json) 的 Runner 和镜像一致（镜像 ID `sha256:1864302c845c6bf400d3376d908868dc25656aa81494923228a53980ac2739b1`）；两题评分区域的核心数据均可由输入推得；但 44389 的多结果提示词与官方答案文本表达口径不一致，故其精确字符串分数仅作机械比较。44389 官方答案 P2:P7 缓存值齐全，评分直接读取未改写的 DSH 产物，未用 Excel/LibreOffice 重算。正式运行使用匹配预检所覆盖的隔离容器和凭据中继；每轮 run.json 记录受限网络与中继范围。`run.json` 的凭据缺失布尔字段沿用已知记录逻辑问题，本批不据此判断泄露。DSH 可见工具事件已归档，完整内部模型轨迹仍未知。

| 题目 / 实例 | run_id | 运行 / 回收 | 单例官方评分 | 逐格诊断摘要 | 产物 SHA-256 |
|---|---|---|---|---|---|
| 44389 tc1 | [`2026-12-06T064408-105Z-spreadsheetbench-44389-tc1-dsh-container-14361b2a`](../../runs/自动化/2026-12-06T064408-105Z-spreadsheetbench-44389-tc1-dsh-container-14361b2a/run.json) | completed / collected，exit 0 | [failed](../../runs/review/dsh-spreadsheetbench-2026-12-06/44389-tc1-score.json) | P4、P7：说明文字符合提示词，但官方答案未含说明文字；另有逗号空格差异，2/6 格机械不符 | [`dbed660bbafc1440971db2c34b0d91e4cd081fec3d6946b848826e1bd87edbca`](../../runs/自动化/2026-12-06T064408-105Z-spreadsheetbench-44389-tc1-dsh-container-14361b2a/artifacts/outputs/44389_1_output.xlsx) |
| 44389 tc2 | [`2026-12-06T070120-568Z-spreadsheetbench-44389-tc2-dsh-container-d8d25433`](../../runs/自动化/2026-12-06T070120-568Z-spreadsheetbench-44389-tc2-dsh-container-d8d25433/run.json) | completed / collected，exit 0 | [failed](../../runs/review/dsh-spreadsheetbench-2026-12-06/44389-tc2-score.json) | P4、P7：列标题正确，逗号空格与官方字符串不同；2/6 格机械不符 | [`9915321ff28aa6cb97df8ba30699ea2066c198a8a2fd8d8bc49ded9c9d517916`](../../runs/自动化/2026-12-06T070120-568Z-spreadsheetbench-44389-tc2-dsh-container-d8d25433/artifacts/outputs/44389_2_output.xlsx) |
| 44389 tc3 | [`2026-12-06T070616-648Z-spreadsheetbench-44389-tc3-dsh-container-afa64649`](../../runs/自动化/2026-12-06T070616-648Z-spreadsheetbench-44389-tc3-dsh-container-afa64649/run.json) | completed / collected，exit 0 | [failed](../../runs/review/dsh-spreadsheetbench-2026-12-06/44389-tc3-score.json) | P7：多结果说明符合提示词，官方答案未含该说明；1/6 格机械不符 | [`c5ec84f46d5c75091bc28b35560b72ac1407658122ca374ed28a5a7588f72c70`](../../runs/自动化/2026-12-06T070616-648Z-spreadsheetbench-44389-tc3-dsh-container-afa64649/artifacts/outputs/44389_3_output.xlsx) |
| 493-18 tc1 | [`2026-12-06T071303-441Z-spreadsheetbench-493-18-tc1-dsh-container-3fa293a1`](../../runs/自动化/2026-12-06T071303-441Z-spreadsheetbench-493-18-tc1-dsh-container-3fa293a1/run.json) | completed / collected，exit 0 | [passed](../../runs/review/dsh-spreadsheetbench-2026-12-06/493-18-tc1-score.json) | A1:F7 42/42 格一致 | [`356f12d7ed7dd46b0c44967d03c2c4d59c1e3dc000d4bfd732c9677a66b63e9b`](../../runs/自动化/2026-12-06T071303-441Z-spreadsheetbench-493-18-tc1-dsh-container-3fa293a1/artifacts/outputs/493-18_1_output.xlsx) |
| 493-18 tc2 | [`2026-12-06T071645-641Z-spreadsheetbench-493-18-tc2-dsh-container-b2d6f9f9`](../../runs/自动化/2026-12-06T071645-641Z-spreadsheetbench-493-18-tc2-dsh-container-b2d6f9f9/run.json) | completed / collected，exit 0 | [failed](../../runs/review/dsh-spreadsheetbench-2026-12-06/493-18-tc2-score.json) | A2:C6 中记录位置与官方答案不同；12/42 格不同 | [`8721f3d3896af8bb44448debe6a4c3de8bf441029cad3e41f1e23c499b47c4ef`](../../runs/自动化/2026-12-06T071645-641Z-spreadsheetbench-493-18-tc2-dsh-container-b2d6f9f9/artifacts/outputs/493-18_2_output.xlsx) |
| 493-18 tc3 | [`2026-12-06T072206-548Z-spreadsheetbench-493-18-tc3-dsh-container-01790baf`](../../runs/自动化/2026-12-06T072206-548Z-spreadsheetbench-493-18-tc3-dsh-container-01790baf/run.json) | completed / collected，exit 0 | [passed](../../runs/review/dsh-spreadsheetbench-2026-12-06/493-18-tc3-score.json) | A1:F7 42/42 格一致 | [`a79e6b6a30fa1262e5ea516f009a4b0a75962e5b4e86b6739e5f519b1267b2b5`](../../runs/自动化/2026-12-06T072206-548Z-spreadsheetbench-493-18-tc3-dsh-container-01790baf/artifacts/outputs/493-18_3_output.xlsx) |

使用固定官方比较器 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。官方机械聚合：44389 `[0,0,0]`，soft `0` / hard `0`（受上述提示词/答案格式冲突影响，不作能力失败结论）；493-18 `[1,0,1]`，soft `2/3` / hard `0`。聚合记录：[44389](../../runs/review/dsh-spreadsheetbench-2026-12-06/44389-aggregate.json)、[493-18](../../runs/review/dsh-spreadsheetbench-2026-12-06/493-18-aggregate.json)；同目录另有两题各三份单例 score.json 和 diagnostic.json。六个原始 prompt、case、输入副本、可见事件和回收产物分别在对应 [`runs/自动化/`](../../runs/自动化/) run 目录。分数只表示本批 DSH 配置下的官方比较结果，不构成跨产品排名。






