# Agent Harness / Scaffold Evaluation 前沿调研笔记（子代理 C）

- **访问/核实日期**：2026-12-15
- **范围**：2025–2026 年论文与开源项目，围绕 9 个指定方向；所有 URL 均在该日期访问。
- **核实约定**：标注 ✅ 的条目已直接打开 `arxiv.org/abs/...` 页面核对标题、日期、摘要与代码链接；标注 ⚠️ 的条目仅有二手来源（聚合站/新闻/GitHub 列表），数字与标题需复核实。绝不编造：无法核实者写 `unknown`。
- **目的**：为本项目（Codex、DSH、WorkBuddy、豆包工作、元宝）选择可与 TraceTrial-Bench 互补的评测/机制实验来源。
- **产品判断的通用前提**：除 Codex（终端/代码型 Agent）、WorkBuddy（通用工作 Agent）、豆包工作（办公/工作 Agent）、元宝（对话+工具型）的公开常识外，**DSH 的产品形态 unknown**，下文对 DSH 的判断以"通用任务型 Agent"为假设，若实际不同需复核。

---

## 0. 参照系：TraceTrial-Bench（已核实 ✅）

**Trial by Trace: Benchmarking AI Agent Harnesses for Reliability and Failure Attribution**，arXiv:2610.32285，2026-10-23 提交，cs.AI。
来源：https://arxiv.org/abs/2610.32285 ｜ 项目页：https://tracelite.ai/trial-by-trace ｜ 代码：https://github.com/TraceLite-AI/TraceTrial-Bench

- 将 Harness 可靠性拆为 **7 个组件**：context / execution / governance / lifecycle / observability / tools / verification。
- 95 个专家级、机制导向任务，具备可执行或基于状态的 ground truth；保留各 Harness 原生行为，做语义等价比较。
- 三个核心模块：**TT**（Trajectory Tracing，轨迹采集）、**MEA**（Multi-source Evidence Acquisition，来自 agent 上下文/harness/环境的多源证据）、**FA**（Failure Attribution，显式机制链的运行级归因）。
- 两层评估：agent 表现与 harness 可靠性**分别打分**。4 harness × 9 model × 95 task = 3,420 runs；harness 宏观分 59.8%–72.0%；**31.1% 的运行任务成功但至少一项 harness 判据失败**。
- 本项目定位：这是目前唯一把"执行框架本身"作为一等评测对象、且开源了完整评分链路的工作。下文所有工作都相对它讨论互补性。

---

## 1. Agent Harness Evaluation / Agent Scaffold Evaluation

> 检索词：agent harness evaluation benchmark / scaffold evaluation / harness sensitivity / harness evolution (2025–2026)

### 1.1 Evo-Bench: Can Language Models Improve Agent Harness? ✅
arXiv:2608.09096，2026-08-10（v2 08-11），cs.CL。https://arxiv.org/abs/2608.09096
- **解决什么**：以往评测只测静态解题，不测"模型自主改造自己的 Harness（harness evolution）"的能力。
- **测量机制**：给模型一个极简 CodeAct 种子 harness（shell 执行 + 作答完成），让它在数千行代码库上迭代编辑/调试/提交补丁，以下游性能提升幅度计分。
- **评估方法**：规则/执行结果（下游 benchmark 分数增量）；用 harness 引导的构建流程做敏感度感知分层划分，分离"改 harness 的技能"与基座强弱/过拟合。608 任务（160 验证 / 448 评估；源含 BrowseComp、HLE、GDPval、APEX-Agents、Claw-Eval —— 均为名单外新名字）。
- **开源**：论文未给代码链接，unknown（二手来源称有 GitHub 镜像说明，未核实）。
- **可用性**：**中**。Codex/WorkBuddy 具备代码执行与长程编辑，可复用其"敏感度分层 + 验证/评估切分"方法；豆包工作/元宝/DSH 若不支持自我改造 harness 则只能借方法不能跑任务。
- **与 TraceTrial 互补**：TraceTrial 评"给定 harness 的可靠性"，Evo-Bench 评"harness 被自主改进的能力"，两端相加覆盖 harness 的静态诊断与动态演化；其分层划分思路可强化 TraceTrial 任务集的抗过拟合设计。

### 1.2 What Are We Actually Measuring? A Harness Sensitivity Audit (HSA) ✅
arXiv:2612.06911，2026-12-04（v2 12-08），cs.AI。https://arxiv.org/abs/2612.06911
- **解决什么**：单一 TSR 掩盖 harness 设置对结果的巨大影响；同一 Agent 换 harness 跑分可差很多。
- **测量机制**：可复用审计协议，**每次只改一个 harness 设置（7 类共 19 项）**，同时读 TSR 与四类行为：route（调用哪些工具）、grounding（取值是否来自观测数据）、verification（是否复查失败）、recovery（是否取回缺失数据）。改动只有超过未改 harness 重跑噪声才算有效。
- **评估方法**：规则 + 行为轨迹审计；在 SOP-Bench 上跑 5 家族 11 模型；另在 4 个基准与 τ²-bench 上验证效应依任务/模型而变。论文数字：30 个相似工具并列使 TSR 最多降 9pp、打乱混入降 24pp；Agent 在 **94–100%** 运行中填入不可能知道的字段；一条简短重查询规则挽回 **57–70%** 瞬时空结果损失的成功率。
- **开源**：论文页未列代码链接，unknown。
- **可用性**：**高**（五款皆可用）。这是本项目最容易直接复用的一套"harness 干预 → 行为读数"协议：把 Codex/WorkBuddy/豆包工作/元宝/DSH 各自当一种 harness，对其做 19 项单变量扰动并读四类行为，即可产出与 TraceTrial 同构但更可操作的对照数据。
- **与 TraceTrial 互补**：TraceTrial 用机制任务一次测 7 组件；HSA 用"单变量扰动 + 噪声阈值"给出**因果敏感度**与可直接落地的修复规则（重查询、abstain），补上 TraceTrial 缺少的干预实验与修复验证。

