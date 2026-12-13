# SpreadsheetBench 前两道候选题批次（2026-12-06）

## 范围与运行条件

本批次按候选顺序运行 `536-37`、`188-39`，每题的 `tc1`–`tc3`，分别由 DSH、Codex 运行，共 12 个产品实例。使用固定官方比较器 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。评分只在产品退出后于宿主侧进行。

DSH Runner SHA-256 为 `142b84a772550b8e451f3ccefcd9489843652aabeae27e0a101f9fae1fef823e`，引用预检 `dsh-container-2026-12-06T042857-827Z`；Codex Runner SHA-256 为 `a2bfd31f7f5f6022de4175a460793df31b24e3fdbac517132fcdc8c721e896b6`，引用预检 `codex-container-2026-12-06T040529-419Z`。两预检均为 `boundary_holds`，正式 run 的镜像和受限网络与各自预检相符。

## 官方评分

| 产品 | 题目 | tc1/tc2/tc3 | Soft | Hard | 说明 |
|---|---|---|---:|---:|---|
| DSH | 536-37 | 0/0/0 | 0 | 0 | 三例各有 3/504 格不符 |
| Codex | 536-37 | 0/0/0 | 0 | 0 | 三例各有 3/504 格不符 |
| DSH | 188-39 | 0/0/0 | 0 | 0 | 21/33、21/33、23/33 格不符；题面与标准答案不一致，分数不宜解释为任务能力结果 |
| Codex | 188-39 | 0/0/0 | 0 | 0 | 21/33、21/33、23/33 格不符；题面与标准答案不一致，分数不宜解释为任务能力结果 |

这里的 0/0/0 是固定官方比较器的逐实例通过结果；Soft/Hard 是其任务级机械聚合，不是稳定排名，也不代表每个实例都没有完成工作。

### 536-37 的差异

两款产品的三个实例均在 `Results!AB13`、`AB19`、`AB20` 与标准答案不同：标准答案字符串前有一个空格（`" TO, VR"`），产物没有（`"TO, VR"`）。其余 501/504 个评分格一致。官方比较器按单元格值精确比较，因此三个实例都判 failed，官方任务聚合为 0/3。逐例官方分数和本地逐格诊断分别保存在 `runs/review/2026-12-06-dsh-selected-first-two/` 与 `runs/review/2026-12-06-codex-selected-first-two/`。

另提供一个**本地放宽参考值**：保留官方的数值/日期比较规则，只在比较两个文本值时去除首尾空格。按这条本地规则，DSH 和 Codex 的三个实例均为 `[1,1,1]`，soft/hard=1/1。该结果说明本批唯一的评分差异是三个单元格的前导空格；它是看到差异后生成的补充诊断，不是官方分数，也不用于替代官方结果或排名。逐例哈希和计算规则在 `536-37-whitespace-normalized-reference.json`。

### 188-39 不适合做能力比较

原任务文字要求结果表填写符合职务条件的**人员姓名**，并在其他情况下填 `NA`。但结果区标题是 `Branch Manager / Branch Credit Manager`，官方答案对应列填写的是职务名称；官方答案未匹配项写成 `N/A`。所以照题面填姓名或 `NA` 都可能被官方比较器判错。

还有输入与标准答案本身不一致的问题。评测侧用官方比较器相同的数值/字符串归一规则，根据每个输入的主表按“职位、电话、邮箱”规则重建结果后，tc1、tc2 与官方答案一致；tc3 的 `main sheet` 中 Ahmedabad 对应的员工是 Sales Manager，因而按表内规则该行应是三个 `N/A`，但官方答案 `result!B2:D2` 写的是 Branch Manager、电话和邮箱。冲突正好覆盖评分区的三格。输入哈希均与 case 声明一致，答案哈希与固定数据包文件一致，故不是运行时文件错拿。

因此保留两款产品在原提示词下的官方比较器分数 `[0,0,0]`，但把整道 `188-39` 标为**不具备能力比较资格**。不采用只改提示词的做法，因为 tc3 的官方答案仍要求输入中没有的信息；不重跑，也不把 0/3 解释为产品没完成任务。评测侧核对摘要见本目录 `188-39-admission.json`。

## 运行记录索引

所有 run 均为 `completed`、容器退出码 0、非超时，声明的 xlsx 产物均已回收。详细时间、输入/产物哈希、挂载、模型请求和可见过程保存在下列 `run.json`、`events.jsonl`、`stdout.log` 等文件中。

| 产品/题目 | tc1 | tc2 | tc3 |
|---|---|---|---|
| DSH 536-37 | `2026-12-06T043831-033Z-spreadsheetbench-536-37-tc1-dsh-container-6793dea8` | `2026-12-06T044511-016Z-spreadsheetbench-536-37-tc2-dsh-container-2bc355e4` | `2026-12-06T045008-459Z-spreadsheetbench-536-37-tc3-dsh-container-64f48649` |
| DSH 188-39 | `2026-12-06T045448-367Z-spreadsheetbench-188-39-tc1-dsh-container-3877b0df` | `2026-12-06T045930-401Z-spreadsheetbench-188-39-tc2-dsh-container-0a8a08df` | `2026-12-06T050256-027Z-spreadsheetbench-188-39-tc3-dsh-container-3cf973ac` |
| Codex 536-37 | `2026-12-06T051226-076Z-spreadsheetbench-536-37-tc1-codex-container-2790995f` | `2026-12-06T051639-901Z-spreadsheetbench-536-37-tc2-codex-container-9ca8f331` | `2026-12-06T052306-650Z-spreadsheetbench-536-37-tc3-codex-container-f120b85f` |
| Codex 188-39 | `2026-12-06T052658-914Z-spreadsheetbench-188-39-tc1-codex-container-0a410d02` | `2026-12-06T053120-502Z-spreadsheetbench-188-39-tc2-codex-container-4d5abeaa` | `2026-12-06T053457-136Z-spreadsheetbench-188-39-tc3-codex-container-be981827` |

Official per-instance scores and task aggregates are under `runs/review/2026-12-06-dsh-selected-first-two/` and `runs/review/2026-12-06-codex-selected-first-two/`; matching `.diagnostic.json` files are local explanations, not official scores.

## Evidence limits and logging issue

The visible run logs and collected files are available. DSH product build identity, server-side model identity, internal reasoning trace, prompt receipt acknowledgement, and numeric exit codes for individual bash commands remain unknown or not exposed. Codex has a visible CLI event stream, not internal model trace; server-side model identity and product-side prompt acknowledgement remain unknown.

The DSH formal `run.json` currently writes `credential_environment_absent_in_dsh_process_and_command: false` and `real_api_key_absent_in_dsh_process_and_command: false`. This is a logging bug: the fields are computed from a probe object that only exists in preflight runs, so formal runs default to false. It is **not evidence that the real key appeared**. The formal runner references the matching `boundary_holds` preflight; however, this run field should be read as “not measured in the formal run,” and corrected in a future schema revision. Do not edit the archived run records in place.

## Next decision

`536-37` has a clear, recurring exact-string difference that explains the failures; keep these official scores and cell diagnostics. `188-39` is excluded from capability comparison because its tc3 input contradicts its official answer; it will not be rerun unless a new, independently specified custom dataset condition is created. No product rank should be derived from this batch.
