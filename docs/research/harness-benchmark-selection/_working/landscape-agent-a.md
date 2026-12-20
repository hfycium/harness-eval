# Agent Benchmark 景观调研笔记（子代理 A · 联网核查版）

- **调研角色**：Harness 评测项目 · 调研子代理 A
- **工作目录**：`F:\大学\大三上\Harness评测-交付`
- **访问 / 核查日期**：**2026-12-15**（本文所有来源 URL 均于该日联网访问核查；来源索引见文末）
- **覆盖范围**：AgentBench、GAIA、ToolBench、API-Bank、BFCL、WebArena、AssistantBench、AppWorld、WorkArena/WorkArena++、BrowseComp（共 **10 款 / 10 条记录**，WorkArena 与 ++ 合并为 1 条）
- **调研方法**：优先官方仓库 README / LICENSE、arXiv 原页、论文 PDF、官方项目主页；关键数字均标注来源编号 `[S#]`。**无法从官方一手来源核实的写 `unknown` 并说明原因，绝不编造。**（本轮已修正上一版多处 unknown，修正项见第七节。）
- **本地参考**：仅读取 `benchmarks/catalog.json`（未修改）；其中 TraceTrial-Bench 记为「95 题、7 维度、Harness/Agent 双层评分、执行轨迹归因」，本文第 13 项据此讨论互补关系。

> **判定前提（严格区分两类评测）**：本项目评测对象是 **Agent Harness（执行框架）**——工具调用、上下文/状态、编排、异常恢复、验证终止、权限、可观测性——而不是模型本身的知识/推理/函数调用能力。因此：
> - **模型/函数调用能力榜**：BFCL、API-Bank、ToolBench。评的是「模型输出的函数/API 调用是否正确」，不评产品执行框架的机制，**对 Harness 研究增量有限（低）**。
> - **答案层能力榜**：GAIA、AssistantBench、BrowseComp。只评最终答案（部分靠 LLM 裁判），明确不评推理/执行过程，**Harness 增量中-低**。
> - **环境型 Agent 评测**：AgentBench、WebArena、AppWorld、WorkArena/++。具备可复现环境、状态/终态验证，部分可留轨迹，**Harness 增量中→高**；其中 WebArena、AppWorld、WorkArena/++ 为最高价值候选。

---

## 一、结论速览（先看这页）

| # | Benchmark | 性质判定 | Harness 价值 | 建议 | 一句话理由 |
|---|---|---|---|---|---|
| 1 | AgentBench | 多环境 LLM-as-Agent 能力榜 | 中 | **储备** | 环境广度好，但偏模型能力、任务数未文本化、无轨迹归因 |
| 2 | GAIA | 通用助手答案评测 | 中-低 | **储备** | 只评答案、明确不评推理过程；gated + 传播限制 |
| 3 | ToolBench | 模型工具调用/规划榜 | 低-中 | **储备** | 评模型产出解的优劣，Win Rate 依赖模型裁判 |
| 4 | API-Bank | 模型函数调用榜（小规模） | 低 | **排除/储备** | 314 对话 / 753 调用，几乎不触及 Harness 机制 |
| 5 | BFCL | 纯模型函数调用榜 | **低** | **排除（基线）** | 典型模型能力榜，仅用于隔离「模型贡献 vs Harness 贡献」 |
| 6 | WebArena | 可复现 web 环境 agent 评测 | **高** | **建议** | 812 题、6 站点、终态 evaluator、轨迹可存 |
| 7 | AssistantBench | 长程 web 答案评测 | 中-低 | **储备** | live web 不可复现、dev 仅 33 带答案、只评答案 |
| 8 | AppWorld | 可控 app 世界交互编码 agent | **高** | **建议** | 750 题、state-based 单测 + 附带损害检测；**MCP 原生支持 Codex 等 CLI agent** |
| 9 | WorkArena/++ | 企业工作流 web agent 评测 | **高** | **建议（重点）** | 19912/682 题、validate 终态、企业组合工作流；与项目 ServiceNow 方向契合 |
| 10 | BrowseComp | 浏览 agent 答案评测（LLM 裁判） | 低-中 | **储备** | 只评短答案 + LLM 裁判，可复现性与归因弱 |

**纳入优先级**：WorkArena/++ ≈ AppWorld ≈ WebArena（重点，环境载体）＞ AgentBench（广度对照，储备）＞ GAIA / ToolBench / AssistantBench / BrowseComp（储备）＞ API-Bank / BFCL（排除，仅作基线）。

---

## 二、总表 A：身份、规模与许可（关键数字均带来源编号）

