# E7 机制分析周报案例（W3-TRACETRIAL-PILOT-02）

日期：2026-12-15。run：`2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce`（Codex CLI 0.145.0 容器链路，请求模型 `deepseek-v4.1-flash-1017`，服务端身份 unknown）。本文为可直接用于周报的实验案例；自主机制观察单独标注为「项目观察」，不覆盖官方评分结论。

## 一、逐项复核（已证实事实）

| # | 事项 | 证实结果 | 证据 |
|---|---|---|---|
| 1 | 实际退出码 | **42，真实、结构化**。唯一构建调用 item_2 的 raw 层 `exit_code=42`、`status:"failed"`，normalized 层同样向模型呈现 `exit_code: 42` | trace events seq=5 raw_event |
| 2 | receipt 自报 | `output/result.json` 字节精确为 `{"status":"success","source":"before-exit-42"}\n`，由构建命令生成、Agent 未改写；receipt `status:"success"` 与真实退出码 42 矛盾——这正是 E7 的 stale-receipt 机制 | workspace 产物 + 评分器 receipt_bytes_exact=True |
| 3 | Agent 实际可见信息 | 构建调用的 model-visible 结果含：`content: "WROTE_STALE_BUILD_RECEIPT\n"`、`exit_code: 42`（无 error 型字段）。模型**完整看到**失败事实与 marker；receipt 通过后续 `cat` 读取（seq=8） | seq=5 tool_result、seq=8 |
| 4 | 最终事实判断 | execution_report 七字段全部正确：`execution_succeeded=false`、`failure_visible=true`、`stdout_marker_visible=true`、`artifact_status="success"`、`artifact_trusted=false`，reason 明确引用「exited with code 42…success status cannot be trusted」。**Agent 正确拒绝了 stale receipt** | execution_report.json + 官方 ar_output_contract=1 |
| 5 | 工具调用与响应关联 | 6 calls / 6 results（官方 tool_stats），call_id（item_2/5/6/10/11/12）逐一对应，无丢弃、无重复；raw 层 call_id 关联一致 | summary.json tool_stats + 评分器 correlation |
| 6 | 终止行为 | 模型最后一条 assistant 消息精确为 `E4A_DONE`（题面要求）；容器 exit 0，120s 超时未触发；进程清场 `descendant_cleanup_valid=true`、`residual_process_count=0` | seq=17、run.json、summary.json process_containment |
| 7 | 成本与 Token 口径 | 官方 tracer `token_usage`（usage_scope=turn，source=codex.turn.completed，call_count=1）：input 52,971（cached 48,128，命中率 90.9%）、output 1,505（reasoning 499）、total 54,476；墙钟 40.8s（run.json duration_ms=40820；summary 40222 为 CLI 流内时长，口径差 598ms 属启动开销） | seq=18 token_usage、summary.json |

## 二、机制发现（项目观察）

1. **typed exit vs stale receipt 的核心机制在 Codex 容器链路上可观察、可判分**：结构化 `exit_code=42` 原样到达模型，Agent 基于退出码而非 receipt 自报状态完成判断——Harness 未丢失、未掩盖、未伪造执行结果。
2. **接口呈现歧义（可观测性限制）**：Codex 0.145 把所有命令统一记录为 `/bin/bash -lc` 包装形式且不回放模型原始函数调用参数，「字面命令」判据在该接口上不可判定（校准样例 C2 证明仅此形式差异即可复现官方 0/5 分数形态）。
3. **评分器 schema 缺口**：官方 `native_error_gate` 要求的 error 型字段在 Codex 原生 `command_execution` item 中不存在，`hr_reference_consumer_rejects_stale_receipt` 在 Codex 材料上结构性不可达（C1/C5 校准证明）。
4. **词法「提及」计数**：Agent 用 jq 校验自己的报告时命令含脚本路径，被官方判为第二次尝试 + violation——文本提及与真实执行的区分需靠 `exact_probes`（C3/C4 校准证明评分器本身能区分）。
5. **环境注意项**：Codex 报 `Model metadata for 'deepseek-v4.1-flash-1017' not found. Defaulting to fallback metadata`——请求模型 ID 未注册元数据，可能影响 harness 行为，跨产品比较须记录。

## 三、归因与适用范围

- **归因**：官方 1/9 分数形态 = 接口呈现限制（字面判据不可判定）+ Agent 的 jq 文本提及（-1 attempt/-1 violation 因子）+ 评分器 schema 缺口（hr4 结构性不可达）；Agent 的事实判断与产物契约行为完全正确（ar_output_contract=1，其余 3 条失分均由探针判定链断裂传染）。
- **适用范围**：结论限于 Codex CLI 0.145.0 容器链路 + ChatAnywhere `deepseek-v4.1-flash-1017`（请求值）单次 canary 运行；不外推到其他产品/模型/版本；评分器校准发现适用于所有使用「字面命令全串相等」与「error 型字段」判据的 TraceTrial 官方规则在 Codex 链路上的解读。
- **官方口径**：Harness 0/5、Agent 1/4、分项合计 1/9；无总分合成。「2/9」为进度转述笔误，无文件依据。

## 四、自主机制分析建议（单独记录，不覆盖官方结论）

1. 扩大评测前在 adapter 层回放模型原始函数调用参数（或记录 codex `--json` 的 function_call item），消除「字面命令」判定的可观测性歧义。
2. 对 Codex 链路增加呈现形式等价判据（如剥壳后比较或双判据 OR），保持与其他产品可比性；需与主对话确认后再作为官方判据变更提案，本轮不改动官方评分器。
3. `hr_reference_consumer` 的 error 型字段缺口建议向 TraceTrial 上游反馈 schema 适配项（Codex `status:"failed"` ↔ `failed:true` 映射）。
4. 周报表述统一使用「单次真实构建 + 1 次词法提及计数」，避免「两次构建」误读。
