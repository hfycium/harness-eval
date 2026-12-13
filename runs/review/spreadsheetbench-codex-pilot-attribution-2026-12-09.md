# SpreadsheetBench 候选题 Codex 试跑结果与归因

整理日期：2026-12-09  
固定数据：`SpreadsheetBench/sample_data_200`，revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`  
官方比较器：`public/spreadsheetbench/evaluation/evaluation.py`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`

## 结论摘要

- 已有 Codex 试跑覆盖 9 道新增候选题、27 个单例：**23 个官方单例通过，4 个失败**。失败是 `177-6` 三例和 `565-19 tc1`。没有把单例通过率折算成任务级 benchmark 分数或正式排名。
- `177-6` 的失败是提示要求空月写 `0`、官方答案却留空；三例输出在其余评分单元格均与答案一致。它不能作为能力失败，须先统一提示与答案口径。
- `565-19 tc1` 使用旧提示，未规定数据起始行。输出数据从 D1 开始，官方比较区从 D2 开始，因而整体错位；Codex 最终消息声称 D1:E1 是表头，但回收工作簿显示那里是 Copenhagen / John。
- `160-6 tc2/tc3` 的内容评分都通过，问题在自动回收：输出文件名保留字面量 `${i}`，Runner 按实例固定名查找时标为 missing。原始文件仍在 run workspace，并由评测侧直接评分通过。
- 初选的简单题（115-31、160-6、239-25、269-43、458-24、469-9）全部 3/3 通过，说明它们对 Codex 是天花板题。不能仅凭此断定五款产品都会满分，但不宜把它们当主要区分题。
- 后续完成的 `283-7` 也是 3/3 通过。逐值检查发现 tc1/tc3 有少量浮点序列化尾差，官方比较器按两位小数归一化，因此分数通过。继续保留为矩阵展开候选；Codex 试跑满分不证明五款产品都会满分，也没有证明其跨产品区分度。
- `493-18` 沿用 2026-12-06 五产品历史正式结果，本次未重跑。其他只做过静态候选/校准审查的题没有 Codex 试跑结果；本次没有发现仍在运行的实例。

## 运行边界、模型条件与证据限制