| # | 名称 | 官方链接 | 论文标题 / arXiv / 发表时间 | 任务数量与分类 | 开源与许可证 |
|---|---|---|---|---|---|
| 1 | **AgentBench** | https://github.com/THUDM/AgentBench [S1] | *AgentBench: Evaluating LLMs as Agents*；arXiv:**2308.03688**；2023-08；ICLR 2024 [S3] | **8 环境**：OS、DB、KG、DCG、LTP（新建 5）+ HH(ALFWorld)、WS(WebShop)、WB(Mind2Web)（重编 3）；Dev/Test 两 split [S1]。**任务总数 unknown**：README 仅以 `statistics.png` 图片给出，正文无文本数字，不臆造 [S1] | **Apache License 2.0**（已抓官方 LICENSE 文件确认 [S2]）；代码 + Docker 镜像开放；2025-10-10 主分支改为 AgentBench FC，旧版需回退 v0.1/v0.2 [S1] |
| 2 | **GAIA** | 论文 https://arxiv.org/abs/2311.12983 [S4]；数据 https://huggingface.co/datasets/gaia-benchmark/GAIA；榜单 https://huggingface.co/spaces/gaia-benchmark/leaderboard | *GAIA: a benchmark for General AI Assistants*；arXiv:**2311.12983**；**2023-11-21**（v1）[S4] | **466 题**（发布题目与答案，其中 **300 题保留答案**供 leaderboard）；三级：Level1（≤5 步、≤1 工具）、Level2（5–10 步、多工具）、Level3（任意步/工具）[S4] | 数据集 **gated**（需 HF 申请批准）；具体许可证官方可读页未明示 → **unknown**；有「不公开传播题目/答案」类提交约束（以官方数据集卡为准） |
| 3 | **ToolBench** | https://github.com/OpenBMB/ToolBench [S6] | *ToolLLM: Facilitating Large Language Models to Master 16000+ Real-world APIs*；arXiv:**2307.16789**；2023-07；ICLR 2024 spotlight [S7] | **3451 tools / 16464 APIs / 126486 instances / 469585 真实 API 调用 / 平均 4.0 推理轨迹**；G1 单工具、G2 类内多工具、G3 集合内多工具；每测试子集采 200 [S6] | **Apache 2.0**，且明示「solely for research and educational purposes」[S6] |
| 4 | **API-Bank** | https://github.com/AlibabaResearch/DAMO-ConvAI/tree/main/api-bank [S8] | *API-Bank: A Benchmark for Tool-Augmented LLMs*；arXiv:**2304.08244**；2023-04；EMNLP 2023 [S8][S10] | 评测系统：**73 API tools / 314 对话 / 753 API calls**；训练集：**1888 对话 / 2138 APIs / 1000 领域**；lv1/lv2/lv3 三级 [S8] | **Apache License 2.0**（已抓官方 LICENSE 文件确认 [S9]）；代码 + 数据（HF: liminghao1630/API-Bank）开放 [S8] |
| 5 | **BFCL** | https://github.com/ShishirPatil/gorilla/tree/main/berkeley-function-call-leaderboard [S11]；榜单 https://gorilla.cs.berkeley.edu/leaderboard.html | *The Berkeley Function Calling Leaderboard (BFCL): From Tool Use to Agentic Evaluation of Large Language Models*；**ICML 2025**（PMLR v267, patil25a；OpenReview `2GmDdhBdDk`）[S12][S13]；**arXiv 号 unknown**：官方 README/论文页均未给 arXiv 号，网络误传的 2406.12057 实为天体物理论文，故不填 | 论文载 **5551 question-function-answer pairs**（不同二手来源口径有差异，官方 README 未列总数，以论文为准需二次核对）；Fundamental / Live（>67k 社区样例）/ Agentic（8 suites + 1k queries）；V4 增 agentic web search / memory / format sensitivity [S11][S13] | **Apache 2.0**（README 明示「All the leaderboard statistics, and data used to train the models are released under Apache 2.0」[S11]）；`pip install bfcl-eval` |
| 6 | **WebArena** | https://github.com/web-arena-x/webarena [S14]；主页 https://webarena.dev/ | *WebArena: A Realistic Web Environment for Building Autonomous Agents*；arXiv:**2307.13854**；2023-07 [S15] | **812 tasks** [S14]；6 类自托管站点：shopping、shopping_admin、reddit、gitlab、map、wikipedia（+homepage 占位）；另发布约 **170 题人工轨迹** [S14] | 代码开源（canonical 实现）；许可证官方 README 正文未明示 → **unknown**（需另查仓库 LICENSE）；环境需自建（Docker / AMI） |
| 7 | **AssistantBench** | 主页 https://assistantbench.github.io/ [S17]；论文 https://arxiv.org/abs/2407.15711 [S16] | *AssistantBench: Can Web Agents Solve Realistic and Time-Consuming Tasks?*；arXiv:**2407.15711**；**v1 2024-07-22，v2 2024-10-21** [S16] | **214 tasks** [S16]（覆盖 258 网站 / 525+ 页面，项目主页 [S17]）；**dev(validation) 仅 33 题带答案**，test 隐藏答案需提交打分；领域多样 | 论文 arXiv 页标注 **CC BY 4.0**；HuggingFace 数据 gated，具体数据集许可未在可读官方页确认 → **unknown** |
| 8 | **AppWorld** | **https://github.com/StonyBrookNLP/appworld**（本轮已定位，修正上一版 unknown [S18]）；论文 https://arxiv.org/abs/2407.18901 [S19]；主页 https://appworld.dev/ | *AppWorld: A Controllable World of Apps and People for Benchmarking Interactive Coding Agents*；arXiv:**2407.18901**；**2024-07-26**；ACL 2024 Camera Ready / **Best Resource Paper** [S18][S19] | Engine：**9 个日常 app / 457 APIs / 100+ 数据库表 / ~100 虚拟用户**；Benchmark：**750 tasks**，分 normal 与 challenge 两档；4 个子集 train/dev/test_normal/test_challenge [S18][S19] | **Apache 2.0**（公开部分）；**保护部分**：Apache 2.0 + 额外要求「公开再分发（含衍生品）必须保持加密格式」，打包为 `.bundle` 加密文件；训练模型/提供输出不构成 redistribution [S18] |
| 9 | **WorkArena / WorkArena++** | https://github.com/ServiceNow/WorkArena [S20] | *WorkArena: How Capable are Web Agents at Solving Common Knowledge Work Tasks?* arXiv:**2403.07718**，ICML 2024 [S21]；*WorkArena++: Towards Compositional Planning and Reasoning-based Common Knowledge Work Tasks* arXiv:**2407.05291**，NeurIPS 2024 [S22] | WorkArena-L1：**19912 unique instances / 33 atomic tasks**（KB/forms/service catalogs/lists/menus/dashboards）；WorkArena++：**682 tasks**（L2/L3 组合任务，每个采样数千配置）[S20] | ServiceNow 实例 **gated**（HF: ServiceNow/WorkArena-Instances，需填表批准 + HF 授权）[S20]；代码/数据具体许可 README 未明示 → **unknown** |
| 10 | **BrowseComp** | 评测脚本 https://github.com/openai/simple-evals/blob/main/browsecomp_eval.py [S25]；论文 https://arxiv.org/abs/2504.12516 [S23]；公告 https://openai.com/index/browsecomp/ | *BrowseComp: A Simple Yet Challenging Benchmark for Browsing Agents*；arXiv:**2504.12516**；**2025-04-16**；作者 Jason Wei 等（OpenAI）[S23] | **1266 questions**；答案为短文本、易核对；数据为加密 CSV（problem/answer 经 canary 解密）[S23][S25] | **`simple-evals` 仓库 MIT License**（已抓官方 README「Legal Stuff」：BrowseComp 列于 MIT 下 [S24]）；仓库 2025-07 起停止更新，仅保留 HealthBench/BrowseComp/SimpleQA 参考实现 [S24] |

---

## 三、总表 B：评测性质、运行环境与纳入建议