### 1.3 Same Runs, Different Winner: Step-Limit Leaderboards Can Pick the Wrong Coding Agent ✅
arXiv:2612.06816，2026-12-04，cs.AI/cs.SE，AAAI-27 Workshop on Agentic Software Engineering。https://arxiv.org/abs/2612.06816
- **解决什么**：步数上限下的榜单用"是否按时提交"算分，忽略 agent 已留在仓库里、实际能通过测试的代码，导致排名反转。
- **测量机制**：同一批运行用两套算分：completion-only vs **stopped-state score**（按停下时的磁盘状态评分）。预注册实验：150 道 SWE-bench Verified、两套 harness、真实 30 步上限。结果：completion-only 下 GPT-5.4-mini 领先 22/32 分，stopped-state 下 MiniMax-M3 反超 13/20 分；4 个 95% CI 均不含 0。
- **评估方法**：规则（隐藏测试）+ 重放系统 **CURVE**（每步快照仓库或重放日志），一次长跑可得到所有更小上限的分数。
- **开源**：论文未列代码链接，unknown。
- **可用性**：**高**（尤其 Codex/WorkBuddy/DSH 这类有文件工作区的产品；豆包工作/元宝若产出物不入文件系统则中）。它提醒本项目：TraceTrial 的判据必须区分"框架枯燥地停了"与"状态已正确"。
- **与 TraceTrial 互补**：补上 **评分规则本身**作为混淆变量；建议在 TraceTrial 报告里加入 stopped-state 口径与每步快照，避免把 harness 的提交/终止策略误判为能力差异。

---

## 2. Agent Execution Reliability / Long-horizon Task Reliability

### 2.1 The Illusion of Diminishing Returns: Measuring Long Horizon Execution in LLMs ✅
arXiv:2509.09677，2025-09-11（v3 2026-03-13），**ICLR 2026**，cs.AI。https://arxiv.org/abs/2509.09677
- **解决什么**：把"执行能力"从知识与规划中剥离出来单独测量（字典与 key 都在上下文里，已知且无需规划），解释为何简单任务变长就失败。
- **测量机制**：Retrieve-Then-Compose；逐步/每轮/任务准确率与"horizon 长度"；反事实注入错误历史发现 **self-conditioning**（上下文含自身过往错误时，后续更易错），thinking 模式可缓解。论文给出 horizon ≈ ln(s)/ln(p) 的单步精度指数放大关系，并在 frontier 模型上给出单轮可执行步数（GPT-5 thinking 2176、Claude-4 Sonnet 432、Grok 4 384、Gemini 2.5 Pro 120）。
- **评估方法**：规则（确定性数值任务）+ 反事实对照实验，**纯评测/测量论文，无训练目标**。
- **开源**：论文列出 alphaXiv/CatalyzeX 等自动链接，但未声明官方代码，unknown。
- **可用性**：**中**。五款产品都不是纯数值执行器，但其"隔离执行 + 反事实注入错误历史 + horizon 度量"三件套可直接 hack 进 TraceTrial 的 execution/lifecycle 组件，作为机制级子测试。
- **与 TraceTrial 互补**：TraceTrial 的 95 个机制任务偏"框架判据是否成立"；本文提供**可量化的执行可靠性曲线与错误自条件效应**，可解释为何某些 harness（错误不清理/上下文滚动方式差）在长任务上崩塌。

### 2.2 UltraHorizon: Benchmarking Agent Capabilities in Ultra Long-Horizon Scenarios ⚠️
arXiv:2509.21766，2025-09-26，cs.AI/cs.CL。二手来源：https://mlsanity.com/paper/2509.21766 ｜ 代码：https://github.com/StarDewXXX/UltraHorizon（未直接核实）
- **解决什么**：现有多为短程、完全可观测任务；真实任务长程且部分可观测。
- **测量机制**：三种环境下的探索任务；最重设定 200k+ tokens、400+ 工具调用；识别 **8 类错误**并归因到 in-context locking 与功能性能力缺口两类主因。
- **评估方法**：轨迹人工分析 + 结果评分；人类对照。
- **开源**：二手称代码将放出，状态 unknown。
- **可用性**：**中**（Codex/WorkBuddy/DSH 可跑长程探索；豆包工作/元宝受场景限制）。其 8 类错误分类可作为 TraceTrial FA 模块机制链的候选标签。
- **与 TraceTrial 互补**：提供长程失败模式 taxonomy 与"轨迹平均 200k token"的压力量级，补 TraceTrial 短程机制任务的覆盖。

### 2.3 Vending-Bench: A Benchmark for Long-Term Coherence of Autonomous Agents ✅
arXiv:2502.15840，2025-02。https://arxiv.org/abs/2502.15840
- **解决什么**：长时段一致性；单次简单但持续运行会 derail（误解配送、忘记订单、陷入 meltdown 循环）。
- **测量机制**：模拟经营自动售货机，单次运行 >20M tokens；看盈利、崩溃/失控循环与高方差；发现失败与上下文窗口填满无明确相关。
- **评估方法**：规则（环境状态：库存/定价/资金）。
- **开源**：unknown（本轮未打开代码链接）。
- **可用性**：**低-中**。场景与五款产品的实际工作负载差异大，但其"忘记承诺/循环失控"的检测思路可用于 TraceTrial lifecycle 组件。
- **与 TraceTrial 互补**：证明"最终任务未失败≠过程无问题"的反例类型，与 TraceTrial 的 31.1% 成功但 harness 失败相呼应。

---

## 3. Agent Tool Failure Recovery / Fault Injection

> 这是与 Harness 可靠性最直接相关的方向：故障注入是"机制导向"评测的天然手段。

### 3.1 Tool-Calling LLM Agents Under Realistic MCP Faults: Scale Does Not Purchase Fault Tolerance（MCP-Injector）✅
arXiv:2610.32555，2026-10-23，**NeurIPS 2026 (poster)**，cs.SE/cs.AI。https://arxiv.org/abs/2610.32555
代码/数据：https://gitlab.com/uniluxembourg/snt/sedan/papers/mcp-injector ｜ Zenodo：https://doi.org/10.5281/zenodo.23573765
- **解决什么**：现有基准假设工具永远正确及时；缺真实工具故障下的鲁棒性评测。
- **测量机制**：即插即用、协议感知的 MCP 故障注入中间件，支持 permanent/transient/intermittent 与可复现种子调度；故障模型由 **1,774 个开源 MCP 仓库的 57,240 条 issue/PR** 挖掘出的"故障类型×持续性"分布校准（永久故障占 91.3% 的压力配置）。1,350 个实验单元 = 2 骨干(20B/120B) × 3 agent 栈(自研 plan-and-execute / OpenAI Agents SDK / LangChain) × 3 注入条件 × 3 种子。
- **评估方法**：规则（MCP-Bench 评分器 0–10）+ 配对 resilience-ratio 与混合效应模型。结果：得分 8.08→3.23（降 60%）；120B 未比 20B 更抗故障（p=0.96，完成率 91.1% vs 95.6%）；**不同 agent 栈吸收故障能力差异明显**。
- **开源**：**是**（GitLab + Zenodo 存档）。
- **可用性**：**高**。这是"框架层错误处理比模型规模更重要"的最强一手证据，且中间件可插拔——对 Codex/WorkBuddy/DSH（有工具调用链）几乎可直接移植；豆包工作/元宝若用 MCP 类协议同样适用，否则需适配。
- **与 TraceTrial 互补**：给 TraceTrial 的 tools 组件补上**可控、可复现、有真实分布依据的故障注入源**，以及"跨框架对比"的实验范式（TraceTrial 目前对比 4 harness，但缺可控故障源）。