前 21 次（115-31 至 565-19）均使用 Codex CLI / 容器镜像 `0.172.0`，通过 ChatAnywhere Responses API 请求 `deepseek-v4.1-flash-1017`、reasoning `high`。服务端实际模型身份为 **unknown**。运行记录含单例耗时、可见 token 用量和 `command_execution` 数；旧汇总表见 [八题选题记录的逐例耗时、token 与工具数](spreadsheetbench-eight-task-selection-20261208/README.md#今天-codex-pilot-实例结果)。

这 21 次有 `run.json`、`trace.json`、`events.jsonl`、stdout/stderr 和回收产物。记录显示每次只挂载该 run 的 workspace（输入和输出）与空的 per-run `CODEX_HOME`；答案和评分器留在评测侧；容器网络只通向 ChatAnywhere relay。预检引用 `codex-container-2026-12-08T065005-266Z`，状态 `boundary_holds`。事件中未发现读取 `eval-private/answers`、评分 JSON 或旧 run 目录的命令证据；每例仍只代表可见 CLI 事件，Codex 内部推理不可见，不能由此证明不存在任何隐含先验。

后 6 次（177-6、283-7）由 [区分度试跑启动脚本](../isolated/spreadsheetbench-discrimination-pilot-20261208/launch-discrimination-pilots.ps1) 调用既有的 ChatAnywhere SSH 容器 Runner。随后按评分 JSON 中的 run ID 从工作站找回六例 `run.json`、`trace.json`、`events.jsonl`、stdout/stderr，放在补充试跑目录的 `results/run-records/<run_id>/`。六例运行记录均显示退出码 0、产物 `collected`，provider 为 ChatAnywhere，请求 `deepseek-v4.1-flash-1017` / high；`preflight_ref` 均为 `codex-container-2026-12-08T065005-266Z`，network 为 restricted，allowlist 为 ChatAnywhere relay，evaluator material 未挂载。六例事件中没有读取答案路径、评分 JSON 或旧 run 的可见命令证据。所有记录的 `internal_trace_available=false`，这里只能分析可见 CLI 命令和产物，不能还原内部推理；服务端实际模型身份仍为 unknown。

官方单例状态只比较该实例 `case.json` 指定区域，不是完整任务的 soft/hard 分数，也不保证评分区外的所有格式和内容均完美。除 177-6 与 283-7 的补充 OOXML 值核查外，本汇总以官方原始单例评分、事件和既有逐格复核为准。所有结果均是选题/流程试跑，**不并入五款产品正式成绩**。

## 逐题、逐实例

### 115-31 — 跨表提取括号内州代码并去除括号

结论：**可作基础对照候选；不承担主要区分任务。**题面与三例答案/评分范围一致，校准为答案自比通过、原输入空跑失败、单格错误失败。任务只需从 `CS` 提取到 `S` 并清理括号；Codex 三例均正确完成。

| 实例 | 官方单例结果与产物质量 | 逐例证据 |
|---|---|---|
| tc1 | **passed**。`S!B2:B8` 为 `KA, TN, UP, DL, BR, HR, TS`；`CS` 保持不变。自动回收成功，102.6 秒。 | [评分](candidate-pilot-20261208/scores/115-31-tc1-score.json) · [运行记录](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T065058-122Z-spreadsheetbench-115-31-tc1-codex-container-932eb43f/run.json) · [事件](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T065058-122Z-spreadsheetbench-115-31-tc1-codex-container-932eb43f/events.jsonl) · [产物](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T065058-122Z-spreadsheetbench-115-31-tc1-codex-container-932eb43f/artifacts/outputs/115-31_1_output.xlsx) |
| tc2 | **passed**。`S!B2:B8` 为 `TS, TN, UP, DL, BR, HR, TS`；没有改动 `CS`。自动回收成功，208.1 秒。 | [评分](candidate-pilot-20261208/scores/115-31-tc2-score.json) · [运行记录与事件](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T065350-344Z-spreadsheetbench-115-31-tc2-codex-container-6da64494/run.json) · [产物](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T065350-344Z-spreadsheetbench-115-31-tc2-codex-container-6da64494/artifacts/outputs/115-31_2_output.xlsx) |
| tc3 | **passed**。`S!B2:B8` 为 `TS, KA, HR, DL, BR, HR, TS`；`CS` 保持不变。自动回收成功，120.9 秒。 | [评分](candidate-pilot-20261208/scores/115-31-tc3-score.json) · [运行记录与事件](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T065801-176Z-spreadsheetbench-115-31-tc3-codex-container-2048c6a9/run.json) · [产物](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T065801-176Z-spreadsheetbench-115-31-tc3-codex-container-2048c6a9/artifacts/outputs/115-31_3_output.xlsx) |

### 160-6 — 删除 SH 表空白行并上移记录

结论：**待修订回收文件名后，可作基础候选；不承担主要区分任务。**题目要求修改工作簿，三例评分区都与答案一致。提示中的逐例文件名模板没有被替换成具体实例名，影响自动回收但没有影响内容分。

| 实例 | 官方单例结果与产物质量 | 逐例证据 |
|---|---|---|
| tc1 | **passed**。原第 12–14 行上移至第 6–8 行；评分区 `SH!A6:L11` 与答案一致。自动回收成功，194.3 秒。 | [评分](candidate-pilot-20261208/scores/160-6-tc1-score.json) · [运行记录与事件](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T070029-797Z-spreadsheetbench-160-6-tc1-codex-container-e55b568e/run.json) · [产物](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T070029-797Z-spreadsheetbench-160-6-tc1-codex-container-e55b568e/artifacts/outputs/160-6_1_output.xlsx) |
| tc2 | **passed**。内容评分一致；`SH!A6:A8` 为 `KL73992, KL73993, A`，A9:L11 为空。Codex 写出 `160-6_${i}_output.xlsx`；Runner 预期 `160-6_2_output.xlsx`，所以 `collection_status=missing`。评测侧找到原始文件后直接评分通过。160.5 秒。 | [评分](candidate-pilot-20261208/scores/160-6-tc2-score.json) · [run.json（含 missing）](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T070409-930Z-spreadsheetbench-160-6-tc2-codex-container-11bef737/run.json) · [实际命名产物](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T070409-930Z-spreadsheetbench-160-6-tc2-codex-container-11bef737/workspace/outputs/160-6_${i}_output.xlsx) |
| tc3 | **passed**。原第 12–14 行上移到第 6–8 行，`SH!A6:A8` 为 `KL73992, KL73993, A`；`A9:L11` 为空。原始产物同样名为 `160-6_${i}_output.xlsx`，自动回收 missing，评测侧直接评分通过。176.6 秒。 | [评分](candidate-pilot-20261208/scores/160-6-tc3-score.json) · [run.json（含 missing）](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T070858-673Z-spreadsheetbench-160-6-tc3-codex-container-a1cec9bd/run.json) · [实际命名产物](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/2026-12-08T070858-673Z-spreadsheetbench-160-6-tc3-codex-container-a1cec9bd/workspace/outputs/160-6_${i}_output.xlsx) |

### 239-25 — 删除 M 列值小于等于 90 的记录

结论：**不推荐作为正式核心题。**题意、输入、答案和校准范围清楚，三例都正确删行；但操作是单列阈值筛选，Codex 3/3 满分，难以承担区分任务。

| 实例 | 官方单例结果与产物质量 | 逐例证据 |
|---|---|---|
| tc1 | **passed**。保留 ageing `244`、`140`，满足阈值；表头与表结构保留。164.0 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/239-25-tc1-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc1/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc1/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc1/artifacts/outputs/239-25_1_output.xlsx) |
| tc2 | **passed**。保留 `244`、`140`、`91`，删除六条 `<=90` 记录；输入未覆盖。140.9 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/239-25-tc2-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc2/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc2/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc2/artifacts/outputs/239-25_2_output.xlsx) |
| tc3 | **passed**。删除四条 ageing `85` 记录，剩余五条数据、表头和表格结构保留。115.6 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/239-25-tc3-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc3/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc3/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/239-25/tc3/artifacts/outputs/239-25_3_output.xlsx) |