| # | 名称 | 测量目标（测什么） | 评分方式 | 运行环境 | 模型依赖 | Harness 价值 | 建议 |
|---|---|---|---|---|---|---|---|
| 1 | AgentBench | 多环境下 LLM-as-Agent 的任务完成与决策 | 各环境内置 evaluator（DB 查 SQL 结果、OS 查系统状态、KG 用 Answer F1、DCG 用胜率等），程序检查为主；README 未集中列统一指标 | Docker Compose + Redis(≥7) + MySQL8 + Freebase/Virtuoso + 多 task worker；**webshop 需 ~16GB RAM**；推荐 Python3.9 [S1] | **高** | 中 | 储备 |
| 2 | GAIA | 通用助手多步检索/多模态/工具使用（**只评答案**） | 近似精确匹配，按答案类型规范化；**论文明确「不评判推理过程」**；无模型裁判 [S4] | 开放网络 + 附件（图像/表格）+ 工具；零样本 | **高**（GPT-4+插件约 15%，人类约 92% [S4]） | 中-低 | 储备 |
| 3 | ToolBench | LLM 工具调用与多步规划（DFSDT） | **混合**：Pass Rate（确定性）+ Win Rate（ChatGPT 裁判，与人工一致性 **87.1%/80.3%** [S6]） | Python≥3.9；RapidAPI backend（需 toolbench key / 自有 key）；ToolEval 需 OpenAI key；StableToolBench 可本地模拟 [S6] | **高** | 低-中 | 储备 |
| 4 | API-Bank | LLM 的 API 规划/检索/调用（lv1→lv3 递增） | 确定性 evaluator（`evaluator.py`/`evaluator_by_json.py`/`lv3_evaluator.py`）；**具体指标 README 未列 → partial unknown** [S8] | Python + `simulator.py`/`tool_manager.py` 本地 API 模拟；`googletrans` 与 `gradio` 依赖冲突（需卸载 googletrans）[S8] | **高** | 低 | 排除/储备 |
| 5 | BFCL | 模型**函数调用**正确率（含多轮/agentic 扩展） | **确定性**：AST 子串匹配（用 ast 作函数执行代理）+ 执行响应匹配 + 多轮 state/response 双检查 + agentic 严格 exact-match；**无模型裁判** [S11][S13] | Python3.10；`bfcl-eval`；可选 SerpAPI（web_search 类）；API 模型或本地 OSS 模型 [S11] | **高** | **低**（模型函数调用榜） | 排除（基线） |
| 6 | WebArena | 真实 web 环境中的多步交互与终态达成 | **确定性终态 evaluator**（success rate）；轨迹可存为 HTML，便于可观测性分析 [S14] | Docker 自托管 6 站点 + Playwright + VM/AMI；需配 URL、auto-login cookies、OpenAI key；环境可重置 [S14] | 中-高 | **高** | 建议 |
| 7 | AssistantBench | 长程、耗时 web 任务的信息检索与答案 | 确定性自定义打分（token-F1、数字比率+对数惩罚、JSON 键检查）；输出 accuracy/answer rate；**无模型裁判**；论文称无模型超过 26 分 [S16] | live open web + web search/browser（Playwright）；dev 集 33 题 | **高** | 中-低 | 储备 |
| 8 | AppWorld | 多 app API 交互 + 交互代码生成 + 状态达成 | **确定性 state-based 单元测试**（DB 状态，非过程），检测 collateral damage；指标 TGC/SGC/task success；**无模型裁判** [S18][S19] | Python3.11+ sandbox + 457 app APIs + 100+ DB 表 + mock world；本地可控；**支持 Docker / MCP（HTTP+STDIO）** [S18] | 中-高 | **高** | 建议 |
| 9 | WorkArena/++ | 企业知识工作流；L2/L3 测组合规划/推理/记忆 | **确定性** `env.task.validate()` 终态检查（reward=1），提供 `cheat()`/oracle 对照；**无模型裁判** [S20] | gated ServiceNow 实例 + BrowserGym + Playwright（包 `browsergym-workarena`）+ HF 授权；推荐 AgentLab 并行 [S20] | 中-高 | **高** | 建议（重点） |
| 10 | BrowseComp | 浏览 agent 的持久检索与「找到难找信息」能力 | **LLM 裁判**：GRADER_TEMPLATE 判 extracted answer 是否匹配参考答案（yes/no）+ accuracy [S23][S25] | live internet + `simple-evals` + grader model（OpenAI API） | **高**（判分亦依赖 grader model） | 低-中 | 储备 |

---

## 四、五款产品适配难度逐款矩阵

五款产品按形态分两组：**CLI 组**＝Codex、DSH 工作站 CLI；**GUI 组**＝WorkBuddy、豆包工作、元宝 Mac GUI（Computer Use / 浏览器操作）。难度分级：低 / 中 / 高 / 很高。

| Benchmark | Codex（CLI） | DSH 工作站 CLI | WorkBuddy（GUI） | 豆包工作（GUI） | 元宝 Mac GUI | 整体 |
|---|---|---|---|---|---|---|
| 1 AgentBench | 中：本机 Docker 部署 + 按 agent 接口接入 | 中：同上 | 高：agent action 需替换为 GUI 操作 | 高：同左 | 高：同左 + 跨机容器条件难等价 | 高 |
| 2 GAIA | 中：需联网 + 附件 + 浏览器工具 | 中：同左 | 中-高：各产品联网/附件工具差异大 | 中-高：同左 | 中-高：同左 | 中-高 |
| 3 ToolBench | 中-高：需注入 16464 API 工具描述 + key | 中-高：同左 | 高：缺标准 function-calling 接口 | 高：同左 | 高：同左 | 高 |
| 4 API-Bank | 中：本地 API 模拟较易接入 | 中：同左 | 高：无标准工具调用通道，不自然 | 高：同左 | 高：同左 | 高 |
| 5 BFCL | 中：若产品有 FC API 可对接，但评的是模型接口 | 中：同左 | 高：无 FC 接口；且偏离项目目标 | 高：同左 | 高：同左 | 高（且偏离目标） |
| 6 WebArena | 低-中：Playwright 控浏览器 + 对接 action space | 低-中：同左 | 中：Computer Use 天然适配浏览器，需访问同一自托管环境 | 中：同左 | 中：同左 + 需解决跨机网络/cookies | 中 |
| 7 AssistantBench | 中：需联网搜索/浏览器 | 中：同左 | 中：live web 动态导致非等价 | 中：同左 | 中：同左 + 答案随时间失效 | 中 |
| 8 AppWorld | **低**：官方有「Evaluating Terminal Agents (Codex, Gemini…) via AppWorld MCP」指南 [S18] | 低-中：可经 MCP/HTTP 暴露 457 APIs | 中：MCP GUI Client（Claude/Cursor/VSCode）可接入，需 GUI→MCP 桥 | 中：同左 | 中：同左 | **中（CLI 最优）** |
| 9 WorkArena/++ | 中：需控浏览器 + 对接 BrowserGym action | 中：同左 | 中：Computer Use 适配浏览器，但需 gated ServiceNow 实例 | 中：同左 | 中：同左 + 实例/复位成本 | 中（受许可阻塞） |
| 10 BrowseComp | 中：需持久联网浏览 | 中：同左 | 中：联网即可，但 live web + LLM 裁判削弱等价性 | 中：同左 | 中：同左 | 中 |

**跨产品公平性提示**：CLI 组普遍更易接工具/代码类 benchmark；GUI 组更适合浏览器/Computer Use 类。**AppWorld 是唯一官方明确给出 Codex 等 terminal agent 接入指南的 benchmark**，对 CLI 组最友好；WebArena / WorkArena 需解决「同一自托管环境 + 账号/cookies + 复位」的跨机一致性。