### 3.2 Beyond Function Calling: Benchmarking Tool-Using Agents under Tool-Environment Unreliability（ToolBench-X）✅
arXiv:2606.25819，2026-06-24（v2 06-27），cs.CL/cs.SE。https://arxiv.org/abs/2606.25819
代码/数据：https://github.com/Foreverskyou/ToolBench-X
- **解决什么**：现有工具基准假设环境清洁稳定；不测可恢复危害下的任务完成。
- **测量机制**：注入 5 类结构化危害：Specification Drift、Invocation Error、Execution Failure、Output Drift、Cross-source Conflict；**每个注入实例保留至少一条有效恢复路径**（retry/fallback/verification/cross-check）。含顺序/并行/混合工作流，确定性工具 + 规范最终答案。
- **评估方法**：规则（自动答案匹配）+ 失败归因分析；结论：失败主因是危害诊断与恢复无效，而非工具调用量或推理预算；定向恢复提示可救回很多失败，test-time scaling 收益有限。
- **开源**：**是**。
- **可用性**：**高**（五款都有工具/API 调用）。可直接把 5 类危害注入到五款产品的工具层，观察"Harness 是否提供恢复路径"。
- **与 TraceTrial 互补**：TraceTrial 的 tools/execution 判据偏静态；ToolBench-X 提供**"保证可恢复"的任务构造原则**，使失败可明确归因为 harness 未提供恢复机制而非任务本身无解。

### 3.3 Bench2Robust: Scenario-Controlled Recovery for Tool-Using Agents ✅
arXiv:2608.11977，2026-08-12（v2 10-11），cs.AI。https://arxiv.org/abs/2608.11977
- **解决什么**：盲目重试循环掩盖更深层的决策缺陷；需要区分 retry / switch-to-fallback / abstain 三种策略。
- **测量机制**：**Scenario-Controlled Solvability**——环境层强制规定每题应重试、必须切换备选工具、或彻底受阻必须终止，把恢复策略质量与"故障碰巧恢复"的随机性分离。另提出 **BTM（Bayesian Tool Memory）**结构化运行时恢复上下文 + RL 学习恢复行为。
- **评估方法**：规则/执行结果；7 模型 4 家族、10 个任务/域切片；69/70 模型-子集组合在故障下退化（最多 -46.7pp）；BTM 免重训 +16.8pp，RL 免推理时 BTM +6.3pp，组合 +20.7pp。
- **开源**：论文未列代码链接，unknown。
- **可用性**：**高**（尤其 Codex/WorkBuddy/DSH；豆包工作/元宝中）。其"场景可控可解性"是本项目可直接抄的实验设计，用来判定五款产品是"重试依赖运气"还是"真有恢复策略"。
- **与 TraceTrial 互补**：给 TraceTrial 的 verification/recovery 判据提供**受控地面真值（该题该用哪种恢复策略）**，把 TraceTrial 的"是否恢复成功"升级为"恢复策略是否Choosing正确"。

### 3.4 TOOLMAZE: Benchmarking Dynamic Replanning and Exception Recovery under Tool Failures ⚠️
arXiv:2606.05806，2026-06（v1）。二手来源：https://alphaxiv.org/abs/2606.05806v1 （**未直接核实 arXiv 页面**）
- **解决什么**：TIR（tool-integrated reasoning）agent 在工具失效下的动态重规划与异常恢复。
- **测量机制**：拓扑复杂度 C1–C4 与扰动难度 P1–P4；指标 TSR（任务成功）、PRR（故障恢复率）、RC（资源消耗）。发现"隐式-显式信任鸿沟"：模型擅长识别 404 这类机器可读错误，却会盲信结构有效但语义损坏的输出（如折扣返回空串导致错误结账）；大模型通用智能转化为鲁棒性的速度远慢于未扰动任务表现。
- **评估方法**：规则 + 扰动对照；显式标注故障位置。
- **开源**：unknown。
- **可用性**：**中**。其 PRR/RC 双指标与信任鸿沟可直接补 TraceTrial 的 tools/context 判据；但标题与数字需回 arXiv 核实后再引用。
- **与 TraceTrial 互补**：补上"语义损坏型隐式故障"这一 TraceTrial 可能漏掉的失败类别，以及"恢复所耗资源"维度。

---

## 4. Agent State Management / Context and Memory

### 4.1 CATCH: Counterfactual Assessment of Trajectory Context Handling for Long-Horizon Agents ✅
arXiv:2612.15367，2026-12-09，**AAAI 2027**，cs.AI。https://arxiv.org/abs/2612.15367
- **解决什么**：长程 agent 必须在不知道哪段轨迹将来有用时就决定保留什么；现有长上下文/记忆评测要么提前暴露 query，要么只看最终结果，无法区分状态不可用、读出失败、状态→动作执行错误。
- **测量机制**：把"上下文管理 route"作为一等评测对象（承诺策略 + 读出 + 共享执行器）。核心 CATCH-Compose：每个 route 在 late-bound probe 揭示前提交保留内容；每项为长度匹配的反事实对，变体只差一个必要事件但要求不同状态与动作；**PCS（paired compositional success）**仅当两变体都恢复两个状态/动作才给分。14 routes × 3 access envelopes × 8 关系族 × 32K–128K tokens。
- **评估方法**：规则 + 反事实配对；三瓶颈读数：availability（pre-probe 主动上下文 route 仅 0–26.3% PCS，post-probe 原始历史 retrieval 81.3–98.8%）；readout（Fresh Semantic-Hard 上 lexical/dense 仅 13.8–21.3%，单生成 query route 86.3%）；actionability（结构化记忆恢复 state-correct 远多于 state-and-action-correct）。
- **开源**：论文未列代码链接，unknown。
- **可用性**：**高**（五款都做上下文管理）。可直接把各产品的"上下文压缩/摘要/检索策略"当作 route 跑 CATCH-Compose，这是把 TraceTrial context 组件量化到极致的一套评分器。
- **与 TraceTrial 互补**：TraceTrial 的 context 判据是"是否保留/传递"的二元判据；CATCH 用反事实配对把"保留 ≠ 能读出 ≠ 能转成动作"三层拆开，**给出可复现评分器设计**，强烈建议移植。