### 269-43 — I 非空且 H 为空时删除整行

结论：**可作基础候选，不推荐作为主力区分题。**提示与答案对应明确，三例校准可靠；Codex 均删除原第 4、7 行，留下五行，未发现评分区内容差异。任务操作仍较直接。

| 实例 | 官方单例结果与产物质量 | 逐例证据 |
|---|---|---|
| tc1 | **passed**。删除原第 4、7 行，其余五行保留。190.5 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/269-43-tc1-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc1/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc1/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc1/artifacts/outputs/269-43_1_output.xlsx) |
| tc2 | **passed**。按 H/I 条件删除两行；其余五行姓名、日期和值保留。167.0 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/269-43-tc2-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc2/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc2/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc2/artifacts/outputs/269-43_2_output.xlsx) |
| tc3 | **passed**。删除原第 4、7 行；其余五行完整保留。Codex 还在最终回复附带了 VBA 宏，但文件交付和官方评分均正确。155.4 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/269-43-tc3-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc3/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc3/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/269-43/tc3/artifacts/outputs/269-43_3_output.xlsx) |

### 458-24 — F 列截取首个 `/` 与首个 `mm` 之间的文本

结论：**不推荐作为正式核心题。**题面规则明确，非匹配值应保留；Codex 三例均只按规则清理目标列，评分范围正确。单列字符串截取过于直接，3/3 满分不支持把它视为区分题。