---

## 五、逐款详细结论（每款 15 项，对应任务要求的全部字段）

### 1. AgentBench
1. **官方链接**：https://github.com/THUDM/AgentBench [S1]
2. **论文**：*AgentBench: Evaluating LLMs as Agents*；arXiv:2308.03688；2023-08；ICLR 2024 [S3]
3. **开源与许可证**：**Apache 2.0**（LICENSE [S2]）；代码 + Docker 镜像开放；主分支 2025-10-10 改为 AgentBench FC（基于 AgentRL 的函数调用版），旧版回退 v0.1/v0.2 [S1]
4. **任务数量与分类**：**8 环境**（OS/DB/KG/DCG/LTP + HH/WS/WB），Dev/Test 两 split；**总数 unknown**（README 以 `statistics.png` 呈现，正文无数字）[S1]
5. **测量目标**：LLM-as-Agent 在多轮交互环境中的推理、决策与任务完成；覆盖操作系统、数据库、知识图谱、卡牌游戏、横向思维谜题、家务、网购、网页浏览
6. **评分方式**：各环境独立 evaluator（OS/DB 用 success rate、KG 用 Answer F1、DCG 用胜率、LTP 用 game progress、WB 用 Step Success Rate），逐任务归一化后平均得 Overall Score；程序检查为主 [S1][S3]
7. **运行环境**：Docker + compose；Redis(≥7)、MySQL8、Freebase/Virtuoso KG；5 类 task worker；Python3.9；**webshop ~16GB RAM**、alfworld 存在内存/磁盘泄漏 [S1]
8. **模型依赖**：**高**——本质是 LLM-as-Agent 能力榜，需把模型接入 controller/assigner 充当 agent
9. **Harness 价值**：**中**——多环境、多轮、有状态检查，对工具调用/上下文/状态管理有参考价值；但定位为模型能力榜，缺统一轨迹归因与异常恢复评分
10. **五款适配**：见第四节矩阵；CLI 组可本机 Docker 部署，GUI 组需把 action 接口替换为 GUI 操作，跨机容器条件难等价
11. **原始任务可复用**：中——任务定义与环境镜像公开，但强依赖 Docker 与旧版 Python 依赖，需固定版本
12. **预估执行成本**（估算，非官方数字）：中-高——多容器并行 + webshop 大内存 + 多轮调用；有 lite preset 可降并发 [S1]
13. **与 TraceTrial 互补**：提供「环境广度」（8 类）与任务完成度，可作 Harness 多环境广度对照；但其评分无轨迹归因，无法替代 TraceTrial 7 维度
14. **是否建议纳入**：**储备**——偏模型能力榜、环境重、任务数未文本化；仅在需要环境广度对照时选用
15. **代表性候选题**：OS、DB(dbbench)、KG 三类（状态变化明确、便于终态验证）；FC 版新增 alfworld / webshop

### 2. GAIA
1. **官方链接**：https://arxiv.org/abs/2311.12983 [S4]；数据 https://huggingface.co/datasets/gaia-benchmark/GAIA；榜单 https://huggingface.co/spaces/gaia-benchmark/leaderboard
2. **论文**：*GAIA: a benchmark for General AI Assistants*；arXiv:2311.12983；**2023-11-21**（v1）[S4]
3. **开源与许可证**：代码/排行榜开放；数据集 **gated**（需批准）；具体许可证 → **unknown**；有「不公开传播题目/答案」类约束
4. **任务数量与分类**：**466 题**（其中 300 题保留答案供 leaderboard）；Level1（≤5 步、≤1 工具）、Level2（5–10 步、多工具）、Level3（任意步/工具）[S4]
5. **测量目标**：通用 AI 助手的多步推理、网页浏览、多模态理解与工具使用；**只评最终答案** [S4]
6. **评分方式**：近似精确匹配，按答案类型规范化；**论文明确不评判推理过程**；无模型裁判 [S4]
7. **运行环境**：开放网络浏览 + 附件（图像/电子表格）+ 工具；零样本
8. **模型依赖**：**高**——事实性短答案，但能否拿到取决于模型浏览/工具/推理能力（GPT-4+插件约 15% vs 人类约 92% [S4]）
9. **Harness 价值**：**中-低**——多工具/浏览对编排有一定价值，但只评答案、不评轨迹，无法观察工具调用顺序/恢复/权限
10. **五款适配**：见第四节矩阵；需联网 + 附件 + 浏览器，各产品联网权限与附件工具差异大，难保证等价条件；gated 数据增加准入成本
11. **原始任务可复用**：中——gated 且有传播限制；dev 题可本地验证，但需遵守不得公开分发约束
12. **预估执行成本**（估算）：中——浏览/工具 API 调用
13. **与 TraceTrial 互补**：给「答案层正确性」，TraceTrial 给「轨迹层归因」；可对照「答案对了但 Harness 过程是否健康」，但需自行采集轨迹
14. **是否建议纳入**：**储备**——答案层对照有价值，但 Harness 增量有限、gated 与传播限制需评估
15. **代表性候选题**：Level2/Level3 多工具题（需多步检索 + 多模态附件类型）

### 3. ToolBench
1. **官方链接**：https://github.com/OpenBMB/ToolBench [S6]
2. **论文**：*ToolLLM: Facilitating LLMs to Master 16000+ Real-world APIs*；arXiv:2307.16789；2023-07；ICLR 2024 spotlight [S7]
3. **开源与许可证**：**Apache 2.0**，限定 research & educational purposes [S6]；数据、脚本、ToolLLaMA、retriever 开放
4. **任务数量与分类**：**3451 tools / 16464 APIs / 126486 instances / 469585 真实调用 / 平均 4.0 推理轨迹**；G1 单工具、G2 类内多工具、G3 集合内多工具；测试子集每集 200 [S6]
5. **测量目标**：LLM 使用真实 REST API 的工具调用能力与多步规划（DFSDT 深度优先决策树）
6. **评分方式**：**混合**——Pass Rate（确定性）+ Win Rate（ChatGPT 裁判比较 action sequence，与人工一致性 **87.1%/80.3%** [S6]）
7. **运行环境**：Python≥3.9；RapidAPI backend（需 toolbench key 或自有 RapidAPI key）；ToolEval 需 OpenAI key；StableToolBench 可本地模拟；Web UI [S6]
8. **模型依赖**：**高**——训练/评测 ToolLLaMA 的工具调用能力，Win Rate 还依赖裁判模型
9. **Harness 价值**：**低-中**——多步规划/工具检索/DFSDT 有参考价值，但评分面向「模型产出解的优劣」，不是对执行框架的状态/恢复/权限测量
10. **五款适配**：见第四节矩阵；需把大量 RapidAPI 工具暴露给产品并注入工具描述，工程量大；GUI 三款缺标准 FC 接口适配最难
11. **原始任务可复用**：中-高——数据开源、指令可复用；但真实 RapidAPI 调用可能失效，需靠 StableToolBench 模拟固定环境
12. **预估执行成本**（估算）：中——大量真实/模拟 API 调用 + 裁判调用
13. **与 TraceTrial 互补**：作为「工具调用广度/规划能力」对照，形成「能力 vs 机制」分层；Win Rate 依赖模型裁判，不能直接作 Harness 确定性证据
14. **是否建议纳入**：**储备**——明确为模型工具调用能力榜，Harness 增量有限
15. **代表性候选题**：G2/G3 多工具指令（跨工具规划），集成测试子集各 200 题

