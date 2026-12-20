# 02 文献与技术研究

## 结论

直接提出跨领域“Harness 能力分类标准”的成熟共识有限。较扎实的证据来自相邻研究：scaffold/ACI 的干预对照、agent benchmark 的任务/环境设计、长程可靠性指标、上下文管理、工具协议、安全与追踪。故本项目框架是这些证据的综合操作化，不应宣称其已被某单篇论文验证。

| 资料/类型 | 方法与结论 | 对本项目的启发/边界 |
|---|---|---|
| [SWE-agent: Agent-Computer Interfaces Enable Automated Software Engineering](https://arxiv.org/abs/2405.15793), Yang et al., 2024, NeurIPS | 在软件 issue 环境比较 ACI 设计；作者报告定制 ACI 提升模型浏览/编辑仓库和运行命令能力。论文方法与结果见 §3–5 | 直接支持“工具接口/反馈设计可改变表现”；限于编码任务和其所用模型、环境，不等于所有 Harness 的因果效应 |
| [OpenHands: An Open Platform for AI Software Agents](https://arxiv.org/abs/2407.16741), Wang et al., 2024 | 平台架构拆为 Agent、Event Stream、Runtime，并讨论沙箱、工具、协作与评测；见 §2–4 | 可用作生命周期分层；平台论文的功能陈述不能当跨产品效果证明 |
| [OpenHands SDK](https://arxiv.org/abs/2511.03690), 2025 preprint/MLSys 2026 | 组合式 SDK；事件流、runtime、agent server 等架构，报告系统故障减少与多模型评测 | 为状态/事件、运行隔离、生产故障指标提供参考；结果为项目自身系统和数据 |
| [τ-bench](https://arxiv.org/abs/2406.12045), Yao et al., 2024 | 模拟领域规则、工具及用户交互，以数据库最终状态判定目标；提出 pass^k 衡量多次成功可靠性 | 同时观察工具使用与终态；终态仍无法单独归因是哪层导致失败 |
| [GAIA](https://arxiv.org/abs/2311.12983), Mialon et al., 2023 | 人类易做而现有模型困难的现实助理问题，组合推理、浏览、多模态与工具 | 混合能力结果，适合作端到端而不是纯 Harness 分数 |
| [AgentBench](https://arxiv.org/abs/2308.03688), Liu et al., 2023 | 多环境、多轮交互基准，含 OS、数据库、网页、游戏等 | 环境多样但跨环境总分不能解释单一机制；应保留环境与轨迹分项 |
| [TheAgentCompany](https://arxiv.org/abs/2412.14161), Xu et al., 2024/NeurIPS D&B 2025 | 自包含模拟公司，浏览、写代码、运行程序、协作；按职业任务完成度测量 | 可借鉴长程真实工作流与状态检查；分数依赖 agent/scaffold 和任务环境 |
| [SpreadsheetBench](https://arxiv.org/abs/2406.14991), 2024 NeurIPS D&B | 912 个真实论坛问题、工作簿任务，自动/近似在线判题 | 任务现实性强，评分器/文件格式/公式重算对结果有显著影响；终态不是机制分 |
| [SWE-bench](https://arxiv.org/abs/2310.06770), Jimenez et al., 2023 | 真实 GitHub issue，Docker 环境及测试验证补丁 | 端到端代码修复能力；测试缺陷、版本、patch 选择和 scaffold 均为混杂因素 |
| [SWE-bench Verified](https://openai.com/index/introducing-swe-bench-verified/), OpenAI 2024 官方 | 人工复核 500 题并标准化评估 | 官方复核说明任务有效性重要；不是 Harness 机制分类 |
| [Agent Reliability / pass^k](https://arxiv.org/abs/2406.12045), τ-bench | 多次独立运行全部成功的比例 `(success count of k-run tasks)/tasks` | 衡量可靠性，必须报告任务数、重复次数和成功定义；不能把少量单跑当稳定性 |
| [Context engineering for agents](https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents), Anthropic, 2025 官方工程文章 | 工程建议：为有限 context 选择、组织、压缩相关信息 | 厂商实践主张，提供可操作变量；不属同行评审因果证据 |
| [Building effective agents](https://www.anthropic.com/research/building-effective-agents), Anthropic, 2024 | 将 agent 系统区分为 workflow 与自主 agent，强调简单组合、工具增强及评估 | 有助区分固定流程与动态控制；文章是工程指导，不是统一测量框架 |
| [Model or Scaffold? Decomposing the Ability of AI Coding Agents](https://arxiv.org/abs/2611.41619), 2026 preprint | 汇集多模型/多 scaffold SWE-bench runs，用解释型 IRT 分解模型、scaffold、交互效应 | 直接契合因子设计；预印本、任务/项目异质与 run 可比性限制外推，答辩前核对正式版本 |
| [Agent Evaluation Reliability: More Tasks Won't (Always) Fix an Agent Leaderboard](https://arxiv.org/abs/2610.00651), 2026 preprint | 多层统计分解任务、模型、scaffold 间排名可靠性 | 支持“多做题不一定解决设计混杂”；预印本结论需限定数据集 |
| [OpenAI: Harness engineering](https://openai.com/index/harness-engineering/), 2026 官方工程报告 | Codex agent-first 开发实践，强调仓库/工具/测试/文档共同塑造代理工作环境 | 厂商工作流主张，不是受控 benchmark；可作为产品层工程实践案例 |

## 源码证据原则

开源项目的具体 revision 与模块索引列于 [03 架构分析](03-architecture-analysis.md)。源码事实只证明某 revision 的代码路径/能力存在。若没有对应运行日志、配置、模型/API 版本和测试，不能推断该路径在官方产品中启用，也不能由源码功能直接推出能力效果。

## 综合推导

文献共同指向三点：代理表现是模型与 scaffold 的交互项；环境与接口塑造动作成本和反馈信息；终态分数与过程机制不是同一构念。主流 benchmark 已证明工具环境和真实工作任务可测，但较少通过同模型随机交叉、故障注入、接口替换和逐步 trace 来识别 Harness 因果贡献。项目增量价值因此在于**可归因的机制试验与跨产品证据分层**，不是再造一个以成功率为主的排行榜。

## 新的直接对照证据：TraceTrial-Bench

项目的 TraceTrial/E8 历史运行，与 2026 年 10 月公开的 *Trial by Trace: Benchmarking AI Agent Harnesses for Reliability and Failure Attribution*（TraceTrial-Bench）是不同对象，名称不能混称。该预印本直接提出七组件 Harness reliability、95 个机制任务、trajectory tracing、多源证据获取和逐 run failure attribution，并报告任务成功与 Harness criterion 失败可同时出现。它显著提高本项目对“新体系增量”的论证门槛：不得再宣称首次提出独立 Harness 评价体系。可研究增量应转为该基准在五款产品、课程约束下的黑盒可观察性适配、Runner/环境边界和项目异常归因。当前只核验 arXiv 元数据/摘要和公开仓库首页，尚未完成任务 manifest、实现、评分器的逐项审计；不能把摘要结果外推。见 R26 与 [Benchmark 比较](04-benchmark-comparison.md)。