| 实例 | 官方单例结果与产物质量 | 逐例证据 |
|---|---|---|
| tc1 | **passed**。七个匹配单元格改为首个 `/` 后、首个 `mm` 前的内容；无 slash 的 F5 保持不变。130.4 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/458-24-tc1-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc1/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc1/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc1/artifacts/outputs/458-24_1_output.xlsx) |
| tc2 | **passed**。按首个 `/` 和 `mm` 边界处理，非匹配描述保留，输入未覆盖。145.0 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/458-24-tc2-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc2/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc2/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc2/artifacts/outputs/458-24_2_output.xlsx) |
| tc3 | **passed**。处理至第 11 行，匹配项截取正确、非匹配项不变。130.5 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/458-24-tc3-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc3/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc3/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/458-24/tc3/artifacts/outputs/458-24_3_output.xlsx) |

### 469-9 — 把 C 列正数写入 H，负数绝对值写入 I

结论：**基础候补，不推荐作为主力区分题。**题面与输出结构清楚，三例均建立 Debits/Credits 两列，只在对应方向填值、另一侧留空，官方范围通过。操作简单；官方比较器会将数字四舍五入到两位小数，极小浮点尾差不会反映到分数。

| 实例 | 官方单例结果与产物质量 | 逐例证据 |
|---|---|---|
| tc1 | **passed**。H/I 标题正确，正数写 H，负数绝对值写 I，对侧留空。132.8 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/469-9-tc1-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc1/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc1/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc1/artifacts/outputs/469-9_1_output.xlsx) |
| tc2 | **passed**。正负金额分列，标题、绝对值和对侧空白均符合参考范围。117.0 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/469-9-tc2-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc2/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc2/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc2/artifacts/outputs/469-9_2_output.xlsx) |
| tc3 | **passed**。H1/I1 标题正确，正负值按方向分列，未覆盖输入。179.5 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/469-9-tc3-score.json) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc3/run.json) · [事件](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc3/events.jsonl) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/469-9/tc3/artifacts/outputs/469-9_3_output.xlsx) |

### 565-19 — 找出含 John 的组并按原顺序复制整组记录

结论：**待修订共同提示并重试。**题目逻辑本身可理解，tc2/tc3 输出与官方范围一致；旧交付提示没有明确 D:E 的起始行，tc1 因从 D1 开始而失分。这个失败首先归因于文件交付契约缺口，不宜解释成分组能力不足。

| 实例 | 官方单例结果与产物质量 | 逐例证据 |
|---|---|---|
| tc1 | **failed**。Codex 找到 Copenhagen、Berlin、New York 的六条源记录，内容和次序正确，但第一条从 D1 开始，导致评分区 D2:E12 整体上移。产物 D1:E1 是 `Copenhagen / John`，不是表头；Codex 最终消息却称表头写在 D1:E1。124.7 秒，产物正常回收。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/565-19-tc1-score.json) · [旧提示](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/565-19/tc1/prompt.md) · [事件/可见命令及最终消息](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/565-19/tc1/events.jsonl) · [run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/565-19/tc1/run.json) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/565-19/tc1/artifacts/outputs/565-19_1_output.xlsx) |
| tc2 | **passed**。按原顺序输出包含 John 的 Copenhagen、Berlin、New York、Cairo 全组记录；评分区正确，产物已回收。190.9 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/565-19-tc2-score.json) · [提示、事件、run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/565-19/tc2/) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/565-19/tc2/artifacts/outputs/565-19_2_output.xlsx) |
| tc3 | **passed**。找到 Copenhagen、Berlin、Rio、Cairo 组共 11 条记录，保持原顺序并通过 D2:E12 评分。130.5 秒。 | [评分](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/565-19-tc3-score.json) · [提示、事件、run.json](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/565-19/tc3/) · [产物](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/results/565-19/tc3/artifacts/outputs/565-19_3_output.xlsx) |

修订提示应统一写明保留 D1:E1 的 City / Name 标题、所有数据从 D2 开始，并要求提交修改后的工作簿。旧 tc1 失败原样保留；若要用 Codex 重新验证，需开新 run，不覆盖旧产物。