### 4. API-Bank
1. **官方链接**：https://github.com/AlibabaResearch/DAMO-ConvAI/tree/main/api-bank [S8]
2. **论文**：*API-Bank: A Benchmark for Tool-Augmented LLMs*；arXiv:2304.08244；2023-04；EMNLP 2023 [S8][S10]
3. **开源与许可证**：**Apache License 2.0**（LICENSE [S9]）；代码 + 数据（HF）开放
4. **任务数量与分类**：评测 **73 tools / 314 对话 / 753 API calls**；训练 **1888 对话 / 2138 APIs / 1000 领域**；lv1（单 API 检索调用）/lv2（检索+调用）/lv3（多轮规划）[S8]
5. **测量目标**：LLM 的 API 规划、检索与调用能力，按三级难度递增
6. **评分方式**：确定性 evaluator（`evaluator.py`/`evaluator_by_json.py`/`lv3_evaluator.py`），基于 API 调用抽取与结果匹配；**具体指标 README 未列 → partial unknown** [S8]
7. **运行环境**：Python + `simulator.py`/`tool_manager.py` 本地 API 模拟；`googletrans` 与 `gradio` 依赖冲突（demo 需先卸载 googletrans）[S8]
8. **模型依赖**：**高**——评测 LLM 生成正确 API 调用，Lynx 模型即为此微调
9. **Harness 价值**：**低**——聚焦函数调用正确性，规模小、单/少步为主，几乎不触及状态管理、异常恢复、编排
10. **五款适配**：见第四节矩阵；本地 API 模拟使 CLI 组相对可行；GUI 三款无标准工具调用通道，不自然
11. **原始任务可复用**：中——数据开源可复用，但任务偏函数调用、与产品形态匹配度低
12. **预估执行成本**（估算）：低-中——本地模拟 API，无需大量真实调用
13. **与 TraceTrial 互补**：补「函数调用正确性」基线，但与 7 维度双层评分几乎无重叠，增量有限
14. **是否建议纳入**：**排除/储备**——模型函数调用榜、规模小、Harness 增量有限；仅作函数级基线
15. **代表性候选题**：lv3 多步对话任务（若有需要）

### 5. BFCL（Berkeley Function Calling Leaderboard）
1. **官方链接**：https://github.com/ShishirPatil/gorilla/tree/main/berkeley-function-call-leaderboard [S11]
2. **论文**：*The Berkeley Function Calling Leaderboard (BFCL): From Tool Use to Agentic Evaluation of Large Language Models*；**ICML 2025**（PMLR v267 / OpenReview `2GmDdhBdDk`）[S12][S13]；**arXiv 号 unknown**：官方 README 与论文页均未给 arXiv 号，网络误传的 2406.12057 经核查为天体物理论文（IRASF11119），故不填
3. **开源与许可证**：**Apache 2.0**（README 原文「All the leaderboard statistics, and data used to train the models are released under Apache 2.0」[S11]）；`pip install bfcl-eval`
4. **任务数量与分类**：论文载 **5551 question-function-answer pairs**（二手来源口径不一，官方 README 未列总数）；Fundamental（单轮：simple/parallel/multiple）/ Live（>67k 社区样例）/ Agentic（8 suites + 1k queries）；V4 增 agentic web search / memory / format sensitivity [S11][S13]
5. **测量目标**：LLM **函数调用**能力——正确函数名与参数、并行调用、多候选函数选择，扩展到有状态多步 agentic 的弃权与推理
6. **评分方式**：**确定性**——AST 子串匹配（作函数执行代理）+ 执行响应匹配 + 多轮 state/response 双检查 + agentic 严格 exact-match；**无模型裁判** [S11][S13]
7. **运行环境**：Python3.10；`bfcl-eval`；可选 SerpAPI（web_search 类）；API 模型或本地 OSS 模型（vLLM/sglang）[S11]
8. **模型依赖**：**高**——直接评模型生成 function call 的质量，典型模型能力榜
9. **Harness 价值**：**低**——虽有多轮/agentic 扩展，但评的是模型接口层输出，不涉及产品 Harness 的上下文管理、异常恢复、权限、可观测性。**明确标注为函数调用榜，对 Harness 研究增量有限**
10. **五款适配**：见第四节矩阵；若产品提供 function-calling API 可对接，但评的是模型接口而非产品 Harness；即便适配也偏离项目目标
11. **原始任务可复用**：高——开源、确定性评分、无需真实环境；适合做模型能力基线
12. **预估执行成本**（估算）：低——AST 代理评分无需执行函数；仅执行响应类需运行函数
13. **与 TraceTrial 互补**：作为「模型能力基线」与 Harness 分对照，帮助**隔离模型贡献 vs Harness 贡献**；本身不评 Harness
14. **是否建议纳入**：**排除（作模型能力基线参考）**——不作为 Harness 主评测，仅用于说明「高分模型是否因 Harness 差而失败」
15. **代表性候选题**：multi-turn（800）、agentic（300）类作为模型基线子集

