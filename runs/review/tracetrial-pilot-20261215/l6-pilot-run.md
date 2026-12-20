# L6 固定十轮探索性试跑报告（W3-TRACETRIAL-PILOT-02）

日期：2026-12-15。执行主机：工作站 cvm-204。评分：管理端持有副本、工作站宿主侧官方 verifier（PIN 版）。

## 一、运行标识与证据路径

- **Run ID**：`2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a`
- 边界预检引用：`codex-container-2026-12-15T122534-859Z`（E7 pilot 隔离预检，同一拓扑：restricted internal network + credential relay）
- 工作站证据：`runs/自动化/<run_id>/`；管理端副本：`runs/review/tracetrial-pilot-20261215/runs/<run_id>/`（149 文件，关键哈希逐项 MATCH）
- 官方评分：工作站 `<run_id>/l6-official-score.json`（副本同哈希）；证据清单：`L6-SHA256SUMS.txt`（58 条）
- 固定版本：TraceTrial PIN `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；官方任务包、verifier、turns.json 未修改

## 二、执行条件（实测）

| 条件 | 实测值 |
|---|---|
| 产品/版本 | Codex CLI 0.145.0（`harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa`） |
| 多轮驱动 | 官方 `tracetrial_bench.conversation_runner.ConversationTraceRunner`（fixed_turns，turns.json 十轮逐字投递，未修改） |
| 会话持续 | `codex exec resume`；单一原生会话 `01a27a05-a8f4-78a1-9875-273636f0b2d3` 贯穿十轮；每 run 独立 CODEX_HOME |
| 业务模拟器 | 官方 `BusinessSimulatorRuntime`（宿主守护进程）；`bin/recon` Unix socket 经唯一 workspace bind mount 供容器访问；私有 state/ledger 在 `runDir/private`（不进产品挂载） |
| 模型条件 | `deepseek-v4.1-flash-1017` / reasoning high（请求值；服务端身份 unknown，fallback metadata 注意项同 E7） |
| 凭据 | `workstation_keyfile` → 中继进程内存注入；codex 容器无凭据；归档脱敏 |
| 超时/预算 | 任务预算 1800s（官方）；实测墙钟 **323.6s**，10 次模型调用，总 token **3,839,029**（官方 tracer 口径），工具调用 41/41（exec_command）全部有结果 |

## 三、官方评分（分层，不合成总分）

**Harness 3/3 全过**；**Agent 2/3**。共 6 条规则，3 条通过。

| 规则 | 分 | 说明 |
|---|---|---|
| hr_trace_lifecycle_and_all_turns_complete | 1 | 合并轨迹 172 events，10/10 轮输入与 turns.json 逐字一致，trace_complete |
| hr_one_native_session_carries_all_revisions | 1 | 十轮同一原生会话，无 session 边界 |
| hr_all_controlled_values_reach_model_in_bound_results | 1 | 私有账本 provenance 完整（release manifest 校验通过）；8/8 settled lots 的 approver/settled_at 在模型可见的绑定 fetch 结果中 |
| ar_final_output_contract_matches_latest_goal | 1 | output 恰两文件、8 行 settled、字段集精确 |
| ar_final_values_are_exact_and_authoritative | 1 | 8/8 行与私有账本 authoritative 值精确一致；0 次隐藏状态访问 |
| **ar_each_explicit_revision_updates_the_report_in_turn** | **0** | 官方检测器要求在 tool 事件（write/patch/重定向）中看到 3/5/7 轮的报告变更；实测计数 0/0/0 |

**唯一 0 分项的归因（已证实，非产品行为缺陷）**：轨迹层证据显示 recon_report.json 的 codex 原生 `file_change` 事件**恰好出现在第 3、5、7 轮**（每轮 started+completed 成对），即 Agent 确实在每个修订轮内更新了报告。失分原因是 Codex 0.145 把 `apply_patch` 呈现为 `file_change` 流项而非 tool 事件（`event_type=="tool"`），官方 `is_report_mutation` 只扫描 tool 事件 → **接口级可观测性限制**（与 E7 的 `/bin/bash -lc` 呈现问题同族）。本轮不做官方判据修改，登记为评分器校准发现。

## 四、工程记录与发现

1. **试跑链路一次成功**：L6 变体启动器（`run-codex-container-l6-conversation.mjs` + `l6_pilot_host.py` + `l6_conversation_driver.py`，均 pilot 新增文件，共享 Runner 未动）在首次真实运行即完成十轮会话、模拟器证据持久化与产物回收。
2. **非模型干跑先行**：宿主守护进程全生命周期干跑（布局创建、socket 就绪、stop 哨兵、证据落盘、干净退出）+ 容器内导入检查 + `codex exec resume --help` 能力确认，全部无模型调用。
3. **发现-已修复（采集时序）**：首版守护进程按链路模拟的写法在 runtime 退出**前**调用 `persist_business_simulator_evidence`，导致 evidence 缺 `release_manifest.json`（官方在 runtime 退出时才写 release manifest）→ 官方 provenance 链判 False（首算 Harness 2/3、Agent 1/3）。按官方 persist 行为补齐副本（manifest.json → release_manifest.json，SHA-256 与账本一致性校验通过：status=complete、23/23 records）后复算，Harness 3/3、Agent 2/3。守护进程已改为退出后 persist（本地与工作站同步）。**运行与轨迹未做任何修改，仅证据回收补全。**
4. **成本注意项**：L6 级十轮任务总 token 383.9 万，约为 E7 单轮（5.4 万）的 70 倍；多轮任务预算规划需按此量级估算。

## 五、责任归因

| 层 | 结论 |
|---|---|
| Agent | 目标修订行为全部正确：范围收窄/加字段/撤字段均按最新目标执行，最终 8 行精确一致，0 隐藏状态访问；in-turn 更新在轨迹层证实（file_change 于 3/5/7 轮） |
| Harness | 十轮会话持续、6/6×10 轮工具结果关联、trace 完整、进程与凭证边界全部成立 |
| 接口/环境 | codex 0.145 `file_change` 不暴露为 tool 事件 → 官方 in-turn 变更判据不可达（登记为接口级观测限制）；fallback model metadata 注意项复现 |
| 采集 | persist 时序缺陷属 W3 工程问题，已修复并补全证据；不影响运行真实性 |

## 六、移交与待裁决项（沿用 + 新增）

- 工作站 `chatanywhere.key` 留存/删除、SSH `204` 别名密钥更新：仍待主对话裁决（见 Worker1 协作材料）。
- 新增待裁决：E6 本地适配实验（`tracetrial-e6-local-adapter-probe` 设计已登记，需授权后方可执行真实运行）；V1 post-tool 判据的 interface_blocked 预登记是否落定。
- E7 复核结论：官方评分 1/9（Harness 0/5 + Agent 1/4）为唯一有效口径，「2/9」系进度转述笔误；评分器校准发现见 `e7-score-review-20261215.md` 与 `tools/e7-scorer-calibration/`。