### 4.2 AMA-Bench: Evaluating long-horizon memory for agentic applications ⚠️
arXiv:2602.22769，2026-02-26。二手来源（Google Scholar/awesome 列表）：https://ama-bench.github.io/
- **解决什么**：现有记忆基准以对话为中心；真实 agent 记忆是 state/action/observation/tool output 组成的连续交互轨迹。
- **测量机制**：真实 agent 轨迹 + 专家 QA，以及可任意扩展 horizon 的合成轨迹 + 规则 QA；提出 AMA-Agent（因果图构建 + 工具增强检索），57.22% 准确率、领先最强基线 11.16%。
- **评估方法**：规则 + 专家 QA + LLM 裁判混合（需回原文确认比例）。
- **开源**：页面声称资源可用，状态 unknown。
- **可用性**：**中**。数据形式（连续轨迹）与 TraceTrial 最接近，可作为 context 组件的扩展测试集；具体裁判实现需核实。
- **与 TraceTrial 互补**：补"轨迹级记忆"与因果信息保留，解决 TraceTrial context 组件偏快照式判据的不足。

### 4.3 其他记忆类候选（⚠️ 仅来自 GitHub 精选列表 https://github.com/XiaomingX/awesome-ai-memory/blob/main/docs/memory-evaluation-benchmarks.md ，未逐条核实一手来源）
MemoryAgentBench（ICLR 2026，arXiv:2507.05257，四维：精确检索/测试时学习/长程理解/选择性遗忘）；MemoryArena（ICML 2026，arXiv:2602.16313）；Memoria-Bench（ICML 2026）；HaluMem（arXiv:2511.03506，记忆幻觉）；LongMemEval-V2（arXiv:2605.12493）；Memora（arXiv:2604.20006，同时评"该记住/该忘记"）；BEAM（ICLR 2026，arXiv:2510.27246）。
- 与本项目关系：LongMemEval 已在给定名单中，上面这些是**名单外新名字**。但因未核实一手来源，本轮不作为代表工作展开。
- 可用性评估：unknown；建议后续单独核验后再决定。

---

## 5. Agent Self-verification / Verification and Termination Control

### 5.1 Judged Useless, Queried Anyway: Tool-Using Agents Rarely Turn Their Own Evidence Judgments into Stopping Decisions ✅
arXiv:2610.06191，2026-10-05，cs.AI/cs.CL。https://arxiv.org/abs/2610.06191
代码：https://github.com/bennidict23/judged-useless-queried-anyway
- **解决什么**：Agent 能判断工具结果无用，却不会据此停止依赖该工具——"判断与行动分离"。
- **测量机制**：受控检索环境注入失效源；比较"在较长/较短的连续无用结果之后同一步停止"的差异（若由时钟/截止驱动则该对比为零）。7 个 agent 在 97–100% 的运行中把失效源结果判为无用，但多数很少据此停手；提示线索只改变"何时停"不改"依据什么停"；允许凭记忆作答/推理模式会诱发不看证据的早停；声明预算把 7–8B 模型推向截止式停手。
- **评估方法**：受控行为实验 + 300 道新题的预注册复现；**唯一有效干预是 harness 层强制整合步：连续 5 次判为无用后必须作答**。该规则对所有模型的失效源成功率均有提升，预算翻倍仍稳定。
- **开源**：**是**。
- **可用性**：**高**（五款皆可用，尤其带检索/工具循环的 Codex/WorkBuddy/豆包工作/元宝）。
- **与 TraceTrial 互补**：**本项目最值得直接复现的单篇**——它把"终止控制"明确归因为 harness 设计问题而非模型判断力问题，且给出可复现的最小修复（整合步）。可加到 TraceTrial verification 组件作为机制任务，并作为"harness 改造能带来提升"的正面证据。

### 5.2 StopLoss: Teaching Agents to Predict Failure and Stop Early ⚠️
arXiv:2610.25525，2026-10。二手来源：https://www.alphaxiv.org/zh/abs/2610.25525 （未直接核实）
- **解决什么**：用外部小监视器提前终止注定失败的运行，不改动执行器。
- **测量机制**：用已完成运行及其验证器结果训练独立监视器；在步骤 5/8/11 等检查点读取最近 3 个 action-observation 对，LoRA 适配 7B–8B 模型对 ABORT 打分，阈值在成功运行上校准到 5% 误杀率。
- **评估方法**：规则（验证器通过/失败）；案例：GPT-5.6 Luna 在 SWE-bench Pro 的 69 次失败运行中，Qwen2.5-Coder-7B 监视器中止 35 次（50.7%），成本 $0.15；三个 GPT judge 各 ≤20 次、成本 $2.03–$15.36。
- **开源**：unknown。
- **可用性**：**中**。可作为 TraceTrial verification/lifecycle 组件的"外部终止器"对照方案；但对五款黑盒产品，需能读到步骤级轨迹才行。
- **与 TraceTrial 互补**：提供**低成本终止器基线**与 ABORT/CONTINUE/DELIVER 标注方案，补 TraceTrial 缺的"提前止损"判据。

### 5.3 其他自验证候选（⚠️ 二手，未核实一手）
CLIFT: Conformal Self-Verification for Web Agent Training and Test-Time Scaling，arXiv:2610.06829，https://arxiv.org/abs/2610.06829 （来源 swiftscholar）；
LLM-as-a-Verifier，arXiv:2607.05391，代码 https://github.com/llm-as-a-verifier/llm-as-a-verifier ，项目 https://llm-as-a-verifier.com/ （来源新闻，报道称 Terminal-Bench 2.1 上 5 样本自验证达 88%、单任务约 $0.11）；
Do Large Language Models Know What They Are Capable Of?，arXiv:2512.24661，2025-12-31（来源 deeppaper），测多步任务过度自信。
- 可用性：中/低——偏模型自识别与测试时扩展，非 harness 机制本身。