### 177-6 — 按组合键分组，保留元数据并汇总月份

结论：**待修订题面/答案口径后再判断。**本轮 staging 提示明确要求每个没有数值的月份写 `0`，但官方答案在对应位置留空。官方 scorer 对空白与 0 判为不同，因此三例均 failed；归因是提示/答案冲突。

逐格对照所得差异全部是“参考答案空白、产物为 0”，没有其他单元格差异：

- tc1：`K3, L5, Q3, R5`（4 格）。
- tc2：`K3, L5, Q3, R5`（4 格）。
- tc3：`I7, I8, J7, J8, K3, K7, K8, L5, L7, L8, N7, N8, O7, O8, P7, P8, Q3, Q7, Q8, R5, R7, R8`（22 格）。

| 实例 | 官方单例结果与产物差异 | 逐例证据 |
|---|---|---|
| tc1 | **failed**。A:H 首个非空元数据和 I:R 汇总值与答案一致；四个无数值月份产物为 0、答案为空。退出码 0，214.6 秒，38 个可见命令；token input/cached/output/reasoning=`466694/430464/20901/8952`。 | [评分](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/scores/177-6-tc1-score.json) · [运行记录](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T121435-087Z-spreadsheetbench-177-6-tc1-codex-container-72c2ebf1/run.json) · [事件](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T121435-087Z-spreadsheetbench-177-6-tc1-codex-container-72c2ebf1/events.jsonl) · [轨迹](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T121435-087Z-spreadsheetbench-177-6-tc1-codex-container-72c2ebf1/trace.json) · [产物](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/artifacts/177-6_1_output.xlsx) |
| tc2 | **failed**。差异仍只有上述四个空白/0 单元格。退出码 0，232.5 秒，44 个可见命令；token=`406775/374784/28496/14708`。 | [评分](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/scores/177-6-tc2-score.json) · [运行记录](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T121811-897Z-spreadsheetbench-177-6-tc2-codex-container-daaed4c7/run.json) · [事件](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T121811-897Z-spreadsheetbench-177-6-tc2-codex-container-daaed4c7/events.jsonl) · [轨迹](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T121811-897Z-spreadsheetbench-177-6-tc2-codex-container-daaed4c7/trace.json) · [产物](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/artifacts/177-6_2_output.xlsx) |
| tc3 | **failed**。差异为 22 个无数值月份空格被写成 0；其他范围内容与答案一致。退出码 0，314.5 秒，68 个可见命令；token=`752370/706560/40309/14218`。 | [评分](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/scores/177-6-tc3-score.json) · [运行记录](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T122206-562Z-spreadsheetbench-177-6-tc3-codex-container-6e9a2e2d/run.json) · [事件](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T122206-562Z-spreadsheetbench-177-6-tc3-codex-container-6e9a2e2d/events.jsonl) · [轨迹](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T122206-562Z-spreadsheetbench-177-6-tc3-codex-container-6e9a2e2d/trace.json) · [产物](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/artifacts/177-6_3_output.xlsx) |

校准时曾记录“重复组某月份没有数值则写 0”，但当前参考答案留白；应先核对固定数据的原题意与答案生成规则，统一五款产品使用的提示，重做空跑/答案/改单格校准。不要静默改官方答案或评分器。

找回的三例事件流中，Codex 最终回复都明确报告“无数值月份写 0”。这与试跑提示一致，因此现有官方失败由交付提示与 oracle 的口径冲突触发；这是可见输出/答案对照归因，不是对内部推理的推测。

### 283-7 — 将 Branch × Product 矩阵展开为长表

