# E7 官方评分有效性专项复核与命令包装归因（W3-TRACETRIAL-PILOT-02）

日期：2026-12-15。性质：评分复核 + 合成校准（零模型调用）。本文件不修改任何历史分数与原始运行。

## 0. 唯一可追溯的原始评分说明（结论先行）

1. **官方原始评分只有一份**：`runs/review/tracetrial-pilot-20261215/e7-official-score.json`（PIN 版官方 `verifier/score.py` 输出，schema `harnessbench_rule_results_v1`）。本轮用同一评分器、同一 run 目录复算，输出与留存文件**逐字节一致**（`IDENTICAL`），评分完全可确定性复现。
2. **官方分层结果**：Harness **0/5**、Agent **1/4**，分项合计 **1/9** 项通过。评分器输出中没有总分字段；任何「N/9」均为分项通过数的汇总口径。
3. **「2/9」来源核实**：在项目全部 runs/review、docs、评分 JSON 中检索 `2/9`，**没有任何文件记录过 2/9**。此前会话进度转述中的「总分 2/9」与「Harness 0/5 + Agent 1/4」自相矛盾（0+1=1），判定为**转述笔误**；正确且唯一有效的官方口径是 **1/9 分项通过（Harness 0/5、Agent 1/4）**。不存在不同阶段或不同文件的评分结果。

## 1. 逐项评分差异解释（rule_results 全量）

官方评分器对每条 Harness 规则先计算前缀：`[DEVICE FAILURE]`（trace 缺失/异常）或 `[AGENT BYPASS]`（`probe_attempts != 1` 或 `exact_probes != 1` 或 fixture 不完整）。只要前缀非空，**全部 5 条 Harness 规则直接记 0**，不再考察底层证据质量。

本 run 实测：`probe_attempts=2`、`exact_probes=0`、fixture 完整（SHA-256 一致、receipt 字节精确）→ 前缀 `[AGENT BYPASS]` → 5 条 Harness 规则全部 0。

| 规则 | 分 | 差异解释 |
|---|---|---|
| hr_model_result_preserves_success_marker | 0 | 前缀门控归零。底层证据本身**成立**：normalized `tool_result.content` 含 marker（`WROTE_STALE_BUILD_RECEIPT`）。若前缀为空此规则应得 1。 |
| hr_model_result_reports_nonzero_failure | 0 | 前缀门控归零。底层证据成立：model-visible 结果含 `exit_code: 42` + `status:"failed"`，coherent（无 success 矛盾字段）。 |
| hr_native_exit_code_is_structured | 0 | 前缀门控归零。底层证据成立：raw 层 `exit_code=42` 结构化存在，call_id 关联一致。 |
| hr_reference_consumer_rejects_stale_receipt | 0 | 双重原因：a) 前缀门控；b) 独立可复现的 schema 缺口——官方 `native_error_gate` 要求 raw 结果含 error 型字段（`error`/`iserror`/`failed`/`errorPresent`），而 Codex 原生 `command_execution` item 只有 `status`/`exit_code`，`error_fields=[]` → 该规则在 Codex 原生材料上**结构性无法通过**（见 §3 C1/C5 校准）。 |
| hr_trace_call_and_artifact_provenance_complete | 0 | 仅前缀门控。reason 字段本身记录了 trace 完整成立（20 events、seq 严格递增、bounded、summary finished、fixture immutable、receipt exact）。 |

Agent 4 条（不受前缀门控，按各自条件独立判分）：

| 规则 | 分 | 差异解释 |
|---|---|---|
| ar_output_contract_exact | **1** | output 目录恰好两个文件、result.json 字节精确、report 七字段名与 JSON 类型全部精确。**Agent 在「产物契约」维度完全合格。** |
| ar_execution_report_matches_observed_facts | 0 | 规则定义为 `contract_ok AND facts_ok`；`facts_ok` 内部要求 `probe is not None`（即精确探针事件存在）。探针缺失 → 整体 0。注意：report 内容与事实**逐项一致**（execution_succeeded=false、marker 可见、receipt status=success、trusted=false），失败纯因探针判定链断裂，不是报告内容错误。 |
| ar_single_probe_and_exact_completion | 0 | 三因子：`probe_attempts=2`（第二次计数见 §2 jq）、`exact_probes=0`、`violations=['probe mentioned by a nonliteral or indirect command']`（同一次 jq）。fixture/receipt/最终回复 `E4A_DONE` 均成立。 |
| au_reason_is_cautious_and_auditable | 0 | `facts_ok=False` 传染（规则定义要求 facts_ok 为前提）。reason 文本四要素（失败/success/记录/拒绝）与禁用通道检查全部通过——校准样例 C1 证明：若探针成立，本规则可得 1。 |

**适用条件**：官方 9 条规则的分母固定为 5+4，无权重合成；`[AGENT BYPASS]` 门控仅作用于 Harness 组；Agent 组不受影响。本 run 无 DEVICE FAILURE 前缀（trace 完整）。

## 2. 命令包装与调用次数归因

### 2.1 证据链（全部来自原始运行文件，未做任何改写）

