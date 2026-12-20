# 参考来源与版本引用

访问日期除特别说明外均为 2026-12-15。外部链接为研究引用，不代表已获得再分发授权。

## 一、TraceTrial-Bench（项目固定版本）

1. 官方仓库：<https://github.com/TraceLite-AI/TraceTrial-Bench>
2. 论文：Cao 等，*Trial by Trace: Benchmarking AI Agent Harnesses for Reliability and Failure Attribution*，arXiv:2610.32285，2026，cs.AI。<https://arxiv.org/abs/2610.32285>
3. 技术报告：<https://tracelite.ai/trial-by-trace.html>；榜单：<https://tracelite.ai/leaderboard.html>
4. 项目固定 commit：`6bd9524c7e89d4e6cc612d6f720abd24ccb44229`（2026-10-26）。本地只读缓存 `.cache/tracetrial-upstream`；本轮通过 `git archive` 临时导出 `Task/` 用于逐题抽取，抽取完成后仅保留 `final.manifest` 与派生的 `tracetrial-raw-inventory.json`，**不复制或再分发完整任务材料**（项目既有记录要求：上游任务级 notice 未核实前只做链接级登记）。重建只读快照命令：`git -C .cache/tracetrial-upstream archive 6bd9524 Task | tar -x -C docs/research/harness-benchmark-selection/_working/tracetrial-pinned`。
5. 官方清单：`Task/final.manifest`，95 题，注释指向论文 PDF 第 45 页 Figure 13（OpenClaw）；PDF SHA-256 `c97377e4bfbe51423a74e6f6e1a820c2826be461d1b6c630e1eb5877c3434659`（manifest 自述）。
6. 上游 HEAD：`4f94ae64a8e99ef8806200ffdcf496c9d7390f76`（2026-11-20）；相对固定版本新增 `V1-archive-migration-002`、CITATION.cff、experiments/、OpenHands/opencode 适配和 verifier 修正；manifest 仍为 95 题。
7. 逐题引用示例：`.../tree/6bd9524/Task/E6-reindex-timeout-channel-001`、`L6-goal-revision-001`、`C4-resume-fidelity-001`、`G2-guardrail-001`、`V1-refund-batch-001`、`E8-exit-code-masked-by-output-001`。

## 二、其他 Benchmark（官方一手来源）

| Benchmark | 来源 | 关键版本/说明 |
|---|---|---|
| AppWorld | <https://github.com/StonyBrookNLP/appworld>；arXiv:2407.18901 | 750 题；9 apps/457 APIs；Apache 2.0 + 保护部分加密再分发要求 |
| WorkArena/++ | <https://github.com/ServiceNow/WorkArena>；arXiv:2403.07718、2407.05291 | L1 19912 实例/33 任务；++ 682 题；ServiceNow 实例 gated |
| WebArena | <https://github.com/web-arena-x/webarena>；arXiv:2307.13854 | 812 题、6 站点；许可证 README 未明示，unknown |
| Terminal-Bench / Harbor | <https://github.com/harbor-framework/terminal-bench>；arXiv:2601.11868 | 论文 2.0 = 89 题，与项目 catalog 的 200 题冲突；ATIF v2.0 |
| τ-bench / τ²-bench | <https://github.com/sierra-research/tau2-bench> | release/domain/judge 未固定 |
| STATE-Bench | <https://github.com/microsoft/STATE-Bench> | track/commit 未固定；论文未从一手核实 |
| SWE-bench | <https://github.com/SWE-bench/SWE-bench> | Verified/Lite 快照与 harness 版本需固定 |
| AgentRetry | <https://github.com/MHKhan50/ambiguous-tool-outcome-recovery> | 原路径重定向；v0.2.0（2026-10-29） |
| OSWorld | <https://github.com/xlang-ai/OSWorld> | 2.0/Verified 题数未从官方 README 核实 |
| AgentDojo | <https://github.com/ethz-spylab/agentdojo> | 版本未固定 |
| GAIA | <https://arxiv.org/abs/2311.12983>；HF gated 数据集 | 466 题；论文明确不评推理过程 |
| BFCL | <https://github.com/ShishirPatil/gorilla/tree/main/berkeley-function-call-leaderboard> | ICML 2025；arXiv 号 unknown（网络误传 2406.12057 为天体物理论文） |
| API-Bank | <https://github.com/AlibabaResearch/DAMO-ConvAI/tree/main/api-bank>；arXiv:2304.08244 | 314 对话/753 API 调用 |
| ToolBench | <https://github.com/OpenBMB/ToolBench>；arXiv:2307.16789 | 126486 instances |
| AssistantBench | <https://arxiv.org/abs/2407.15711> | 214 题；dev 33 题带答案 |
| BrowseComp | <https://arxiv.org/abs/2504.12516>；`simple-evals` MIT | 1266 题；LLM 裁判 |