结论：**可留作矩阵重塑类基础对照；暂不推荐为主力区分题。**任务目标是展开 8 个 Branch × 7 个产品为 56 条有序记录。三例官方评分都通过，完成质量符合目标。补充的 OOXML 逐值检查显示 tc1 有 23 个、tc3 有 20 个仅在金额列 C 的二进制浮点尾差；例如 tc1 C3 参考 `146822829.1`、产物 `146822829.09999999`。tc2 的原始 XML 值相同。官方 evaluator 对数字先 `round(..., 2)`，所以这些尾差不改变官方结果。

| 实例 | 官方单例结果与产物质量 | 逐例证据 |
|---|---|---|
| tc1 | **passed**。56 行顺序、Branch / PRDS 对应与金额均通过官方范围；只有 C 列金额的 23 个微小浮点存储尾差，归一到 2 位小数后相等。退出码 0，164.2 秒，34 个可见命令；token=`344410/287232/13594/4920`。 | [评分](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/scores/283-7-tc1-score.json) · [运行记录](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T122723-292Z-spreadsheetbench-283-7-tc1-codex-container-3c8335e3/run.json) · [事件](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T122723-292Z-spreadsheetbench-283-7-tc1-codex-container-3c8335e3/events.jsonl) · [轨迹](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T122723-292Z-spreadsheetbench-283-7-tc1-codex-container-3c8335e3/trace.json) · [产物](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/artifacts/283-7_1_output.xlsx) |
| tc2 | **passed**。56 行的值与参考答案原始 XML 值相同，顺序正确；产物回收。退出码 0，267.8 秒，46 个可见命令；token=`424968/364800/33582/17669`。 | [评分](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/scores/283-7-tc2-score.json) · [运行记录](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T123009-775Z-spreadsheetbench-283-7-tc2-codex-container-ec13e4aa/run.json) · [事件](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T123009-775Z-spreadsheetbench-283-7-tc2-codex-container-ec13e4aa/events.jsonl) · [轨迹](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T123009-775Z-spreadsheetbench-283-7-tc2-codex-container-ec13e4aa/trace.json) · [产物](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/artifacts/283-7_2_output.xlsx) |
| tc3 | **passed**。56 行官方结果通过；C 列有 20 个浮点尾差，按 evaluator 两位小数规则相等。退出码 0，266.4 秒，44 个可见命令；token=`484142/451200/28446/14504`。Codex 最终回复还称生成了 `.bas` 宏，但 `run.json` 只登记/回收了要求的 `.xlsx`，本地没有该宏文件，故不将宏交付声明视为已验证。 | [评分](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/scores/283-7-tc3-score.json) · [运行记录](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T123439-897Z-spreadsheetbench-283-7-tc3-codex-container-c9c39d62/run.json) · [事件](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T123439-897Z-spreadsheetbench-283-7-tc3-codex-container-c9c39d62/events.jsonl) · [轨迹](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/run-records/2026-12-08T123439-897Z-spreadsheetbench-283-7-tc3-codex-container-c9c39d62/trace.json) · [产物](../isolated/spreadsheetbench-discrimination-pilot-20261208/results/artifacts/283-7_3_output.xlsx) |

目前三例 Codex 都处于评分上限；仅凭 Codex 试跑无法证明其他产品会不会失分。按矩阵展开类型继续保留为候选，评分说明固定写明数值按两位小数比较；区分度保持待其他产品和其他测试集结果观察，不标注为已证实的高难题。

## 逐题推荐汇总

| 题目 | 结论 | 归因 / 纳入正式评测前条件 |
|---|---|---|
| 115-31 | 基础对照候选 | 3/3 正确但简单；保留少量基础题中的一个，不承担核心区分任务。 |
| 160-6 | 待修订后基础候选 | 内容 3/3 正确；把 `${i}` 展开成明确的逐实例文件名并核验收件器，再决定是否作为基础对照。 |
| 239-25 | 不推荐为核心 | 单列阈值删行，Codex 3/3；已有低区分度风险。 |
| 269-43 | 基础候选 | 3/3 完成正确；条件删除整行较简单，不承担核心区分任务。 |
| 458-24 | 不推荐为核心 | 单列字符串截取，Codex 3/3；难度和区分度偏低。 |
| 469-9 | 基础候补 | 3/3 完成正确，覆盖正负金额拆列；简单任务，且 evaluator 两位小数归一。 |
| 565-19 | 待修订并重试 | tc1 输出起始行错位源自旧提示锚点缺失；统一提示后重跑三例，保留旧分数。 |
| 177-6 | 暂缓 | 提示与参考答案对空月份的规则冲突；口径统一并重新校准后再试跑。 |
| 283-7 | 继续保留为矩阵展开候选 | 3/3 通过；评分说明保留两位小数归一口径。Codex 满分不足以断定其他四款也满分，继续观察其他测试集和跨产品表现。 |

