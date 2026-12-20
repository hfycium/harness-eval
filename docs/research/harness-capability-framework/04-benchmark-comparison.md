# 04 Benchmark 能力与归因比较

| Benchmark | 测量对象/评分 | 过程观察 | Harness 机制识别与盲区 |
|---|---|---|---|
| TraceTrial（项目既有题组） | 仓库 E8 等项目题目下的 trace、退出码、文件及过程结果 | 高，依赖 trace 完整性 | 属项目材料，不能与同名新论文混称；E8 显示 Runner shell 边界会污染观测 |
| TraceTrial-Bench / Trial by Trace (2026 preprint) | 95 题、40 机制属性，7 组件；Agent/Harness 分层评分，apparatus admission 单列 | 全文描述 TT/Trace IR、MEA、criterion evidence、机制候选链；原始环境状态/产物作 authority | 最直接竞品；全文审阅支持“过程与结果分开、Runner apparatus 不作 Harness 分”；需先复用/映射其任务合同。代码/题库及五产品可比性尚未审计，故暂不判其七 taxonomy 可直接采用 |
| SWE-bench / Verified | 真实 repo issue patch 是否通过测试 | 研究运行可保存 trajectory，leaderboard 多看 resolve rate | 测端到端软件工程；模型、提示、检索、patch 策略和测试混合 |
| TheAgentCompany | 模拟公司工作任务完成与环境状态 | 多步交互可追踪 | 长流程、工具与协作较强；模型和环境体验交互 |
| SpreadsheetBench | 真实 Excel 问题的工作簿判分 | 多聚焦结果与公式/编辑 | 可补重算、非目标内容保持、XML 检查；回收/解析不能算模型分 |
| AgentBench | OS/网页/数据库/游戏等多环境任务分 | 环境交互可见 | 覆盖广，机制辨识弱；跨异质环境总分掩盖失败层 |
| GAIA | 现实助手问题，答案/任务正确性 | 部分工具链可见 | 测联合助理能力；推理与工具混杂 |
| τ-bench | 用户+工具+策略交互，数据库终态；pass^k | 状态与交互可记录 | 多轮一致性和重复可靠性较直接，仍未随机化 Harness 子机制 |
| GAIA2 | 动态/异步环境行动 | 环境变化和事件轨迹突出 | 可测状态与异步恢复，跨产品环境等价难 |
| SpreadsheetBench 2 | 业务表格生成、调试、可视化；统一 scaffold 与产品基线 | 多轮工作流 | 新近比较 scaffold 影响；需注明论文/版本状态 |

现有体系主要测联合系统效用；过程轨迹能补充调用、效率、恢复、审批观察，但轨迹不等于因果证明。项目增量应是机制对照与跨产品归因，而非重复做终态排行榜。共同盲区包括同模型不同 scaffold 交叉少、版本和权限不同、单次运行不估方差、终态失败定位差、轨迹不完整、文件副作用/诚信/评分器影响常被弱化。Worker3 负责逐题选题，本研究不扩充候选题库。