---

## 6. Agent Observability / Trace Analysis / Failure Attribution

> 与 TraceTrial 的 MEA/FA 模块最直接重叠，也是可复现评分器最密集的方向。

### 6.1 When Agentic Executions Fail: Detecting and Localizing Runtime Faults from Telemetry（AGENTCHAOSBENCH）✅
arXiv:2608.14680，2026-08-04，cs.AI/cs.SE。https://arxiv.org/abs/2608.14680
- **解决什么**：可靠性是整个执行（工具调用/模型调用/护栏/agent 间消息）的属性，只看最终结果看不出怎么/为何失败。
- **测量机制**：5 个异构应用（A2A 协调 + MCP 工具）；在工具、模型、护栏、agent 间边界注入 **10 类操作故障**（工具不可用/慢、响应损坏/超大、委托延迟/循环/错路由、护栏被绕过）+ 无故障对照；275 条净化轨迹 = 250 故障 + 25 对照；每条故障轨迹与同输入无故障轨迹对齐，故障类型与位置标签在诊断时隐藏。
- **评估方法**：结构化单轨迹输入上的零样本 LLM 基线 + 对齐参考对照；14B 局部检测器 top-1 仅 13.6–19.2%，DeepSeek-v4-pro 24.8%，联合定位类型+位置最高 22%；护栏绕过近不可解。
- **开源**：论文未列代码链接，unknown（但格式设计支持可复现比较）。
- **可用性**：**高**（尤其 Codex/WorkBuddy/DSH 这类多工具/多 agent 产品）。其"故障类型 × 位置 × 对齐参考"数据构造法可直接指导 TraceTrial 的 FA 标注规范。
- **与 TraceTrial 互补**：TraceTrial 的 FA 用显式机制链；AGENTCHAOSBENCH 补上**对齐的无故障参考轨迹**与 10 类操作故障的细标签，可作为机制链的扩展标签集与"检测 vs 定位"分离评估。

### 6.2 Seeing the Whole Elephant: A Benchmark for Failure Attribution in LLM-based Multi-Agent Systems（TraceElephant）✅
arXiv:2604.22708，2026-04-24，**ACL 2026**，cs.MA。https://arxiv.org/abs/2604.22708
- **解决什么**：已有归因基准只用部分可观测轨迹（仅 agent 输出），缺开发者真正用来调试的输入与上下文。
- **测量机制**：在**完整执行可观测性**下研究归因（完整轨迹 + 可复现环境）；比较静态归因（只看记录轨迹）与动态归因（可与环境交互、做反事实探测：从可疑失败步重跑并改输入看是否避免错误）。
- **评估方法**：规则定位（责任 agent + 决定性步骤）+ 多配置对照；完整轨迹比部分观测提升归因准确率最多 **76%**；动态归因在定位 t* 上比静态高约 10%（二手来源细节）。
- **开源**：论文未列代码链接，unknown。
- **可用性**：**高**。它证明"采集完整轨迹（含输入/上下文）"对归因是决定性因素——直接支撑 TraceTrial 的 TT+MEA 模块设计，并对五款产品的日志采集提出明确要求。
- **与 TraceTrial 互补**：补"动态/反事实归因"这一 TraceTrial 尚未覆盖的能力，以及"完整 vs 部分观测"的消融证据（可作为 TraceTrial 消融实验模板）。

### 6.3 TelemetrySuffBench: Is Agent Telemetry Sufficient for Failure-Origin Diagnosis? ✅
arXiv:2608.07899，2026-08-08，cs.AI。https://arxiv.org/abs/2608.07899
数据/实现：https://anonymous.4open.science/r/TelemetrySuffBench-E635/README.md （匿名仓库）
- **解决什么**：能揭示"失败了"的遥测，未必足以识别"失败从哪来"。
- **测量机制**：带延迟绑定故障的规范化多组件轨迹；三种可观测条件：成对的粗粒度视图（元数据 / OpenTelemetry 兼容 / OpenInference 兼容）、**七因子遥测掩码**、完全相同的歧义起点对（测弃权）。
- **评估方法**：规则定位 Top-1 + 检测 F1 + 弃权率；显式候选集、无效输出计入、冻结盲留出。结果：全遥测下 origin-step Top-1 为 33.8–97.2%；粗粒度视图保留 99.5–100% 检测 F1 却把定位压到 ≤0.5%（**检测-定位落差**）；移除决策内容使所有模型定位准确率归零；证据门控使 3 个模型的无支撑唯一归因降低 12.5–48.6pp，但 2 个模型仍全部作答。
- **开源**：匿名仓库（论文页链接），正式仓库 unknown。
- **可用性**：**高**。七因子掩码是可直接复用的消融方法，用来判断本项目五款产品的 trace 中**哪些字段是归因必需的**。
- **与 TraceTrial 互补**：给 TraceTrial 的 MEA 模块一个"必要性证明"工具：逐因子移除，看 MEA 的证据哪些真被 FA 用到，避免证据堆砌却无效。

### 6.4 CodeTracer: Towards Traceable Agent States ✅
arXiv:2604.11641，2026-04-13（v3 04-15），cs.SE/cs.AI。https://arxiv.org/abs/2604.11641
- **解决什么**：框架编排并行工具调用与多阶段工作流，使状态转移与错误传播难以观测；早期失误形成隐藏错误链。
- **测量机制**：用 evolving extractors 解析异构运行产物，重建完整状态转移历史为带持久内存的**层级 trace tree**，做 failure onset localization（定位失败起点及其下游链）。
- **评估方法**：CodeTraceBench 来自 4 个常用 code agent 框架在 bug fixing/refactoring/terminal 交互上的执行轨迹，stage 级与 step 级双层监督；把诊断信号回放可恢复原本失败的运行（同等预算下）。
- **开源**：**是**（论文明确"code and data are publicly available"）。
- **可用性**：**高**（尤其 Codex/DSH/WorkBuddy 等有代码/终端场景；豆包工作/元宝中）。层级 trace tree 是很适合直接移植的状态表示。
- **与 TraceTrial 互补**：TraceTrial FA 用显式机制链；CodeTracer 提供**从异构日志自动构建层级状态树 + 起点定位 + 回放验证**的完整可复现管线，是评分器实现的重要参考。