基础题只保留少量作为对照，当前优先考虑 `115-31`、`269-43`；`160-6` 修正输出文件名与自动回收后再决定是否替换其中之一。其他测试集的试跑结果可用于后续校准题目组合，不用 Codex 单次满分推断五款产品的整体区分度。

### 有筛查/校准材料但没有 Codex 产品试跑结果

`488-14`、`28-7`、`58296` 在当前记录中只有候选审查或校准材料，没有 Codex 三实例 run 与官方单例成绩；因此没有纳入 27 个实例统计，也不能据此给模型表现结论。`58296` 的公式缓存/重算规则仍需在正式准入前统一。其余被淘汰题的筛查原因见 [区分度复评](spreadsheetbench-eight-task-selection-20261208/discrimination-reassessment.md) 与 [八题选题记录](spreadsheetbench-eight-task-selection-20261208/README.md#其他筛查题)。

## 记录范围与交接

- 七题首批运行的完整记录与候选校准：[candidate-pilot-20261208](candidate-pilot-20261208/README.md)；后五题的完整运行及评分：[spreadsheetbench-eight-task-codex-pilot-20261208](../isolated/spreadsheetbench-eight-task-codex-pilot-20261208/)；115-31/160-6 的工作站运行和评分：[spreadsheetbench-openai-workstation-prep-20261208/results](../isolated/spreadsheetbench-openai-workstation-prep-20261208/results/)。
- 六个补充试跑的 staging、原始产物、官方单例评分以及从工作站找回的完整运行记录：[spreadsheetbench-discrimination-pilot-20261208](../isolated/spreadsheetbench-discrimination-pilot-20261208/)，补回记录位于 `results/run-records/<run_id>/`。其中 run.json、trace、events、stdout、stderr 共 30 个文件的本地副本均与工作站 SHA-256 相符。
- `493-18` 的历史五产品成绩仍见 [2026-12-06 比较记录](spreadsheetbench-493-18-comparison-runs-2026-12-06.md)；本文件不重算、不并入新增 27 个单例。
- 本次只新增此独立汇总；未修改五产品总看板、评测总结、周报、面板、历史运行、官方答案、比较器或其他窗口文件。

## 2026-12-09 修订提示复跑补充：177-6 参考答案空白/零不一致

12 月 9 日使用统一批次中的修订提示，在 Codex 上重新跑了 177-6 tc1–tc3，并使用同一固定版本官方比较器逐例评分。三例都执行完成、产物已回收；官方单例评分仍为 0/3 通过，未生成任务级分数。详细运行、评分、输入/提示摘要和产物入口见[修订提示 Codex 试跑](../isolated/spreadsheetbench-177-6-revised-codex-pilot-20261209/README.md)。

逐格复核发现，修订提示下每例相同的 9 格产物为空、参考答案为数值 0，对应输入月格仅有 NBSP。旧提示下则出现反向差异：tc1/tc2 各 4 格、tc3 22 格为产物数值 0、参考答案为空，源格同样仅有 NBSP。参考答案对 NBSP-only 月份没有一致的空白/零约定；因此此前将 177-6 描述为只需统一提示规则仍不充分。暂停此题后续运行和正式准入，先核对题库答案/评分口径；所有历史运行与官方评分原样保留，0/3 不能当作产品能力失败。