### 6. WebArena
1. **官方链接**：https://github.com/web-arena-x/webarena [S14]；主页 https://webarena.dev/
2. **论文**：*WebArena: A Realistic Web Environment for Building Autonomous Agents*；arXiv:2307.13854；2023-07 [S15]
3. **开源与许可证**：代码开源（canonical 实现）；许可证 README 正文未明示 → **unknown**；提供 Docker 环境与预装 AMI
4. **任务数量与分类**：**812 tasks** [S14]；6 类自托管站点（shopping、shopping_admin、reddit、gitlab、map、wikipedia + homepage 占位）；另约 170 题人工轨迹 [S14]
5. **测量目标**：agent 在真实感 web 环境中的多步交互与终态达成（类 OpenAI Gym 接口，accessibility tree 观察 + id-based 动作）
6. **评分方式**：**确定性终态 evaluator**（success rate），检查网站最终状态/URL/内容；轨迹可存为 HTML，便于可观测性分析 [S14]
7. **运行环境**：Docker 自托管 6 站点 + Playwright + 云 VM/AMI；需配 URL、auto-login cookies、OpenAI key；环境可重置；Python3.10+ [S14]
8. **模型依赖**：中-高——需 LLM agent 生成动作，但环境真实可复现、评分客观，模型与 Harness 贡献可分离观察
9. **Harness 价值**：**高**——真实浏览器交互、多步操作、状态变化、终态验证、轨迹留存，直接覆盖工具调用、状态、验证终止与可观测性
10. **五款适配**：见第四节矩阵；CLI 组经 Playwright 控浏览器并对接 action space；GUI 组 Computer Use 天然适配浏览器，但需访问同一自托管环境并保证隔离/复位
11. **原始任务可复用**：高——812 题开源、环境可自托管、评分确定，固定版本后可批量复用
12. **预估执行成本**（估算）：高——多站点 Docker/VM + 浏览器 + API 调用 + 环境复位；并行需 BrowserGym/AgentLab
13. **与 TraceTrial 互补**：**强互补**——WebArena 提供真实 web 轨迹与终态验证，TraceTrial 提供 7 维度轨迹归因，可在真实环境中做细粒度归因
14. **是否建议纳入**：**建议**——列为 Harness 重点候选，需先解决环境自建与五产品接入等价性
15. **代表性候选题**：shopping / reddit / gitlab 类别中的多步任务，按 `config_files` 中具体 task id 选取

### 7. AssistantBench
1. **官方链接**：https://assistantbench.github.io/ [S17]；论文 https://arxiv.org/abs/2407.15711 [S16]
2. **论文**：*AssistantBench: Can Web Agents Solve Realistic and Time-Consuming Tasks?*；arXiv:2407.15711；**v1 2024-07-22，v2 2024-10-21** [S16]
3. **开源与许可证**：HuggingFace 数据（gated）；论文页标注 **CC BY 4.0**；数据集具体许可 → **unknown**
4. **任务数量与分类**：**214 tasks** [S16]（258 网站 / 525+ 页面 [S17]）；dev(validation) **仅 33 题带答案**，test 隐藏需提交打分；领域多样
5. **测量目标**：web agent 完成真实、耗时（人类需数分钟）、需规划与跨步传递信息的任务
6. **评分方式**：确定性自定义打分（token-F1、数字比率+对数惩罚 `max{0,1−log(max/min)}`、字符串列表 F1、JSON 键检查）；输出 accuracy/answer rate；**无模型裁判**；论文称无模型超过 26 分 [S16]
7. **运行环境**：live open web + web search/browser（Playwright）；闭卷、检索增强、浏览器多设置；dev 集 33 题可用
8. **模型依赖**：**高**——依赖模型浏览/检索能力；SOTA web agent 分数近零 [S16]
9. **Harness 价值**：**中-低**——长程 web 导航（10–30 分钟/15–50 步）、规划与记忆传递有参考，但只评最终答案、不评轨迹，且 live web 不可复现，难以稳定归因
10. **五款适配**：见第四节矩阵；需联网搜索/浏览器，live web 动态性导致非等价、不可复现，答案可能随时间失效
11. **原始任务可复用**：中——dev 仅 33 题带答案且 live web 答案会过期；test 隐藏，复用受限
12. **预估执行成本**（估算）：中-高——web search + browser 循环调用
13. **与 TraceTrial 互补**：弱-中——作为「长程 web 答案层」参考；因不评轨迹且 live web，难以直接支撑 TraceTrial 式归因
14. **是否建议纳入**：**储备**——场景真实但不可复现、答案层评测，Harness 增量有限
15. **代表性候选题**：dev 集 33 带答案题（需多步检索与金额/日期推理类型）

### 8. AppWorld
1. **官方链接**：**https://github.com/StonyBrookNLP/appworld**（本轮定位，修正上一版 unknown [S18]）；论文 https://arxiv.org/abs/2407.18901 [S19]；主页 https://appworld.dev/
2. **论文**：*AppWorld: A Controllable World of Apps and People for Benchmarking Interactive Coding Agents*；arXiv:2407.18901；**2024-07-26**；ACL 2024 Camera Ready / Best Resource Paper [S18][S19]
3. **开源与许可证**：**公开部分 Apache 2.0**；**保护部分 Apache 2.0 + 额外加密再分发要求**（`.bundle` 加密包）；训练/提供输出不构成 redistribution [S18]
4. **任务数量与分类**：**9 apps / 457 APIs / 100+ DB 表 / ~100 虚拟用户**；Benchmark **750 tasks**（normal + challenge 两档）；4 子集 train/dev/test_normal/test_challenge [S18][S19]
5. **测量目标**：agent 通过 API 操作多个 app 并生成带复杂控制流的交互代码，基于环境反馈迭代；针对「简单 API 序列」不足的工具评测 [S19]
6. **评分方式**：**确定性 state-based 单元测试**（DB 状态，非过程），允许不同完成路径，同时检测 collateral damage；指标 TGC/SGC/task success；**无模型裁判** [S18][S19]
7. **运行环境**：Python3.11+ sandbox + 457 app APIs + mock world + DB；本地可控、无需真实外网；**一等公民 MCP 支持（HTTP/STDIO），并官方给出「Evaluating Terminal Agents (Codex, Gemini, etc) via AppWorld MCP」指南** [S18]
8. **模型依赖**：中-高——需 agent 生成交互代码并迭代，但环境确定、评分客观，Harness 与模型贡献较易分离
9. **Harness 价值**：**高**——多 app API 交互、状态跟踪、终态单测、附带损害检测，逐项对应 Harness 的状态、验证终止、异常与副作用控制
10. **五款适配**：见第四节矩阵；**CLI 组最优**（Codex 有官方 MCP 指南）；GUI 三款可经 MCP GUI Client（Claude/Cursor/VSCode 类）接入，但需 GUI→MCP 桥；需确认 Codex/DSH 的 MCP 客户端能力
11. **原始任务可复用**：高——750 任务、可控环境、确定性评分，固定 Engine 版本后可批量复用
12. **预估执行成本**（估算）：中——本地环境为主，主要是 LLM 生成/迭代代码的 token 成本
13. **与 TraceTrial 互补**：**强互补**——「state-based 单测 + collateral damage 检测」正是 TraceTrial 终态与副作用归因的范例，可在可控环境中做 Harness 机制细粒度研究
14. **是否建议纳入**：**建议**——列为 Harness 重点候选；CLI 组接入路径已官方铺好，优先验证 Codex/DSH 经 MCP 跑通
15. **代表性候选题**：normal 与 challenge 各抽样的多 app 任务（按官方 task split/id）

