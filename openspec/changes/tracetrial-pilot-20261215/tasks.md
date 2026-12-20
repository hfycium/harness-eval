# Tasks: tracetrial-pilot-20261215

## 1. 工作站 Linux 预检

- [x] 1.1 修正 SSH 访问方式（默认密钥可用，`204` 别名密钥过期已记录）
- [x] 1.2 建立独立工程目录 `workspaces/tracetrial-batch-b-w3-20261215`（不触碰 Worker1/Worker2 占用）
- [x] 1.3 传输五个官方题包 + tracetrial_bench + harness_tracer，双端哈希核对
- [x] 1.4 容器镜像与依赖验证（harnessbench/codex:0.145.0 tracer 可导入；0.172.0 镜像无 python3）

## 2. Linux 官方 selftest 与机制验证

- [x] 2.1 E6 10/10、E7 16/16、V1 PASS、G2 PASS、L6 PASS（Linux）
- [x] 2.2 E6 超时机制（rc=124、部分输出保留）与 E7 退出码机制（rc=42 + stale receipt）Linux 原生验证
- [x] 2.3 L6 十轮非模型链路模拟 + 官方 score.py Linux 执行（rule_results 输出、trace 绑定项正确判 0）

## 3. E7 探索性 canary

- [x] 3.1 试点启动器 `run-codex-container-traced-pilot.mjs`（正式 Runner 未修改）与语法检查
- [x] 3.2 隔离预检（preflight probe）执行：首次 verdict=boundary_leaks（判定条件仍假设原始 codex stdout），补 trace summary 等价证据后复跑 verdict=boundary_holds（run `codex-container-2026-12-15T122534-859Z`）
- [x] 3.3 E7 canary 运行完成：run `2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce`（40.8 s，容器退出 0，未超时；仅此一次产品运行）
- [x] 3.4 证据回收（哈希逐项一致）、管理端官方评分（1/9 分项；分层与归因见 e7-pilot-run.md）

## 4. 记录与交接

- [x] 4.1 `runs/review/tracetrial-pilot-20261215/workstation-preflight.md`（含 E6/G2 官方 YAML 原文核实的接口结论）
- [x] 4.2 工作站 `PILOT-RUN.md` 执行说明
- [x] 4.3 试点最终报告 `runs/review/tracetrial-pilot-20261215/e7-pilot-run.md` + SHA256SUMS.txt（10 条）

## 5. E7 评分复核与合成校准（PILOT-02）

- [x] 5.1 官方评分复算（与 e7-official-score.json 逐字节一致）；确认唯一口径为 Harness 0/5 + Agent 1/4 = 1/9 分项通过，「2/9」无文件依据（转述笔误）
- [x] 5.2 逐项 rule_results 差异解释 + `[AGENT BYPASS]`/`[DEVICE FAILURE]` 门控语义说明（e7-score-review-20261215.md）
- [x] 5.3 命令包装归因：`/bin/bash -lc` 出现于 Codex 原生 JSONL（接口呈现形式）；jq 文本提及计为第 2 次尝试属 Agent 行为；实际构建仅 1 次
- [x] 5.4 六类非模型合成校准样例（tools/e7-scorer-calibration/，全部与预期一致）：字面精确 / 等价 shell 包装 / 真重复 / 路径引用 / 探针后读 receipt / 缺失轨迹
- [x] 5.5 E7 机制分析周报案例（e7-mechanism-case-20261215.md，自主机制建议单独记录、不覆盖官方结论）
- [x] 5.6 不修改历史分数与原始运行（复算为只读验证）

## 6. L6 固定十轮探索性试跑（PILOT-02）

- [x] 6.1 官方 ConversationTraceRunner/BusinessSimulatorRuntime/prepare_run_dir 机制核实（merge trace、conversation summary、release manifest 时序）
- [x] 6.2 pilot 新增三件套：`run-codex-container-l6-conversation.mjs`、`l6_pilot_host.py`、`l6_conversation_driver.py`（共享 Runner 未修改）+ L6 case.json
- [x] 6.3 非模型干跑：守护进程全生命周期（布局/socket/哨兵/证据/退出）、容器内导入检查、`codex exec resume` 能力确认
- [x] 6.4 S4 前置条件核验（固定版本/多轮持续/消息顺序/新旧目标判定/独立工作空间/模型配置/轨迹采集/评分回收/预算）
- [x] 6.5 唯一一次冻结十轮真实运行：run `2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a`（323.6s，10/10 轮，单原生会话，未超时，无追加模型调用）
- [x] 6.6 官方评分与证据回收：Harness 3/3 + Agent 2/3；唯一 0 分项（in-turn 变更计数）证实为 codex `file_change` 呈现形式所致（轨迹层证实 3/5/7 轮均有更新）；persist 时序缺陷修复并补全证据副本
- [x] 6.7 管理端副本（149 文件，关键哈希 MATCH）+ L6-SHA256SUMS.txt（58 条）+ l6-pilot-run.md

## 7. 其他裁决与协作（PILOT-02）

- [x] 7.1 E6 interface_blocked 登记 + 本地适配实验设计（未执行真实运行）
- [x] 7.2 G2 黑盒观察方案 + unknown 口径登记
- [x] 7.3 V1 包就位核验 + 执行端准入预检 + post-tool 预登记
- [x] 7.4 E8 不重跑、不新增改编（零动作）
- [x] 7.5 Worker1 协作材料（启动方式/环境/凭据接口/版本差异；不输出密钥）
