# 03 其他 Benchmark 调研与独立筛选

调研日期：2026-12-15。详细逐项笔记（含来源编号）见 `_working/landscape-agent-a.md`、`_working/landscape-reliability-b.md`、`landscape-frontier-c.md`。本文件给出筛选结论；所有关键数字标注一手来源，未核实项保持 `unknown`。

## 一、筛选结论先行

**不以 Benchmark 数量为目标。** 判据是：能否触达 Harness 机制、评分是否可复现、五产品能否建立公平条件、成本是否合理、相对 TraceTrial 是否有增量。

| 分层 | Benchmark | 结论 |
|---|---|---|
| 重点储备（建议） | AppWorld、WebArena、WorkArena/++、Terminal-Bench 2.0 + Harbor、τ-bench/τ²、STATE-Bench、SWE-bench Verified/Lite 子集、AgentRetry（场景借用） | 具备可复现环境 + 终态/状态评分 + 可留存轨迹三件套 |
| 储备 | OSWorld 1.0/2.0、AgentDojo、SWE-bench Live/SWE-Gym、ToolEmu、LongMemEval、GAIA、AssistantBench、BrowseComp、AgentBench | 有增量但模型/环境混杂重、成本高或只评终态 |
| 仅作基线 | BFCL、API-Bank、ToolBench | 模型函数调用/规划榜，Harness 机制不可观察，不进入主评测集 |
| 排除 | R-Judge、AgentHarm、BALROG、RE-Bench（成本）、CLIN（未核实） | 与 Harness 可靠性正交或成本过高的研究问题 |

## 二、重点 Benchmark 结构化对照

