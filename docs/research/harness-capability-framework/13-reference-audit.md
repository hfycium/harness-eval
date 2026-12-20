# 13 来源与引用核查记录

核查时间：2026-12-15（UTC / 北京日期）。本记录针对第一轮引用清单 31 条（R1–R25 + I1–I6）；新增直接竞争来源 R26–R27 和内部 I7 属本轮补充。将“元数据/链接可达”“论文内容核读”“源码 revision 核验”分开，避免把网页打开说成完整复现。

## 已核验的一手页面/全文

| ID | 核查方式 | 对引用准确性的修订/限制 |
|---|---|---|
| R1 SWE-agent | arXiv 元数据、摘要、NeurIPS PDF入口核对 | 作者 John Yang et al.; 2024; ACI研究与任务结果按摘要限定，不作跨领域因果 |
| R2 OpenHands platform | arXiv 元数据/摘要核对 | 正式题名为 *OpenHands: An Open Platform for AI Software Developers as Generalist Agents*；ICLR 2025；已修正引用 |
| R4 τ-bench | arXiv 元数据/摘要核对 | Shunyu Yao et al.; 2024; 明确 database goal state 与 pass^k |
| R5 GAIA | arXiv 元数据/摘要核对 | Grégoire Mialon et al.; 2023; 标 466 问题/复合能力，不误称机制测量 |
| R6 AgentBench | arXiv v3 元数据/摘要核对 | Xiao Liu et al.; arXiv v3 2025-10；ICLR 2024；8 environments |
| R7 TheAgentCompany | arXiv v3 元数据/摘要核对 | Frank F. Xu et al.; 2024/v3 2025-09；报告使用当前摘要约 30% 自主完成说法，数字依 paper version |
| R8 SpreadsheetBench | arXiv v2 元数据/摘要核对 | Zeyao Ma et al.; NeurIPS 2024 Spotlight；912 个真实论坛问题 |
| R9 SWE-bench | arXiv v3 元数据/摘要核对 | Carlos E. Jimenez et al.; ICLR 2024；真实 issue + patch/test |
| R10 SWE-bench Verified | OpenAI 官方页面及更新日期核对 | 2024-08-13 发布，页面 2025-02 更新；明确是 OpenAI 与基准作者的人工复核子集/官方主张 |
| R11 Anthropic context engineering | 目标 URL 重定向到 Anthropic research 页面 | 发布日为 2025-09-29；正文定义 context 为当前模型采样 token 集并强调循环信息整理；工程主张，不是实验因果 |
| R12 Building effective agents | Anthropic 官方页核对 | 2024-12-19；页面提示旧工具景观已变化；本文仅引用 workflow/agent 概念，不把工具名当现状 |
| R23 Harness engineering | OpenAI 官方页核对 | 2026-02-11，作者 Ryan Lopopolo；属于实践报告/设计主张，不是受控实验 |
| R19–R22 | arXiv 元数据核对 | 已补作者/提交日期/version；新预印本/项目材料仍需标预印本，勿据摘要声称同行评审 |
| R26 TraceTrial-Bench | arXiv v1 50 页 PDF 全文 §§2–6、Appendix B/D；GitHub 项目首页 | 确认七组件、40 properties、95 tasks、Agent/Harness 双层、apparatus admission gate、Trace IR/MEA 和 candidate-link vs validated propagation 差异；任务清单/评分代码未逐一审计 |
| R27 Gaia2 | arXiv 元数据/摘要、OpenReview 入口核对 | ICLR 2026 Oral；动态异步环境、write-action verifier；仍是联合 agent 能力评测 |

## 仍属链接/架构线索，未作固定 revision 代码审计

R13 Codex CLI、R15 OpenHands、R16 Aider、R17 Cline、R18 Gemini CLI 的引用指向公开仓库或目录；分支会变，03 中模块路径是检索线索，**不构成固定 commit 的源码事实核验**。闭源 Claude Code R14 为官方文档，公开声明不提供内部实现证据。TraceTrial 源码 repo 首页已到达，但本轮未取固定 SHA、运行其 scorer 或打开 95 个 task manifest。OpenHands repo 首页可达，未审固定 SHA 的代码实现。

R3 的 arXiv 版本 v2（2026-04-22）记为 MLSys 2026 accepted paper；R10–R12/R23 官方来源分别按发布内容而非同行评审处理。I1–I5 为仓库规范/Skill/周报，阅读对应文件；I6 是本任务用户转述的教师反馈摘要，已明确非课程原文；I7 是仓库搜索未定位正式课程/高分项目材料的记录。R25、研究推荐属于本报告推导，不是外部文献。

## 准确性与引用限制

- 原 31 条均有可定位书目信息或内部路径；直接打开核读的范围按表披露，不称 31 条都已完整逐页复核。
- 主要新事实——TraceTrial-Bench——已完整读论文，修订了本项目原创性/增量价值描述。论文自身限制为任务覆盖不均、每个 model×task×harness 只选一个 execution、配置/任务修订/预算差异限制因果推断；不能把它结果直接转移到本项目五款产品。
- 源码网址如未锁定 commit，只能写“仓库现有结构/查阅路径”，不能称具体固定 revision 事实。下一步若要依据其复用任务，须冻结 Git SHA、清点许可、题合同、adapter、评分器和跨产品准入。
