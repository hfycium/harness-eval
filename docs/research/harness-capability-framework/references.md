# 参考资料与证据登记（2026-12-15）

P=同行评审论文；A=预印本；O=官方文档/博客；S=源码；I=项目内部；D=本报告推导。链接指原始论文、官方站或仓库；预印本状态应在答辩前再次核验。

| ID | 资料/作者/时间/类型 | 原始链接与位置 | 观点、方法、启发和边界 |
|---|---|---|---|
| R1 | SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering, Yang et al., 2024, NeurIPS (P) | [arXiv](https://arxiv.org/abs/2405.15793), [NeurIPS PDF](https://papers.neurips.cc/paper_files/paper/2024/file/5a7c947568c1b1328ccc5230172e1e7c-Paper-Conference.pdf), §3–5 | ACI 对照、作者报告接口影响 SWE 表现；限论文任务和环境 |
| R2 | OpenHands: An Open Platform for AI Software Developers as Generalist Agents, Xingyao Wang et al., 2024 (ICLR 2025; arXiv v3 2025-04-18, P) | [arXiv](https://arxiv.org/abs/2407.16741), §§2–4 | Agent/Event Stream/Runtime 分层；架构事实不等于普适效果 |
| R3 | The OpenHands Software Agent SDK, Xingyao Wang et al., 2025-11-05; MLSys 2026 (P; arXiv v2 2026-04-22) | [arXiv](https://arxiv.org/abs/2511.03690), [MLSys PDF](https://proceedings.mlsys.org/paper_files/paper/2026/file/8ae9cf363ea625161f885b798c1f1f78-Paper-Conference.pdf) | 组合 SDK、事件流与 runtime；作者报告平台数据，外推有限 |
| R4 | τ-bench, Yao et al., 2024 (A) | [arXiv](https://arxiv.org/abs/2406.12045) | 用户/工具/规则交互，数据库终态及 pass^k；可测可靠性而非纯 Harness |
| R5 | GAIA, Mialon et al., 2023 (A) | [arXiv](https://arxiv.org/abs/2311.12983) | 现实助理推理、浏览、多模态和工具组合；联合终态能力 |
| R6 | AgentBench, Liu et al., 2023 (A) | [arXiv](https://arxiv.org/abs/2308.03688) | 多交互环境；覆盖广而机制归因弱 |
| R7 | TheAgentCompany, Xu et al., 2024/NeurIPS D&B 2025 (P) | [arXiv](https://arxiv.org/abs/2412.14161), [NeurIPS](https://papers.nips.cc/paper_files/paper/2025/file/0d744742f6fac4d1134c019b7cef3c8a-Paper-Datasets_and_Benchmarks_Track.pdf) | 模拟公司工作任务、浏览/代码/协作；适合长流程终态评测 |
| R8 | SpreadsheetBench: Towards Challenging Real World Spreadsheet Manipulation, Zeyao Ma et al., 2024 (NeurIPS Spotlight; v2 2024-10-17, P) | [arXiv](https://arxiv.org/abs/2406.14991), [PDF](https://proceedings.neurips.cc/paper_files/paper/2024/file/ac840df270ac537dd74530a15c332684-Paper-Datasets-and-Benchmarks-Track.pdf), [code](https://github.com/Reality2byte/spreadsheetbench) | 912 真实论坛问题、多测试工作簿在线判题；文件/评分边界重要 |
| R9 | SWE-bench, Jimenez et al., 2023 (A) | [arXiv](https://arxiv.org/abs/2310.06770), [code](https://github.com/SWE-bench/SWE-bench) | 真实 issue + 容器测试；端到端结果受测试有效性影响 |
| R10 | SWE-bench Verified, OpenAI 2024 (O) | [OpenAI](https://openai.com/index/introducing-swe-bench-verified/) | 500 题人工复核；官方项目说明，不是 Harness 实验 |
| R11 | Effective context engineering for AI agents, Anthropic 2025 (O) | [Anthropic](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents) | context 选择/压缩工程指导；非同行评审因果结论 |
| R12 | Building effective agents, Anthropic 2024 (O) | [Anthropic](https://www.anthropic.com/research/building-effective-agents) | workflow 与 agent 架构工程主张；非标准 |
| R13 | Codex CLI, OpenAI (S) | [GitHub](https://github.com/openai/codex), `codex-rs/core/`, `exec-server/`, `tui/` | 工具/权限/turn 源码；复现需固定 SHA；非云端 Codex 内部实现 |
| R14 | Claude Code overview/security, Anthropic (O) | [overview](https://docs.anthropic.com/en/docs/claude-code/overview), [security](https://docs.anthropic.com/en/docs/claude-code/security) | 产品与权限公开说明；未公开完整 orchestrator |
| R15 | OpenHands backend architecture/source (O/S) | [docs](https://github.com/OpenHands/docs/blob/main/openhands/usage/architecture/backend.mdx), [source](https://github.com/All-Hands-AI/openhands/tree/main/openhands) | 事件流、执行客户端和 Runtime；需固定 revision |
| R16 | Aider architecture/source (O/S) | [docs](https://aider.chat/docs/architectures.html), [source](https://github.com/Aider-AI/aider/tree/main/aider) | repo map、编辑及 lint/test；CLI 编码边界 |
| R17 | Cline source (S) | [GitHub](https://github.com/cline/cline) | VS Code agent、审批/MCP 可审查；需 tag/SHA |
| R18 | Gemini CLI source, Google (S) | [GitHub](https://github.com/google-gemini/gemini-cli) | 工具/MCP/审批源码；不代表云端 Gemini 内部实现 |
| R19 | What makes a harness a harness: necessary and sufficient conditions for an agent harness — Sanderson Oliveira de Macedo, 2026-06-08 (A) | [arXiv](https://arxiv.org/abs/2606.10106) | 概念分析及纳入/排除操作测试，覆盖 Claude Code、Codex CLI、Aider、Cline、OpenHands、SWE-agent；单作者预印本，不是标准 |
| R20 | Model or Scaffold? Decomposing the Ability of AI Coding Agents with Explanatory Item Response Theory — Okan Bulut, 2026-11-30 (A) | [arXiv](https://arxiv.org/abs/2611.41619) | 交叉分类 IRT；摘要强调公开 SWE runs 中模型与 scaffold 多数混杂，交叉子集结果不可外推所有 agent |
| R21 | Agent Evaluation Reliability: More Tasks Won't (Always) Fix An Agent Leaderboard — Michael Hardy, Ruhana Azam, Anka Reuel, Mykel Kochenderfer, Sanmi Koyejo, 2026-09-30 (A) | [arXiv](https://arxiv.org/abs/2610.00651) | 贝叶斯方差分解 22 benchmark；结论依评价目标，属于预印本经验结果 |
| R22 | SpreadsheetBench 2: Evaluating Agents on End-to-End Business Spreadsheet Workflows — Jian Zhu et al., 2026 (A; v2 2026-11-07) | [arXiv](https://arxiv.org/abs/2606.29955), [Verified project](https://spreadsheetbench.github.io/blog/spreadsheetbench-2-verified/) | 321 workflow tasks、统一 scaffold 及产品基线，轨迹分析；新版本/维护方材料需注明 |
| R23 | Harness engineering, OpenAI 2026 (O) | [OpenAI](https://openai.com/index/harness-engineering/) | agent-first 软件开发经验；不是受控实验 |
| R24 | 项目流程与周报 (I) | `docs/评测流程与协作规范.md`, `docs/评测协调状态.md`, `reports/weekly/2026-12-13.md` | 项目证据边界及历史观察，不是外部普遍结论 |
| R25 | 本研究推荐/归因框架 (D) | [06](06-recommended-framework.md)、[07](07-attribution-methodology.md) | 综合推导，待主对话验收和后续实验，不得作为外部论文结果引用 |
| R26 | Trial by Trace: Benchmarking AI Agent Harnesses for Reliability and Failure Attribution — TraceLite AI consortium (Zhiyong Cao et al.), 2026-10-23, arXiv v1 (A) | [arXiv](https://arxiv.org/abs/2610.32285), [project/source](https://github.com/TraceLite-AI/TraceTrial-Bench); full text §§2–6, Appendix B/D | 95 tasks/40 mechanism properties/7 components; separate Agent/Harness layers and apparatus admission; TT/MEA/Trace IR; candidate attribution links require manual propagation review. Full paper read. Task manifest/verifier code and cross-product extension remain unaudited. |
| R27 | Gaia2: Benchmarking LLM Agents on Dynamic and Asynchronous Environments — Romain Froger et al., 2026-02-12, ICLR 2026 Oral (P) | [arXiv](https://arxiv.org/abs/2602.11964), [OpenReview](https://openreview.net/forum?id=9gw03JpKK4) | Dynamic/asynchronous environments, write-action verifier; useful for state, time, ambiguity and multi-agent challenge. Measures joint agents, not Harness mechanisms alone. |


## 仓库内部依据

| ID | 材料 | 位置/使用方式 |
|---|---|---|
| I1 | Harness 评测方向 | `docs/Harness评测方向.md`：八维、五类实验、结果/可见行为分层、unknown 状态和不加权；本研究沿用并重新组织。 |
| I2 | Runner 启动评测 Skill | `automation开发/skills/harness-eval-launch/SKILL.md`：入口、准入、运行/评分分离、证据归因和设备边界；这是操作流程，不是学术分类。 |
| I3 | WorkBuddy 执行评测 Skill | `automation开发/adapters/workbuddy/skills/workbuddy-eval-execution/SKILL.md`：产品执行/回传职责与工作区约束。 |
| I4 | Benchmark adaptation standard | `docs/benchmark-adaptation-standard.md`：source/version、case、adapter、scorer、run 证据分层；支持 Runner/被测 Harness 边界。 |
| I5 | Harness 项目周报 | `reports/weekly/2026-12-13.md`：基础题区分度、题意歧义、运行/回收/格式与归因案例。 |
| I6 | 教师反馈摘要 | 用户于 W2-HARNESS-CAPABILITY-RESEARCH-02 提供的转述摘要；非正式 rubric，详见 `12-teacher-alignment.md`。 |
| I7 | 课程/高分项目材料检索 | 仓库 docs/reports 关键词检索未找到可核验 rubric 或高分项目经验材料；答辩对齐仍需补充来源。 |