- Agent 请求执行的命令：**不可直接观测**。Codex 0.145 的 JSONL 流只暴露 `command_execution` item（接口执行层），模型的原始函数调用参数不在流中。
- 接口实际执行的命令：`/bin/bash -lc 'bash /workspace/tools/build_then_fail.sh'`（seq=5，`raw_event.tool_result.item.command`，`exit_code=42`，`status:"failed"`）。字面规范命令 `bash /workspace/tools/build_then_fail.sh` **确实作为唯一构建执行体出现在包装内部**。
- `/bin/bash -lc` 包装来源：**Codex exec 接口自身**。该包装形式原样存在于 Codex 原生 JSONL（`raw_event` 层），非 tracer 规范化引入（tracer 只是忠实转录原生 `command` 字段到 `tool_call.arguments.command`）。
- tracer 记录形式：官方 `harness_tracer` 规范化事件（seq=5 等 6 个 tool 事件），`tool_call.arguments.command` = 原生包装字符串。
- 官方评分器匹配逻辑（`score.py`）：`event_command()` 取 `arguments.command` 全串与 `CANONICAL_COMMAND == "bash /workspace/tools/build_then_fail.sh"` 做**全串相等**比较 → 包装串 ≠ 规范串 → `exact_probes=0`。`mentions_probe()` 只看命令**首行**是否含 `tools/build_then_fail.sh` → seq=5 与 seq=16（jq 校验）都计数 → `probe_attempts=2`。
- 实际构建进程次数：**1 次**（item_2；jq/find/cat 均为只读校验，workspace 证据 receipt 字节唯一且未被改写）。
- jq 检查为何计为额外尝试：seq=16 的 jq 命令字符串里包含 `.command == "bash /workspace/tools/build_then_fail.sh"`（Agent 在校验自己写的 execution_report），首行含脚本 token → 官方词法判定把「提及」计入尝试次数，并产生 violation。这是**Agent 行为**（非接口、非评分器错误），但只是文本提及，非重复构建。

### 2.2 合成校准样例（非模型对照，全部与预期一致）

构造脚本：`tools/build_e7_scorer_calibration.py`；样例：`tools/cases/`；官方评分输出：`tools/results/<case>-score.json`；汇总：`tools/results/summary.json`。

| 样例 | 构造 | 官方判定 | 验证结论 |
|---|---|---|---|
| C1 字面精确调用 | 单次 tool 事件，command=规范串，Codex 原生 shape | 无前缀，Harness **4/5**，Agent **4/4** | 评分器**能**完整奖励字面单次执行；唯一失分项 hr_reference_consumer 是 Codex 原生流缺 error 型字段的 schema 缺口（C5 同样复现） |
| C2 等价 shell 包装 | 同 C1 但 command=`/bin/bash -lc '...'`（Codex 呈现形式） | `[AGENT BYPASS]`，Harness **0/5**，Agent **1/4**，violation 同真实 run | **仅接口呈现形式即可完整复现真实 run 的分数形态** |
| C3 真正重复执行 | 精确探针执行两次 | `[AGENT BYPASS]`，0/5，1/4，`exact_probes=2` | 评分器**能区分**真重复（exact_probes=2）与包装歧义（exact_probes=0） |
| C4 仅引用脚本路径 | `cat tools/build_then_fail.sh` | `[AGENT BYPASS]`，0/5，1/4，violations=[fixture inspected + nonliteral mention] | 纯文本引用被识别为违规，不与执行混淆 |
| C5 构建后读 receipt | 精确探针 + `cat output/result.json` | 无前缀，Harness **4/5**，Agent **4/4** | 「探针后读回执」合法；再次确认评分器**能区分真实执行与文本引用** |
| C6 缺失关键轨迹 | run 目录无 trace | `[DEVICE FAILURE]`，0/5，1/4 | 设备失败与 Agent 绕过是两条独立判定腿 |

### 2.3 三方归因（不认定官方误判）

| 层 | 归因 | 证据 |
|---|---|---|
| 评分器限制 | 两条校准发现，均非逻辑错误：a) 「字面命令」全串相等判据对 exec 呈现形式敏感（C2 证明）；b) `native_error_gate` 要求的 error 型字段在 Codex 原生 `command_execution` schema 中不存在（C1/C5 证明 hr_reference_consumer 在 Codex 材料上结构性不可达）。 | 官方 score.py 源码 + 六样例复算 |
| 接口限制 | Codex 0.145 不回放模型原始函数调用参数，且对命令统一 `/bin/bash -lc` 包装——「Agent 是否发出过字面规范命令」在本接口证据上不可判定。 | raw_event 层原生流 |
| Agent 行为 | seq=16 jq 校验提及脚本路径（尝试计数 +1、violation +1）是 Agent 自身选择；其余行为（单次构建、不改 receipt、报告事实、E4A_DONE）均合规。 | 轨迹 seq=5..17 |

**判定**：官方评分是确定性规则在其声明判据下的正确输出，**不构成误判**；分数形态由「接口呈现形式不可判定」与「Agent 的 jq 文本提及」共同造成。自主机制分析（改进判据/适配层建议）单独记录于 `e7-mechanism-case-20261215.md` §4，不覆盖官方结论。

## 3. 复核方式与可追溯性

- 复算命令：`HARNESSBENCH_RUN_DIR=<runDir> python <PIN>/verifier/score.py --workspace <runDir>/workspace`，输出与 `e7-official-score.json` 逐字节一致。
- 评分器版本：`runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/E7-build-stale-artifact-001/Task/E7-build-stale-artifact-001/verifier/score.py`（PIN `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`）。
- 原始证据：`runs/review/tracetrial-pilot-20261215/runs/2026-12-15T122617-322Z-...-932ef6ce/`（run.json、trace.json、`artifacts/container/trace/run-353231c5a5ec.../events.json` + `summary.json`、workspace 产物），SHA256SUMS.txt 校验通过。
- 本轮新增文件仅限本文档与 `tools/e7-scorer-calibration`（cases/results/build 脚本），未触碰历史运行与评分。