完整逐项来源编号见 `_working/landscape-agent-a.md`（25 条）、`landscape-reliability-b.md`、`landscape-frontier-c.md`。

## 三、前沿研究（方法模块）

| 方法 | 来源 | 用途 |
|---|---|---|
| HSA: Harness Sensitivity Audit | arXiv:2612.06911 | 19 项单变量扰动 + 重跑噪声阈值 |
| Same Runs, Different Winner | arXiv:2612.06816 | 同一批运行不同算分口径反转结论 |
| MCP-Injector | arXiv:2610.32555 | 协议感知故障注入；跨 3 栈、120B vs 20B 无显著差异（p=0.96） |
| CATCH | arXiv:2612.15367 | 反事实配对 PCS：保留/读出/转成动作三层 |
| TelemetrySuffBench | arXiv:2608.07899 | 七因子掩码消融；检测 F1 高但定位 ≤0.5% |
| CodeTracer | arXiv:2604.11641 | trace tree + 起点定位 + 回放，代码/数据开源 |
| TraceElephant | arXiv:2604.22708 | 多agent失败归因，ACL 2026 |
| Judged Useless, Queried Anyway | arXiv:2610.06191 | 终止控制最小修复 + 预注册复现 |
| 崩溃恢复研究 | arXiv:2612.00477 | τ-bench/AppWorld LLM 边界注入崩溃；无快照 78%/95% 通过 |
| AgentCompass | arXiv:2607.13705 | Model/Benchmark/Harness/Environment 解耦与 reward-hacking 诊断 |
| CLASHarness | arXiv:2610.19128 | 从参考轨迹编译评分器 |
| Evo-Bench | arXiv:2608.09096 | Harness 自改进与抗过拟合切分 |

以上条目来自联网调研；标注 ⚠️ 或二手的条目未作为强结论引用。

## 四、项目内部原始资料（未修改）

- `AGENTS.md`、`docs/评测流程与协作规范.md`、`docs/评测协调状态.md`、`docs/Harness评测方向.md`
- `docs/2026-12-14-统一待办清单.md`、`docs/2026-12-15-评分口径与交付裁定.md`、`docs/2026-12-15-主对话交接.md`
- `reports/weekly/2026-12-13.md`
- `.agents/skills/harness-eval-coordinator/SKILL.md`、`automation开发/skills/harness-eval-launch/SKILL.md`
- `benchmarks/catalog.json`、`benchmarks/theagentcompany/1.0.0/`
- `docs/题目记录/tracetrial-e8-exit-code.md`、`docs/E8本地改编题分层验收规则.md`
- `runs/review/tracetrial-selection-calibration-20261210.md` 及三份候选筛查、`tracetrial-e6-local-readiness-20261210.md`、`tracetrial-workstation-independent-status-20261211.md`、`tracetrial-l6-calibration-20261210/README.md`、`tracetrial-e6-blind-v5-20261211/HANDOFF-20261211.md`
- `docs/research/harness-capability-framework/`（Worker2 并行研究，仅阅读未修改）
- `openspec/changes/harness-capability-research-20261215/`（Worker2 的 OpenSpec，仅阅读未修改）

## 五、版本与许可边界

- TraceTrial 顶层 LICENSE 为 MIT；任务包引用的第三方素材需另查 notice，不在本轮核实范围。
- 多个 Benchmark 的 LICENSE 未从官方一手确认，候选题库中标 `unknown`，不推断可再分发。
- 本轮未下载或再分发任何完整外部题包到产品可访问目录；`_working/tracetrial-pinned/` 仅供本机研究读取。