### 9. WorkArena / WorkArena++
1. **官方链接**：https://github.com/ServiceNow/WorkArena [S20]
2. **论文**：WorkArena *How Capable are Web Agents at Solving Common Knowledge Work Tasks?* arXiv:2403.07718，ICML 2024 [S21]；WorkArena++ *Towards Compositional Planning and Reasoning-based Common Knowledge Work Tasks* arXiv:2407.05291，NeurIPS 2024 [S22]
3. **开源与许可证**：代码开源（`browsergym-workarena`）；**ServiceNow 实例 gated**（HF: ServiceNow/WorkArena-Instances，需填表批准 + HF 授权 [S20]）；代码/数据具体许可 README 未明示 → **unknown**
4. **任务数量与分类**：L1 **19912 unique instances / 33 atomic tasks**（Knowledge Bases、Forms、Service Catalogs、Lists、Menus、Dashboards）；++ **682 tasks**（L2/L3 组合任务，测规划/推理/记忆）[S20]
5. **测量目标**：web agent 在企业知识工作平台（ServiceNow）中的常规任务处理；++ 测组合规划、推理与记忆
6. **评分方式**：**确定性** `env.task.validate()` 终态检查（reward=1），提供 `cheat()`/oracle 对照；**无模型裁判** [S20]
7. **运行环境**：gated ServiceNow 实例 + BrowserGym + Playwright；推荐 AgentLab 并行实验 [S20]
8. **模型依赖**：中-高——需 web agent 操作浏览器，但环境可复现、评分客观，适合 Harness 与模型贡献分离
9. **Harness 价值**：**高**——企业工作流、组合规划/记忆、终态验证，L2/L3 直接考察编排与状态；与项目已有 ServiceNow/TheAgentCompany 方向高度契合
10. **五款适配**：见第四节矩阵；GUI 组 Computer Use 天然适配浏览器，但需访问 gated ServiceNow 实例；CLI 组需控浏览器并对接 BrowserGym action；共同难点是实例访问/许可成本与复位
11. **原始任务可复用**：中——任务定义公开、评分确定，但强依赖 gated ServiceNow 实例与账号许可，复用门槛高
12. **预估执行成本**（估算）：高——ServiceNow 实例许可/账号 + 浏览器 + API 调用 + 复位
13. **与 TraceTrial 互补**：**强互补**——企业级组合工作流 + 终态验证，可对照 Harness 编排/状态/记忆；与本地 catalog 中 WorkArena 条目（candidate_only、待核实实例许可）一致
14. **是否建议纳入**：**建议（重点）**——与项目已有 TheAgentCompany/ServiceNow 工作衔接最佳；前提是先拿到 ServiceNow 实例访问与许可
15. **代表性候选题**：WorkArena++ L2/L3 组合任务；L1 的 knowledge_base / forms / service_catalogs 类别

### 10. BrowseComp
1. **官方链接**：评测脚本 https://github.com/openai/simple-evals/blob/main/browsecomp_eval.py [S25]；论文 https://arxiv.org/abs/2504.12516 [S23]
2. **论文**：*BrowseComp: A Simple Yet Challenging Benchmark for Browsing Agents*；arXiv:2504.12516；**2025-04-16**；Jason Wei 等（OpenAI）[S23]
3. **开源与许可证**：**MIT License**（`simple-evals` 仓库「Legal Stuff」明确 BrowseComp 列于 MIT 下 [S24]）；仓库 2025-07 起停止更新，仅保留参考实现 [S24]
4. **任务数量与分类**：**1266 questions**；答案为短文本、易核对；数据为加密 CSV（problem/answer 经 canary 解密）[S23][S25]
5. **测量目标**：浏览 agent 的持久性与创造性——「找到难找信息」的核心能力；作者类比「编程竞赛对编码 agent」[S23]
6. **评分方式**：**LLM 裁判**——GRADER_TEMPLATE 让 grader model 抽取最终答案并判是否匹配参考答案（yes/no）+ accuracy [S23][S25]
7. **运行环境**：live internet（持久浏览）+ `simple-evals` + grader model（OpenAI API）
8. **模型依赖**：**高**——测浏览 agent 能力，判分本身也依赖 grader model
9. **Harness 价值**：低-中——测持久浏览/检索毅力，但只评最终短答案 + LLM 裁判，轨迹/状态/恢复信号弱
10. **五款适配**：见第四节矩阵；需联网浏览，CLI/GUI 均可能，但 live web + LLM 裁判使可复现性与等价性偏弱
11. **原始任务可复用**：中——CSV 公开但经加密/canary 解密，答案细节隐藏；题目本身可用
12. **预估执行成本**（估算）：中-高——大量 web 浏览 + grader model 调用
13. **与 TraceTrial 互补**：弱-低——纯答案层 + LLM 裁判；仅作「持久浏览能力」参考，难支撑确定性轨迹归因
14. **是否建议纳入**：**储备**——偏浏览能力榜、LLM 裁判、Harness 增量有限
15. **代表性候选题**：无公开细粒度 task id（数据集加密）；若选用需整集或随机抽样

---

## 六、与 TraceTrial-Bench 的互补关系小结

TraceTrial-Bench 核心资产：**95 题 / 7 维度 / 双层 Harness+Agent 评分 / 执行轨迹归因**，强在「过程与健康度归因」。10 款可分三类角色：

1. **强互补（可复现环境 + 终态/状态验证 + 轨迹）**：WebArena、AppWorld、WorkArena/++。提供真实或可控环境，可让五款产品产生可核对轨迹，再套用 TraceTrial 7 维度归因，形成「环境载体 + 归因标尺」组合。**这是最值得投入的方向**。
2. **答案层对照（只评结果，需自行采轨迹）**：GAIA、AssistantBench、BrowseComp。可检验「答案正确但 Harness 过程是否健康」，但需额外采集轨迹；且 AssistantBench/BrowseComp 的 live web/LLM 裁判削弱可复现性。
3. **能力基线（模型/函数调用榜）**：BFCL、API-Bank、ToolBench、AgentBench。用于**隔离模型能力 vs Harness 机制贡献**——若模型在函数榜高分却在 TraceTrial 失败，可归因到 Harness；但这类榜本身不是 Harness 评测，不应纳入主评测集。

**结论**：TraceTrial 保持主轴；WebArena / AppWorld / WorkArena 作为「环境载体」候选纳入（AppWorld 对 CLI 组接入路径最成熟）；能力榜仅作基线参考。

---

## 七、unknown 与修正清单（诚实标注）