### 6.5 其他归因候选（⚠️ 二手）
Amazon TRACE（不改权重、历史轨迹挖掘做自动上下文工程，82% 修复率，75 条轨迹、6 类故障 taxonomy；来源 https://agifrontier.github.io/tutorials/trace-trajectory-attribution-for-automated-context-engineering ）——**未找到可核实的一手 arXiv 编号，列为本轮检索盲区**。

---

## 7. Agent Safety and Governance / Human Interaction

> 该方向论文多，但绝大多数测的是模型/防御机制安全，而非执行框架可靠性；对本项目相关性整体偏低。

### 7.1 AgentDoG: A Diagnostic Guardrail Framework for AI Agent Safety and Security ⚠️
arXiv:2601.18491，2026-01-26。二手来源：https://mlsanity.com/paper/2601.18491
- **解决什么**：现有 guardrail 缺 agentic 风险意识与风险诊断透明度。
- **测量机制**：三维分类法（source 哪里 / failure mode 怎么 / consequence 什么）+ ATBench + 诊断式 guardrail，跨轨迹细粒度监控，能诊断不安全动作及"看似安全但不合理"动作的根因，提供 provenance 而非二元标签。4B/7B/8B 三尺寸。
- **评估方法**：基准 + 人工/规则标注；论文称模型与数据集全部开放。
- **开源**：二手称**是**，未核实。
- **可用性**：**中**。其"根因诊断 + provenance"思路可借给 TraceTrial governance 组件；但安全违规≠ harness 可靠性失败，需谨慎映射。
- **与 TraceTrial 互补**：补 governance 组件的风险分类维度与"看似合理却有问题"的判定，TraceTrial 目前偏机制判据。

### 7.2 Controlled Autonomy for Agentic AI: A Layer-by-Layer Evaluation of Policy Enforcement, Cryptographic Identity and Isolation ✅（arxiv.org HTML 页核实存在）
arXiv:2611.41714，2026-11。https://arxiv.org/html/2611.41714v1
- **解决什么**：Agent 的安全失败是"执行了的动作"而非"错误答案"，需外部控制平面逐层裁决。
- **测量机制**：agent 只提出动作，外部控制平面验证身份、评估策略与上下文风险、检查 attestation；对 2,000 条合成请求（8 攻击族）做逐层消融 + AgentDojo 回放。
- **评估方法**：规则（策略裁决）；外部策略比 RBAC 提升 6.2pp，租户绑定贡献大部分；AgentDojo 上目的地/意图绑定阻断 88.9% 副作用注入目标、保留 93.8% 用户任务；内存投毒/策略冲突/提示注入/工具滥用/数据外泄在所有配置下仍有残余成功。
- **开源**：论文称"not yet public"，待发布。
- **可用性**：**低-中**。工具调用是合成/回放而非活模型，不能直接测五款产品；但"逐层消融 + 误拒代价"的实验设计可借鉴到 governance 组件。
- **与 TraceTrial 互补**：提供 governance 的量化消融模板与"安全 vs 效用"权衡读数。

### 7.3 Trident: A Tri-LLM Architecture for Securing Dynamic Agentic AI Systems ⚠️
arXiv:2611.35150，2026-11-25。二手来源：https://mlsanity.com/paper/2611.35150
- **解决什么**：间接提示注入利用 agent 对外部数据的依赖；需在允许数据依赖重规划的同时可证明地限制不可信数据对规划的影响。
- **测量机制**：Planner-LLM（不读原始不可信文本）/ Data-LLM（读但无权限）/ Policy-LLM（写策略）+ 确定性 reference monitor；影响预算 β、反馈预算 σ；Lean 形式化证明；新基准 ReplanInject。
- **评估方法**：AgentDojo + ReplanInject + 自适应攻击；4 模型下 ReplanInject 完成 54–74%，有 human-in-the-loop 时测试攻击均不成功。
- **开源**：unknown。
- **可用性**：**低**。偏安全架构，与 harness 可靠性评测有限交集；human-in-the-loop 有效性仅有二手数字。
- **与 TraceTrial 互补**：governance 组件的"人在回路"条件可作为对照实验设计参考。

---

## 8. Multi-agent Coordination

### 8.1 CLASHarness: Benchmarking Multi-Agent Conflict in Computer Use via a Controllable and Verifiable Generation Pipeline ✅
arXiv:2610.19128，2026-10-13，cs.MA。https://arxiv.org/abs/2610.19128
- **解决什么**：现有 computer-use 基准假设环境一致、队友信息可信；真实协作中子 agent 报过期状态、下发矛盾指令、争抢共享权限/文件。
- **测量机制**：分层场景规划 + 八步验证微流水线，在渲染前预提交决定性视觉事实，从执行过的参考轨迹直接编译混合代码评分器与语义评分器，**保证每题按构造可解**；600 个多轮任务、20 个运维域。
- **评估方法**：规则 + 语义评分器混合；15 个前沿模型：最强整体通过率 28.7%；"发现冲突"与"解决冲突"差 18.2pp；**>58% 的收尾动作**（释放锁、交接任务）失败。
- **开源**：论文未列代码链接（二手来源称 https://github.com/google-research/CLASHarness ，未核实）。
- **可用性**：**高**（五款凡涉及子 agent/多工具协作皆可用；单 agent 产品为中）。
- **与 TraceTrial 互补**：TraceTrial 的 governance/lifecycle 组件偏单体；CLASHarness 补上**共享状态/锁/交接**这类多 agent 特有的 harness 失败，且其"按构造保证可解 + 从参考轨迹编译评分器"的生成管线是评分器实现的优秀范例。

### 8.2 DPBench: Structural Determinants of Multi-Agent LLM Coordination Under Simultaneous Resource Contention ⚠️
arXiv:2602.13255，2026-02。二手来源：https://modelscope.cn/papers/244497/aiRead
- **解决什么**：只看任务级成功，看不到协调成功的结构条件。
- **测量机制**：把哲学家就餐问题做成可控测试台，动作协议/通信结构/群体大小可独立变化；6 个 agent（GPT-5.2、Claude Opus 4.5、Grok 4.1、Gemini 2.5 Flash、Llama 4 Maverick、随机基线）。
- **评估方法**：规则（死锁率）；5 人组默认提示死锁率 25%–90%；固定模型下，三次预承诺沟通（0% vs 单次 86.7%）、编码并发原语的提示（0% vs 100%）、或群体从 5 增到 10（90%→10%）可把死锁率降到置信区间内为零——**协调取决于协议而非模型能力**。
- **开源**：unknown。
- **可用性**：**中**。其"协议变量 vs 模型变量"的可控设计可补 TraceTrial 的 governance/lifecycle 组件，但场景抽象度高。
- **与 TraceTrial 互补**：用受控并发实验强化"框架设计 > 模型能力"的因果论证。