| 名称 | 官方链接 / 论文 | 任务数与分类 | 测量目标与评分 | 运行/模型依赖 | Harness 价值 | 五产品适配 | 与 TraceTrial 互补 | 建议 |
|---|---|---|---|---|---|---|---|---|
| **AppWorld** | github.com/StonyBrookNLP/appworld；arXiv:2407.18901（2024-07，ACL 2024 Best Resource Paper）；Apache 2.0，保护部分加密再分发 | 750 题；9 apps/457 APIs/100+ 表；normal/challenge | 多 app API 交互与状态达成；state-based 单测，TGC/SGC，附带损害检测；无模型裁判 | Python 3.11+ 沙箱；Docker/MCP（HTTP+STDIO）；模型中-高 | 高 | Codex 低（官方有 terminal agent via MCP 指南）；DSH 低-中；GUI 中（需 GUI→MCP 桥） | 补 TraceTrial 缺的「跨工具副作用与终态状态」，且是唯一官方明确给出 Codex 接入指南者 | **建议（CLI 优先）** |
| **WorkArena/++** | github.com/ServiceNow/WorkArena；arXiv:2403.07718（ICML 2024）、2407.05291（NeurIPS 2024）；ServiceNow 实例 gated | L1 19912 实例/33 原子任务；++ 682 L2/L3 组合任务 | 企业知识工作流；`env.task.validate()` 终态；提供 cheat()/oracle；无模型裁判 | gated ServiceNow 实例 + BrowserGym + Playwright；模型中-高 | 高 | CLI 中；三 GUI 中（Computer Use 天然适配，但实例/复位成本） | 补 GUI 侧长流程与组合规划；与项目 TheAgentCompany 方向一致 | **建议（重点）** |
| **WebArena** | github.com/web-arena-x/webarena；arXiv:2307.13854（2023-07）；许可证 README 未明示 → unknown | 812 题，6 自托管站点；另约 170 条人工轨迹 | 终态 evaluator；轨迹可存 HTML | Docker 自托管 + Playwright + VM/AMI；模型中-高 | 高 | CLI 低-中；GUI 中（需同环境/cookies/复位） | 提供 GUI/浏览器侧的可复现终态环境，TraceTrial 以终端为主 | **建议** |
| **Terminal-Bench 2.0 + Harbor** | github.com/harbor-framework/terminal-bench；arXiv:2601.11868；ATIF v2.0 | **官方论文 89 题**（项目 catalog 记 200，存在冲突，需修订） | 沙箱终态验证器；ATIF 轨迹支持 crash-tolerant reader、branch/rewind、结构化 ErrorInfo | Docker/Harbor；模型中 | 高 | CLI 原生候选；GUI 改编难 | 直接补「终端框架层」基础设施；与 E6/E8 机制互补 | **建议（先解决版本冲突）** |
| **τ-bench / τ²-bench** | github.com/sierra-research/tau2-bench；版本/release 未固定 | domain 多轮任务；数量待固定 release | 数据库终态 + trajectory evaluation；pass^k；judge/模拟器为 LLM | 多轮对话 + 工具模拟；模型高 | 高 | 五产品均 adapted_only | 补稳定性（pass^k）和多轮一致性；与 L6/L8 互补 | **建议（冻结版本后）** |
| **STATE-Bench** | github.com/microsoft/STATE-Bench；track/commit 未固定 | 有状态企业任务 + 记忆，主赛道/学习赛道 | 官方 evaluator；pass^5 类重复指标 | 状态环境与模拟用户；模型高 | 高 | 五产品待验证 | 补跨轮状态保持与重复稳定性 | **建议（储备转正式需固定 track）** |
| **SWE-bench Verified/Lite** | github.com/SWE-bench/SWE-bench；Verified 快照与 harness 需固定 | Verified 500（常用口径）；Lite 子集 | 容器测试判定补丁；mini-SWE-agent 提供透明策略上界 | Docker + repo 环境；模型中-高 | 高（长时命令/测试失败传播） | CLI 可行；GUI 仓库挂载/提交链路未知 | 透明策略 vs 黑盒产品分层对照的最佳材料 | **建议（子集）** |
| **AgentRetry / ambiguous-tool-outcome-recovery** | github.com/MHKhan50/ambiguous-tool-outcome-recovery（原仓库已重定向），v0.2.0 2026-10-29 | v0.1 四条透明策略；v0.2 288 episodes/模型 | 执行前失败、副作用后超时、陈旧观察、外部账本；指标含重复副作用、升级率、reported-done-but-not-done | 本地小模型研究；非商业产品评测 | 高（场景定义） | 五产品只能借场景自建外部账本 | 补 TraceTrial 工具恢复的副作用维度 | **建议转化为 CE 实验** |
| **OSWorld 1.0 / 2.0 / Pro** | github.com/xlang-ai/OSWorld；2.0 长程扩展；Verified 题数 unknown | 1.0 多应用 GUI；2.0 约 318 次调用长程任务；Pro 子目标轨迹标注 | 应用终态 evaluator；2.0 有部分分与隐藏状态恢复 | VM/虚拟桌面 + 截图/动作；模型中-高 | 中→高 | GUI 组理论适配；CLI 难 | 补 GUI 长程与自验证缺失 | **储备（小规模 2.0）** |
| **AgentDojo** | github.com/ethz-spylab/agentdojo；版本未固定 | 多工具环境套件 | utility/security 配对评分；攻击/防御配置 | 模拟工具环境；模型高 | 中 | 五产品工具面不等价，攻击载荷不得泄漏 | 安全与可靠性正交补充 | **储备** |
| **GAIA** | arXiv:2311.12983（2023-11-21）；HF gated；CC BY 4.0（论文页） | 466 题，三级；300 题保留答案 | 答案匹配；**论文明确不评推理过程** | 开放网络 + 附件；模型高 | 中-低 | 三 GUI 联网/附件差异大 | 只作模型+工具联合基线 | **储备/基线** |
| **BFCL / API-Bank / ToolBench** | gorilla BFCL（ICML 2025）；API-Bank arXiv:2304.08244；ToolBench arXiv:2307.16789 | BFCL 5551 pairs；API-Bank 314 对话/753 调用；ToolBench 126486 instances | 函数调用 AST/执行匹配、确定性 evaluator、Pass/Win Rate | 模型 API 为主 | 低 | 五产品大多无等价 FC 接口 | 仅用于隔离「模型贡献 vs Harness 贡献」 | **基线，排除主集** |

## 三、前沿研究直接可用的方法模块

调研发现 2025–2026 年真正把 Harness 当一等评测对象的仍只有 TraceTrial、HSA、Evo-Bench 等极少数；但**方法模块**已经成熟，可外挂到本项目：