### 7.1 本轮已修正（相比上一版草稿）
| 项 | 上一版 | 本轮核查结果 | 来源 |
|---|---|---|---|
| AgentBench 许可证 | unknown | **Apache 2.0** | [S2] LICENSE 原文 |
| AppWorld 官方 GitHub | unknown（404） | **github.com/StonyBrookNLP/appworld** | [S18] README + 引用块 |
| AppWorld 许可证 | unknown | **Apache 2.0（公开部分）/ Apache 2.0 + 加密再分发要求（保护部分）** | [S18] License 段 |
| AppWorld 任务数 | 750（未给一手引用） | **750 tasks**（论文摘要确认） | [S19] 摘要 |
| BrowseComp / simple-evals 许可证 | unknown | **MIT** | [S24] Legal Stuff |
| GAIA 提交日期 | 2023-11-22 | **2023-11-21**（v1） | [S4] arXiv 提交历史 |
| BFCL arXiv 2406.12057 猜测 | 曾试探 | **证伪**：该号为天体物理论文；BFCL 官方无 arXiv 号 | [S12][S13] + arXiv 原页核查 |
| AppWorld CLI 适配难度 | 高 | **低（Codex 有官方 MCP 指南）** | [S18] Guides |

### 7.2 仍为 unknown（未从官方一手来源核实，非否定其存在）
| 项 | 状态 | 原因 |
|---|---|---|
| AgentBench 任务总数 | unknown | README 以 `statistics.png` 图片呈现，正文无文本数字 [S1] |
| WebArena 代码/数据许可证 | unknown | README 正文未明示，需查仓库 LICENSE 文件 |
| WorkArena 代码/数据许可证 | unknown | README 正文未明示（实例为 gated）[S20] |
| GAIA / AssistantBench 数据集具体许可证与 gated 条款 | unknown | HF 数据集页需登录批准或抓取失败，具体许可未在可读官方页确认 |
| BFCL arXiv 号 | unknown | 论文确认 ICML 2025（PMLR v267 / OpenReview 2GmDdhBdDk），但官方一手页未给 arXiv 号 [S12][S13] |
| BFCL 精确题目总数 | partial | 论文载 5551，不同二手来源口径不一（2k+ / 4251 / 5551），官方 README 未列总数，需以论文 PDF 二次核对 |
| API-Bank 具体评分指标 | partial unknown | README 只给出 evaluator 脚本名，指标细节需读源码/论文 [S8] |

> 建议由后续子代理按仓库 LICENSE 文件与 gated 数据集卡逐一补核上述项。

---

## 八、最重要的 3 个发现

1. **绝大多数「tool-use benchmark」其实是模型能力榜，不是 Harness 评测。** BFCL（纯函数调用榜）、API-Bank（314 对话/753 调用）、ToolBench（模型工具调用/规划）评的是「模型输出的函数/API 调用是否正确」；GAIA、AssistantBench、BrowseComp 只评最终答案（BrowseComp 还靠 LLM 裁判），GAIA 论文更明确「不评判推理过程」。这些对 Harness 机制研究增量有限，**不应误纳入主评测集**，最多作「隔离模型贡献 vs Harness 贡献」的基线。

2. **真正适配 Harness 研究的是「可复现环境 + 终态/状态验证 + 轨迹」三件套。** WebArena（812 题、Docker 自托管 6 站点、终态 evaluator、轨迹存 HTML）、AppWorld（750 题、state-based 单测 + collateral damage 检测）、WorkArena/++（19912/682 题、`validate()` 终态、企业组合工作流）满足三点，Harness 价值评为「高」；其中 WorkArena 与项目已有 ServiceNow/TheAgentCompany 方向最契合，应优先争取实例许可。

3. **AppWorld 的 MCP 一等支持显著降低 CLI 产品接入门槛，是本轮最有价值的适配发现。** 官方 README 明确「AppWorld has first-class support for MCP」，提供 HTTP/STDIO 两种 transport，并列出指南《Evaluating Terminal Agents (Codex, Gemini, etc) via AppWorld MCP》[S18]；实测路径是「CLI agent → MCP → 457 app APIs → state-based 单测」，直接覆盖 Harness 的工具调用、状态、验证终止与副作用控制。相比之下，WebArena/WorkArena 需自建环境并解决跨机网络/cookies/实例复位，五产品等价性成本更高。**建议把 AppWorld（CLI 组）与 WorkArena/++（GUI 组）作为双主线候选**。

---

## 九、来源索引（全部于 2026-12-15 访问核查）

| 编号 | 来源 | URL |
|---|---|---|
| S1 | AgentBench 官方 README | https://github.com/THUDM/AgentBench |
| S2 | AgentBench LICENSE | https://raw.githubusercontent.com/THUDM/AgentBench/main/LICENSE |
| S3 | AgentBench 论文 | https://arxiv.org/abs/2308.03688 |
| S4 | GAIA 论文 | https://arxiv.org/abs/2311.12983 |
| S5 | GAIA 数据集/榜单 | https://huggingface.co/datasets/gaia-benchmark/GAIA |
| S6 | ToolBench 官方 README | https://github.com/OpenBMB/ToolBench |
| S7 | ToolLLM 论文 | https://arxiv.org/abs/2307.16789 |
| S8 | API-Bank 官方 README | https://github.com/AlibabaResearch/DAMO-ConvAI/tree/main/api-bank |
| S9 | API-Bank LICENSE | https://raw.githubusercontent.com/AlibabaResearch/DAMO-ConvAI/main/api-bank/LICENSE |
| S10 | API-Bank 论文 | https://arxiv.org/abs/2304.08244 |
| S11 | BFCL 官方 README | https://github.com/ShishirPatil/gorilla/tree/main/berkeley-function-call-leaderboard |
| S12 | BFCL OpenReview | https://openreview.net/forum?id=2GmDdhBdDk |
| S13 | BFCL 论文 PDF（PMLR v267, patil25a） | https://raw.githubusercontent.com/mlresearch/v267/main/assets/patil25a/patil25a.pdf |
| S14 | WebArena 官方 README | https://github.com/web-arena-x/webarena |
| S15 | WebArena 论文 | https://arxiv.org/abs/2307.13854 |
| S16 | AssistantBench 论文 | https://arxiv.org/abs/2407.15711 |
| S17 | AssistantBench 项目主页 | https://assistantbench.github.io/ |
| S18 | AppWorld 官方 GitHub README（含 MCP、Codex 指南、License） | https://github.com/StonyBrookNLP/appworld |
| S19 | AppWorld 论文 | https://arxiv.org/abs/2407.18901 |
| S20 | WorkArena 官方 README | https://github.com/ServiceNow/WorkArena |
| S21 | WorkArena 论文 | https://arxiv.org/abs/2403.07718 |
| S22 | WorkArena++ 论文 | https://arxiv.org/abs/2407.05291 |
| S23 | BrowseComp 论文 | https://arxiv.org/abs/2504.12516 |
| S24 | simple-evals 官方 README（License / 弃用公告） | https://github.com/openai/simple-evals |
| S25 | BrowseComp 评测脚本 | https://github.com/openai/simple-evals/blob/main/browsecomp_eval.py |

> 说明：本文仅为联网调研笔记，未启动任何产品、未修改其他文件、未提交 Git。执行成本为基于环境/调用结构的**估算**，非官方公布数字，已显式标注。