### 8.3 其他多 agent 候选（⚠️ 二手）
AgentCollabBench（arXiv:2605.08647，指标 CLC/CPR/RTD/IDR，诊断"好 agent 何时成为坏合作者"）；HiddenBench（arXiv:2505.11556，隐藏档案范式，65 任务，多 agent 分布式信息 30.1% vs 全信息单 agent 80.7%）；Orchestrated Schemes（arXiv:2605.29178，多 agent 破坏与监控，通信占 token 56–60%，恢复率 Gemini 73% vs Codex 56%，四类失败：belief/coordination/approach/verification）。可用性中，均可作为 FA 标签或成本维度补充。

---

## 9. Agent Efficiency and Cost

### 9.1 Retrieval-Conditioned Topology Selection with Provable Budget Conservation（RGAO / CODE-AGENT）✅
arXiv:2605.05657，2026-05。https://arxiv.org/abs/2605.05657
- **解决什么**：多 agent 拓扑选择随意、预算无约束。
- **测量机制**：250 实例标注路由集（FASTPATH/SUBAGENT/MULTIAGENT/DEEPRESEARCH，Fleiss' κ=0.78）；规则路由 RGAO 把误路由从 30.1% 降到 8.2%；**proxy harness** 明确测量 sequence detection、DAG 构建正确性、三闸验证、干预恢复、预算合规、每任务 token 效率——不只测最终状态。5 条复合流水线含超时/可重试错误两种注入，CODE-AGENT 100% 完成、均值约 6,000 token/流水线。
- **评估方法**：规则 + 预算守恒证明 + 引用 MultiAgentBench（2–6× 效率惩罚）、DoVer（18–28% 恢复率）、DynTaskMAS（21–33% 时间下降）做对照。
- **开源**：论文页未列代码链接，unknown（提到发布 routing dataset split 文件）。
- **可用性**：**高**（Codex/WorkBuddy/DSH；豆包工作/元宝中）。其"proxy harness 多轴测量"与 TraceTrial 的多组件思路高度同构，可直接借用它把效率作为一等判据。
- **与 TraceTrial 互补**：补 **cost/budget 组件**——TraceTrial 七组件不含效率；RGAO 提供把预算合规与恢复耦合的评分器实现。

### 9.2 The Cost of Dynamic Reasoning ⚠️
arXiv:2506.04301，**HPCA-32 2026**。二手来源：http://quidproquo.cc/posts/ai/2026-06-04-agent-resource-rational-decisions
- **解决什么**：首个 agent 系统级成本分析；量化"加算力提准确率但很快边际递减、延迟方差扩大、基建成本不可持续"。
- **测量机制/方法**：系统级成本建模与实测（二手来源未给足细节）。
- **开源**：unknown。
- **可用性**：**中**。可作为 TraceTrial 增加成本维度的理论依据；数字需回原文核实。

### 9.3 其他效率候选（⚠️ 二手，ID 或细节需核实）
Speculative Actions（arXiv:2510.04371，借 CPU 分支预测做无损延迟优化，next-action 预测最高 55%、延迟降最高 20%）；TAB: Turn-Adaptive Budgets（二手 URL 写为 arxiv.org/html/2604.5164，ID 位数存疑，**按 unknown 处理**，声称省 35% token/30% 延迟、在 BFCL/τ-bench/Terminal-Bench 上省 20%/15%）；AgentCompress（arXiv:2601.05191v2，任务感知量化，68.3% 成本降、保持 96.2% 质量，但 8% 任务质量降 >10%）；arXiv:2611.16961（自适应 thinking 路由，MiniWoB token 降 80.1%，论文自测无第三方复现）。可用性中/低，偏模型层效率而非 harness 可靠性。

---

## 10. 名单外新发现 Benchmark / 框架汇总

| 名称 | arXiv / 来源 | 方向 | 一手核实 | 对本项目价值 |
|---|---|---|---|---|
| HSA（Harness Sensitivity Audit） | 2612.06911 | Harness 评估 | ✅ | 最高：直接可执行的单变量干预协议 |
| Same Runs, Different Winner / CURVE | 2612.06816 | Harness 评估/评分 | ✅ | 高：评分规则作为混淆变量 |
| Evo-Bench | 2608.09096 | Harness 演化 | ✅ | 中：harness 自改进 + 抗过拟合切分 |
| MCP-Injector | 2610.32555 | 故障注入 | ✅ | 最高：可插拔协议感知故障源 + 开源 |
| ToolBench-X | 2606.25819 | 工具不可靠性 | ✅ | 高：保证可恢复的任务构造 + 开源 |
| Bench2Robust | 2608.11977 | 恢复策略 | ✅ | 高：场景可控可解性 |
| CATCH | 2612.15367 | 上下文管理 | ✅ | 最高：反事实配对评分器 |
| AGENTCHAOSBENCH | 2608.14680 | 遥测归因 | ✅ | 高：故障×位置×对齐参考 |
| TraceElephant | 2604.22708 | 失败归因 | ✅ | 高：完整可观测性 + ACL 2026 |
| TelemetrySuffBench | 2608.07899 | 遥测充分性 | ✅ | 高：七因子掩码消融 |
| CodeTracer / CodeTraceBench | 2604.11641 | 轨迹/状态树 | ✅ | 高：开源完整管线 |
| Judged Useless, Queried Anyway | 2610.06191 | 终止控制 | ✅ | 最高：harness 强制整合步 + 开源 |
| StopLoss | 2610.25525 | 提前止损 | ⚠️ | 中：低成本监视器 |
| CLASHarness | 2610.19128 | 多 agent 冲突 | ✅ | 高：按构造可解 + 编译评分器 |
| DPBench | 2602.13255 | 多 agent 死锁 | ⚠️ | 中：协议 vs 模型 |
| HiddenBench | 2505.11556 | 多 agent 信息 | ⚠️ | 中 |
| AgentCollabBench | 2605.08647 | 协作诊断 | ⚠️ | 中 |
| RGAO / CODE-AGENT proxy harness | 2605.05657 | 效率/预算 | ✅ | 高：多轴 harness 评分器 |
| UltraHorizon | 2509.21766 | 长程可靠性 | ⚠️ | 中 |
| Vending-Bench | 2502.15840 | 长程一致性 | ✅ | 低-中 |
| AMA-Bench | 2602.22769 | 轨迹记忆 | ⚠️ | 中 |
| AgentDoG / ATBench | 2601.18491 | 安全治理 | ⚠️ | 中 |
| Controlled Autonomy | 2611.41714 | 治理消融 | ✅(HTML) | 低-中 |
| Trident / ReplanInject | 2611.35150 | 安全架构 | ⚠️ | 低 |
| The Illusion of Diminishing Returns | 2509.09677 | 执行可靠性 | ✅ | 中（ICLR 2026） |

