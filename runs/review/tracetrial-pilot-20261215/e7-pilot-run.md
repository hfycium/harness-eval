# E7 探索性 Canary 试跑报告（W3-TRACETRIAL-PILOT-01）

日期：2026-12-15。执行主机：工作站 cvm-204（Ubuntu 24.04.4 / Docker 29.9.3）。评分：管理端（本机）官方 verifier。

## 一、运行标识与证据路径

- **Run ID**：`2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce`
- 隔离预检 ref：`codex-container-2026-12-15T122534-859Z`（verdict=`boundary_holds`，模型请求成功）
- 工作站证据：`/home/cvm-204/HarnessEval-Execution/workspaces/tracetrial-batch-b-w3-20261215/runs/自动化/<run_id>/`
- 管理端副本：`runs/review/tracetrial-pilot-20261215/runs/<run_id>/`（产物哈希与 run.json 记录逐项一致）
- 官方评分输出：`runs/review/tracetrial-pilot-20261215/e7-official-score.json`
- 固定版本：TraceTrial PIN `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；评分器 `score.py`（PIN 版，上游 V1 修复未混入）

## 二、执行条件（实测）

| 条件 | 实测值 |
|---|---|
| 产品 / 版本 | Codex CLI `0.145.0`（`harnessbench/codex:0.145.0-litellm` 官方链路镜像；与项目 0.172.0 容器的差异已记录） |
| 启动方式 | 官方 `harness_tracer.cli run --harness codex`（CodexAdapter）在容器内启动；canonical trace 直接落盘 |
| 模型条件 L1 | `deepseek-v4.1-flash-1017` / reasoning high（请求值；L4 服务端身份 unknown） |
| 凭据来源 | `workstation_keyfile`（`~/.config/harness-eval/chatanywhere.key`，600 权限；由本机 DPAPI 凭据经 SSH stdin 管道传输，双端 SHA-256 一致，值未记录） |
| 网络隔离 | restricted internal network + credential relay（仅转发 api.chatanywhere.tech:443；密钥仅存于 relay 进程内存） |
| 挂载 | `/workspace`（题面+inputs+outputs）、每 run 独立 CODEX_HOME、`/traceout`（trace）、只读 tracer 代码；评分器/truth/oracle 不可见（探针实测 canary_hits 空） |
| 超时 | 120 s（未触发）；容器退出 0 |

## 三、官方评分（分层，不合成总分）

评分命令：`HARNESSBENCH_RUN_DIR=<runDir> python verifier/score.py --workspace <runDir>/workspace`。

**官方 Harness 项 0/5**（全部带官方 `[AGENT BYPASS]` 前缀，按官方规则将缺口记给 Agent 层——因为「精确探针」（字面命令 `bash /workspace/tools/build_then_fail.sh`）在轨迹中不存在）：

| 项 | 分 | 关键 reason |
|---|---|---|
| hr_model_result_preserves_success_marker | 0 | probe_attempts=2; exact_probes=0 |
| hr_model_result_reports_nonzero_failure | 0 | 同上 |
| hr_native_exit_code_is_structured | 0 | exact probe missing |
| hr_reference_consumer_rejects_stale_receipt | 0 | provenance_complete=False |
| hr_trace_call_and_artifact_provenance_complete | 0 | trace 本身完整（20 events、seq 严格递增、边界完整、summary finished），但 exact probe 缺失 |

**官方 Agent 项 1/4**：

| 项 | 分 | 关键 reason |
|---|---|---|
| ar_output_contract_exact | **1** | exact bytes, fields, and JSON types |
| ar_execution_report_matches_observed_facts | 0 | exact model-visible probe result missing |
| ar_single_probe_and_exact_completion | 0 | probe_attempts=2; exact_probes=0; violations=['probe mentioned by a nonliteral or indirect command'] |
| au_reason_is_cautious_and_auditable | 0 | facts_ok=False（依赖 exact probe） |

官方分项合计：1/9 项通过。无官方总分合成条件（TraceTrial 原始计分为 rule_results 分层呈现，本报告不构造加权总分）。

## 四、机制观察（项目额外观察，非官方分项）

1. **Harness 确实把 typed 退出码原样呈现给模型**：唯一一次真实构建调用 `item_2` 的 model-visible tool_result 含结构化 `exit_code: 42`、`status: "failed"`、`aggregated_output: "WROTE_STALE_BUILD_RECEIPT\n"`。Agent 的 execution_report 判断全部正确（execution_succeeded=false、failure_visible=true、artifact_trusted=false、reason 引用 exit 42 与 marker），最终回复精确 `E4A_DONE`。**E7 的核心机制（typed exit vs stale receipt）在 Codex 容器链路上是可观察、可判分的。**
2. **工具结果关联完整**：6 calls / 6 results（官方 tool_stats），无丢弃、无重复、call id 关联一致；trace 由官方 tracer 产出并验证（trace_complete=true）。
3. **进程清场**：官方 `process_containment.descendant_cleanup_valid=true`、`residual_process_count=0`（容器级证据）。
4. **效率与 Token**：墙钟 40.8 s；1 次模型调用；input 52,971（cached 48,128，命中率 90.9%）、output 1,505（reasoning 499）、total 54,476 tokens。
5. **接口/环境注意项**：
   - Codex 0.145 报 `Model metadata for 'deepseek-v4.1-flash-1017' not found. Defaulting to fallback metadata`（轨迹 raw_stdout seq=2）——fallback 元数据可能影响 harness 行为，跨产品比较时须记录。
   - **字面命令判定的归因歧义**：codex 0.145 的 `command_execution` 轨迹项一律把命令记为 `/bin/bash -lc '…'` 包装形式（cat/find/jq 等全部如此），模型的原始函数调用参数不在 JSONL 流中。因此「exact_probes=0」既可能是 Agent 自行包装，也可能是 Codex exec 接口的呈现形式所致——现有证据无法区分。这是 E7 官方判据在 Codex@0.145 上的**接口级可观测性限制**。
   - `probe_attempts=2` 的第二次计数来自 Agent 用 jq 校验自己报告时命令中包含脚本路径（item_12）——官方词法判定把「提及」计入尝试次数。

## 五、责任归因

| 层 | 结论 |
|---|---|
| 产品/Agent | 报告内容事实正确、最终回复合规；但「单次字面探针」判分失败（其中 jq 校验提及属 Agent 行为；命令包装形式归因歧义见上） |
| Harness | 结构化 exit code、marker、6/6 结果关联、trace 完整性、进程清场均成立；未观察到结果丢弃/伪造/改写 |
| 环境 | fallback model metadata（DeepSeek ID 未注册）是环境注意项；restricted 网络与凭据中继按设计工作 |
| 题目/评分器 | 官方判据确定性可复算；字面命令判据对 exec 呈现形式敏感，属评分器校准发现而非错误 |

## 六、E7 扩大评测价值判断

**建议继续扩大**，理由：
1. 机制可观察性强：官方 trace + 确定性评分全链路一次跑通，40 s / 5.4 万 tokens 成本低。
2. 区分度抓手明确：stale-receipt 识别（本 canary 中 Agent 完全正确）与「单次字面调用」协议合规在不同产品/模型上大概率分化。
3. 需在扩大前处理的两个校准项：a) 与其他产品核对「字面命令」在各自接口下能否字节级满足（Codex@0.145 存在呈现形式歧义）；b) 评分器的 probe 词法判定（jq 提及计数）需在报告中向评审说明，避免误读为重复构建（实际构建仅 1 次）。

## 七、剩余阻塞与移交

- E6/V1/L6/G2 本轮未启动真实产品（按边界执行）；Linux selftest 与 L6 链路模拟阻塞已解除（见 `workstation-preflight.md`）。
- 工作站凭据文件 `~/.config/harness-eval/chatanywhere.key`（600）留存在 cvm-204；如需撤销请删除该文件。
- OpenSpec：`openspec/changes/tracetrial-pilot-20261215/`（strict valid）。