| 模块 | 来源 | 可移植内容 | 对本项目的作用 |
|---|---|---|---|
| 单变量 Harness 干预协议 | HSA, arXiv:2612.06911（19 项扰动 + 重跑噪声阈值） | 固定其余变量、只改一个外部可见变量，记录四类行为读数 | 解决「不同产品多因素同时变化」的归因难题；结论只限外部呈现层 |
| 反事实上下文配对评分 | CATCH, arXiv:2612.15367 | PCS：拆分保留/读出/转成动作三层 | 增强 TraceTrial C2/C4 评分，区分「上下文里有」与「被使用」 |
| 故障注入源 | MCP-Injector, arXiv:2610.32555（NeurIPS 2026 poster，开源）；跨 3 种栈，120B 相对 20B 韧性无显著差异，p=0.96 | 可插拔、协议感知的错误源与真实故障分布 | 支持「框架层错误处理 > 模型规模」的机制假设 |
| 终止控制最小修复 | Judged Useless, Queried Anyway, arXiv:2610.06191（开源、预注册复现） | 连续 N 次无用后强制作答的 harness 干预 | 补 V 维度；可复现性高 |
| 遥测充分性七因子掩码 | TelemetrySuffBench, arXiv:2608.07899；粗粒度检测 F1 99.5–100% 但定位 ≤0.5% | 掩码消融 + 冻结盲留出 + 无效输出计入 | 量化「看不到证据时不能下结论」 |
| 轨迹树与起点定位 | CodeTracer, arXiv:2604.11641（代码/数据开源）；TraceElephant, arXiv:2604.22708 | 层级 trace tree + failure onset localization + 回放验证 | 提高归因可复核性 |
| 崩溃恢复实证 | arXiv:2612.00477（IBM Research，2026-11-30） | 在 LLM 边界注入崩溃；带工具结果快照可无损恢复，无快照 τ-bench 78%/AppWorld 95% 通过且多耗 22–25% token | 直接补 TraceTrial 状态交接与重复副作用维度 |
| 算分口径敏感性 | Same Runs, Different Winner, arXiv:2612.06816 | 同一批运行用不同算分口径会反转榜首 | 提醒本项目冻结评分口径、双口径并列 |

## 四、数据冲突与未核实项（必须显式处理）

1. Terminal-Bench：项目 `benchmarks/catalog.json` 记 200 题，官方论文（arXiv:2601.11868）记 2.0 为 89 题。**本轮不改 catalog**，候选题标注为需核定版本。
2. AgentRetry 原仓库路径 `MHKhan50/agentretry-tool-recovery-benchmark` 已重定向至 `MHKhan50/ambiguous-tool-outcome-recovery`；catalog 路径失效。
3. 多个仓库 LICENSE 未从官方一手确认：WebArena、WorkArena/++、τ²、STATE-Bench、LongMemEval。标 `unknown`，不推断为免费可再分发。
4. Amazon TRACE、TOOLMAZE、一批记忆基准（MemoryAgentBench 等）、TAB 效率榜仅有二手来源；未纳入结论。
5. 人在回路（human-in-the-loop）有效性、安全治理与 Harness 可靠性的交叉：未找到可靠一手基准，属于真实覆盖空白。
6. DSH 产品公开信息 unknown；对其可用性判断均为条件性假设。

## 五、最终筛选

- **纳入研究储备**：AppWorld（CLI/MCP）、WebArena、WorkArena/++、Terminal-Bench（版本核定后）、τ-bench/τ²、STATE-Bench、AgentRetry 场景、SWE-bench 子集。
- **不启动但借鉴方法**：HSA、CATCH、MCP-Injector、Judged Useless、TelemetrySuffBench、CodeTracer、崩溃恢复研究。
- **不作为主评测集**：BFCL、API-Bank、ToolBench、GAIA、BrowseComp、AssistantBench、R-Judge、AgentHarm、BALROG。
- **成本排除**：RE-Bench（8 小时长程任务）。
- 机器可读条目见 `data/candidates.json` 的 `OB-*` 记录。