> 注：上表所有条目均**不在**题设给定名单（AgentBench、SWE-bench、GAIA、τ-bench、τ²-bench、ToolBench、API-Bank、BFCL、WebArena、OSWorld、BrowseComp、Terminal-Bench、AssistantBench、AppWorld、WorkArena、AgentDojo、AgentRetry、STATE-Bench、LongMemEval、TraceTrial、SpreadsheetBench、TheAgentCompany）中。

---

## 11. 重点：直接研究"执行框架本身"的论文（建议优先精读）

1. **HSA（2612.06911）** — 唯一系统给出 harness 单变量扰动协议 + 噪声阈值 + 四类行为读数。
2. **TraceTrial（2610.32285）** — 本项目参照，7 组件 + 两层评估 + MEA/FA。
3. **Judged Useless, Queried Anyway（2610.06191）** — 证明终止失败是 harness 设计问题，并给出可复现的最小 harness 修复。
4. **MCP-Injector（2610.32555）** — 框架层错误处理 > 模型规模，且故障分布来自真实生态、代码开源。
5. **CATCH（2612.15367）** — 把上下文管理 route 当一等评测对象，反事实配对评分器。
6. **CLASHarness（2610.19128）** — 从参考轨迹编译评分器、按构造保证可解的生成管线。
7. **CodeTracer（2604.11641）** — 层级 trace tree + failure onset localization + 回放验证，代码数据开源。
8. **RGAO（2605.05657）** — proxy harness 多轴测量（序列检测/DAG/三闸验证/干预恢复/预算合规）。

## 12. 重点：能给出可复现实验设计或评分器实现的论文

- **评分器实现**：CATCH（PCS 反事实配对）、CLASHarness（代码+语义混合评分器从参考轨迹编译）、CodeTracer（trace tree + stage/step 双层监督）、TelemetrySuffBench（七因子掩码 + 冻结盲留出 + 无效输出计入）、AGENTCHAOSBENCH（标签隐藏 + 对齐参考 + 紧凑预测格式）、CURVE（每步快照/日志重放）。
- **实验设计**：HSA（19 项单变量改动 + 重跑噪声阈值）、Judged Useless（连续 N 次无用后强制作答的 harness 干预 + 预注册复现）、Bench2Robust（场景可控可解性）、MCP-Injector（可复现种子调度 + 真实故障分布校准）、Same Runs（同一批运行双口径算分 + 预注册）。
- **建议**：本项目优先移植 HSA 协议、CATCH 的 PCS 评分器、TelemetrySuffBench 的七因子掩码、CURVE 的状态快照，作为 TraceTrial 的四个增强模块。

---

## 13. 检索盲区（检索了但没有发现可靠一手来源）

1. **Amazon TRACE（自动上下文工程/轨迹挖掘修复）**：只在二手技术博客看到，未找到可核实的 arXiv 编号与官方仓库 → 标题/数字均列 unknown，未纳入代表工作。
2. **TOOLMAZE（2606.05806）**：仅 alphaXiv 摘要，未直接打开 arXiv 页面；标题、PRR/RC 定义与数字需回原文核实。
3. **记忆类一批基准**（MemoryAgentBench、MemoryArena、Memoria-Bench、HaluMem、LongMemEval-V2、Memora、BEAM、Mem-Gallery、Mem2ActBench、EverMemBench）：仅见于一个 GitHub 精选列表，未逐条核实一手来源 → 全部 unknown。
4. **效率类细节**：Speculative Actions（2510.04371）、The Cost of Dynamic Reasoning（2506.04301）、TAB（二手 URL 为 `2604.5164`，ID 位数异常）、AgentCompress（2601.05191 仅见 PDF 链接）均为二手/未完整核实；TAB 的 arXiv 号按 unknown 处理。
5. **人在回路（human-in-the-loop）的有效性基准**：检索到大量安全架构论文（Trident、Controlled Autonomy）提到 human-in-the-loop，但**未发现可靠的一手基准**专门测量"人类介入对 Agent Harness 可靠性的影响"及其复现协议。
6. **Agent Safety/Governance 与 Harness 可靠性的交叉**：检索到的 AGENTDojo 相关防御（SecPO 2610.41998、CaMeL、Progent、AgentArmor 等）多为模型/策略层安全，未找到一手来源把它们作为"执行框架可靠性判据"来评测。
7. **DSH 产品公开信息**：未检索到可识别的公开一手资料，其形态、是否支持工具/轨迹/子 agent 均 unknown；本笔记对 DSH 的可用性判断为条件性假设。
8. **"Harness/S scaffold 评测"作为独立术语的综述**：除 TraceTrial、HSA、Evo-Bench 外，未发现一篇专门综述该子领域的一手论文；该领域明显处于早期，术语尚未统一（harness / scaffold / runtime / framework 混用）。

---

## 14. 一句话结论

2025–2026 的相关工作已从"看最终成功率"快速转向"看执行过程与框架机制"，但**真正把 Harness 本身作为一等评测对象的仍只有 TraceTrial、HSA、Evo-Bench 等极少数**；本项目的最佳策略是以 TraceTrial 为主干，外挂 HSA 的干预协议、CATCH 的反事实评分器、MCP-Injector 的故障注入源、Judged Useless 的终止控制修复实验、以及 CodeTracer/CLASHarness 的评分器实现范式，形成"机制任务 + 受控干预 + 轨迹归因 + 可复现评分器"的完整链条。
