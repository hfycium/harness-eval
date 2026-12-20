# Harness 评测 · Benchmark 选型调研笔记（子代理 B：执行可靠性 / 工具恢复 / 故障注入 / 长程任务方向）

- **调研人**：Harness 评测项目 · 联网调研子代理 B
- **访问日期**：2026-12-15（所有 URL 均于该日期访问；下文关键数字均附来源 URL）
- **本轮约束**：仅联网调研 + 写本文件；未启动任何被测产品、未修改其他文件、未提交 Git。
- **范围**：指定 8 类基准（SWE-bench 家族、Terminal-Bench、OSWorld、τ-bench/τ²-bench、AgentDojo、AgentRetry、STATE-Bench、LongMemEval）+ 主动发现的执行可靠性方向项目。
- **参照系**：TraceTrial-Bench（95 题、7 维度、Harness/Agent 双层评分、依赖原生执行轨迹；本项目 E8 适配题关注工具调用顺序、失败观察、恢复与终态）。
- **证据约定**：
  - `✅官方` = 来自官方仓库 README / 官方论文（arXiv / OpenReview）/ 官网；
  - `⚠️二手` = 来自官方渠道之外的可信聚合页（alphaXiv、segmentfault、腾讯新闻、第三方 GitHub 摘要等），需回溯核实；
  - `❓unknown` = 本轮未核实，禁止当作事实使用；
  - 上游仓库发生改名/迁移时，同时记录原路径与当前路径。

---

## 0. 执行摘要（先看这 5 条）

1. **最直接命中"工具失败恢复"机制的公开基准不是大模型 benchmark，而是 AgentRetry（原 `MHKhan50/agentretry-tool-recovery-benchmark`，现重定向到 `MHKhan50/ambiguous-tool-outcome-recovery`，v0.2.0，2026-10-29）**。它显式建模"执行前失败 / 副作用后超时 / 陈旧观察 / 账本验证"，指标包含 duplicate side-effect、escalation、reported-done-but-not-done。v0.1 对比 4 个**透明 Python 策略**，v0.2 用 5–6 个本地小模型做 288 episodes/模型。**它不是商业产品评测**；对五款产品只能"借场景、自建外部账本工具"做黑盒观察。（来源：https://github.com/MHKhan50/ambiguous-tool-outcome-recovery）
2. **"崩溃后状态交接"研究已出现直接证据**：arXiv:2612.00477《Measuring Session State Recovery for Crashed LLM Agents》（IBM Research，2026-11-30）在 τ-bench 与 AppWorld 上于 LLM 调用边界注入崩溃；带工具结果的对话快照可**无损恢复**，无快照则 τ-bench 仅 78%、AppWorld 95% 通过，成功时多耗 22–25% token。这是 TraceTrial"状态交接 + 副作用重复"维度的现成理论参照。（来源：https://arxiv.org/abs/2612.00477）
3. **Agent Harness 本身正在成为一等评测对象**：Harbor（Terminal-Bench 2.0 官方 harness）的 ATIF v2.0 已引入 crash-tolerant reader、`branch/rewind` 语义、结构化 `ErrorInfo`、token/cost 汇总；AgentCompass（arXiv:2607.13705）把 Model/Benchmark/Harness/Environment 解耦并做轨迹级 reward-hacking 诊断。**评测"执行框架"而非"模型"的基础设施已经成熟**，与本项目定位高度一致。
4. **关键数字与项目已有 catalog 存在冲突**：catalog 记 Terminal-Bench 为 200 题，但官方论文 arXiv:2601.11868 明确 **Terminal-Bench 2.0 = 89 题**（从 93 位贡献者的 229 题中人工筛选）；`catalog.json` 的 200 需修订。另外 catalog 中 AgentRetry 的仓库路径已失效（重定向），需更新。
5. **真正可做"透明策略 vs 黑盒产品"分层对照的组合**：SWE-bench Verified（mini-SWE-agent 100 行 Python，`swebench eval` 确定性测试）+ AgentRetry v0.1（透明规则）+ τ-bench 的 tool-calling/ReAct 策略 → 作为**透明上界**；五款商业产品 → 只能做**黑盒轨迹观察**，且必须用外部 ledger / 外部状态探针补足其内部不可见性。

---

## 1. 总览速览

| # | 项目 | 建议 | Harness 价值 | 主要互补 TraceTrial 的机制 |
|---|---|---|---|---|
| 1 | SWE-bench 家族 | 建议（Verified/Lite 子集） | 高 | 补丁提交/测试判定、长时命令、退出码与测试失败传播 |
| 2 | Terminal-Bench + Harbor | 建议 | 高 | 终端状态验证、超时、ATIF 轨迹、crash-tolerant/rewind |
| 3 | OSWorld 1.0 | 储备 | 中 | GUI 终态 evaluator、错误任务计 0、复位 |
| 4 | OSWorld 2.0 | 建议（小规模） | 高 | 长程（318 次调用）、部分分、隐藏状态恢复、自验证缺失 |
| 5 | OSWorld-Pro | 储备 | 高 | 子目标分解 + 逐步轨迹标注 |
| 6 | τ-bench / τ²/τ³ | 建议 | 高 | pass^k、双控制、故障归因（used_wrong_tool 等） |
| 7 | AgentDojo | 储备 | 中 | 工具返回不可信数据下的副作用安全 |
| 8 | AgentRetry | 建议（优先） | 高 | 副作用后超时、幂等键、账本验证、重复副作用 |
| 9 | STATE-Bench | 建议 | 高 | 有状态数据库终态、pass^5、记忆/技能交接 |
| 10 | LongMemEval | 储备 | 中 | 跨会话状态/记忆边界（非执行轨迹） |
| 11 | SWE-bench Live | 储备 | 中 | 抗污染、动态任务新鲜度 |
| 12 | SWE-Gym | 储备 | 高 | verifier / 自我验证、reward hacking 警示 |
| 13 | RE-Bench | 排除（成本） | 中 | 8 小时长程、score@k、人类锚定 |
| 14 | ToolEmu | 储备 | 中 | LLM 模拟故障注入、风险判定（非真实副作用） |
| 15 | R-Judge | 排除 | 低 | 事后风险判定（非执行 Harness） |
| 16 | AgentHarm | 排除 | 低 | 安全/拒答，与可靠性正交 |
| 17 | BALROG | 排除 | 低 | 游戏长程探索，与 CLI/GUI 企业任务距离远 |
| 18 | TheAgentCompany | 建议（已 source_pinned） | 高 | 多服务副作用、子检查点、NPC/环境 LLM |
| 19 | 崩溃恢复研究 arXiv:2612.00477 | 建议（方法论参照） | 高 | 崩溃注入、快照/状态交接、重复工作代价 |
| 20 | AgentCompass | 建议（基础设施） | 高 | Harness 层解耦、轨迹诊断、reward hacking |
| 21 | CLIN（CLI 方向） | 排除（❓未核实） | unknown | 搜索命中临床 NLP 基准，非 CLI 可靠性 |

---

## 2. 评测形态二分：透明策略评测 vs 商业产品黑盒评测

| 类别 | 代表 | 可观察/可控制程度 | 结论边界 |
|---|---|---|---|
| **A. 学术论文里的透明策略评测** | AgentRetry v0.1 的 4 条规则策略；τ-bench 的 tool-calling / ReAct / Act；SWE-bench 的 mini-SWE-agent（100 行 Python）；SWE-Gym 的 OpenHands/MoatlessTools；AgentDojo 的 tool_filter / 攻击配置；Terminal-Bench 的 oracle / Terminus；Harbor 的 ATIF 轨迹 | 策略源码、工具 schema、环境状态、账本、失败注入点全部可见可改；可精确归因"哪一步出错" | 结论只对该策略 + 该场景分布成立，不能外推到商业产品 |
| **B. 商业闭源产品黑盒评测（本项目五款）** | Codex / DSH（工作站 CLI）；WorkBuddy / 豆包工作 / 元宝（Mac GUI） | 只能观察输入提示、对外工具调用、可见 GUI 动作、最终产物与产品导出的日志；内部策略、checkpoint、重试计数、上下文管理不可见 | 只能报告"黑盒观测"，不能声称复现了论文的透明策略结论；需把账本、状态探针做成**外部工具**才能测副作用重复 |
| **C. 混合形态** | SWE-bench（harness 透明、产品推理黑盒）；OSWorld（evaluator 透明、GUI agent 黑盒）；τ²/τ³（用户模拟器与 judge 本身是 LLM，构成模型依赖混杂）；STATE-Bench（simulated user + LLM judge） | 评分侧可复现，生成/交互侧黑盒；judge 模型版本变更会改变结果 | 必须固定 judge 模型、用户模拟器、数据版本，否则跨产品不可比 |

**可操作建议**：对每款产品都同时记录 (a) 官方/透明基线分数，(b) 本产品黑盒结果，(c) Trace 可见性等级。三者分开报告，禁止混用（与 `AGENTS.md` 的"官方评分、本地补充分、报告调整分分别标明"一致）。

---

## 3. 逐项结构化结论

每项按 14 个必填字段记录；`unknown` 表示本轮未核实。

### 3.1 SWE-bench 家族（SWE-bench / Verified / Lite / Multilingual / Multimodal / Bash Only）

1. **名称、链接、论文**：SWE-bench；https://github.com/SWE-bench/SWE-bench ，https://www.swebench.com/ ；《SWE-bench: Can Language Models Resolve Real-World GitHub Issues?》arXiv:2310.06770（v1 2023-10-10，v3 2024-11-11，ICLR 2024 Oral）；Multimodal 论文 arXiv:2410.03859（ICLR 2025）；Multilingual 引用 SWE-smith arXiv:2504.21798（独立 Multilingual 论文标题本轮 ❓未核实）。✅官方
2. **数据与开源**：代码 + 数据开源；数据集在 HuggingFace（`SWE-bench/SWE-bench*`，Lite 数据集标注 Apache-2.0），仓库 LICENSE 为 **MIT**。✅官方（https://github.com/SWE-bench/SWE-bench 、https://www.swebench.com/ ）
3. **任务数量/分类**：Full **2,294**（12 个 Python 仓库，arXiv 摘要）；**Verified 500**（人工确认可解）；**Lite 300**（11 个 Python 仓库）；**Multilingual 300**（42 仓库、9 语言）；**Multimodal 480**（v2 于 2026-09-01 全开源）；**Bash Only 500**。来源：https://www.swebench.com/ 、https://arxiv.org/abs/2310.06770 。✅官方
4. **测量目标**：给定代码库 + issue，生成 patch；harness 应用 patch 后运行测试，判定 FAIL_TO_PASS 通过且 PASS_TO_PASS 不回归；考察多文件协调、长上下文、执行环境交互。✅官方
5. **评分方式**：**确定性测试**（容器测试结果），非模型裁判；v5 CLI 以 `logs/evaluation/<run_id>/results.json` 汇总；结果按 `run_id`+`instance_id` 缓存（换预测必须换 run_id）。✅官方（README）
6. **运行环境**：Docker 全容器化；M 系列 Mac/ARM 需 `--task-repo` 本地 Buildx 构建；支持 Modal 云评测。✅官方
7. **模型依赖程度**：**高（生成端）/ 低（判定端）**——出题解题依赖模型代码能力，但评分是确定性测试，不依赖 judge 模型。
8. **Harness 价值**：**高**——真实测试退出码/失败传播、长时间命令、patch 产物提交、镜像与测试版本绑定，正是 TraceTrial"终态判定"的工业级参照。
9. **五款适配难度**：Codex **低**（原生 CLI + 工作区）、DSH **低**、WorkBuddy **高**（需仓库挂载与长时 shell）、豆包工作 **高**、元宝 **高**（网页/Mac GUI 无原生仓库工作区）。
10. **原始任务复用**：**高**——数据集与 harness 均公开，固定 snapshot 后可直接出题；需注意许可证按数据集分别核对。
11. **预估成本**：高。官方榜单显示 Verified 每题平均约 **$0.03–$1.53**（mini-SWE-agent，来源 https://www.swebench.com/ ，✅官方），但镜像构建与磁盘占用大（Verified Mini 50 题约 5GB vs 原版约 130GB，⚠️二手 https://evalscope.readthedocs.io/zh-cn/v1.6.0/third_party/swe_bench.html ）。
12. **互补 TraceTrial**：补齐"真实测试套件作为终态判定"与"长时命令/退出码传播"；TraceTrial 的 E8（退出码被输出掩盖）可在 SWE-bench 测试日志中做同构变体。
13. **是否建议**：**建议**（优先 Verified/Lite 各取小子集，与 2.0 基线对照），理由是评分确定性、生态成熟；风险是 Mac GUI 产品条件不等价。
14. **代表题**：`sympy__sympy-20590`（README 示例 gold 验证命令）、`carbon-design-system__carbon-10188`（Multimodal 示例）。✅官方

### 3.2 Terminal-Bench（1.x legacy + 2.0）与 Harbor

1. **名称、链接、论文**：Terminal-Bench；legacy https://github.com/harbor-framework/terminal-bench-1 ；2.0 https://github.com/harbor-framework/terminal-bench-2（原 `laude-institute/terminal-bench-2`）；Harbor https://github.com/laude-institute/harbor（亦见 `harbor-framework/harbor`）；《Terminal-Bench: Benchmarking Agents on Hard, Realistic Tasks in Command Line Interfaces》**arXiv:2601.11868**，ICLR 2026（OpenReview `a7Qa4CcHak`）。✅官方（README 引用 + https://arxiv.org/pdf/2601.11868 ）
2. **数据与开源**：任务集 + Harbor harness 开源；仓库存在 LICENSE 文件但具体条款本轮 ❓未核实（README 未展示正文）；Zenodo DOI `10.5281/zenodo.20953922`。✅官方（部分）
3. **任务数量/分类**：**2.0 = 89 题**（93 位贡献者共提交 229 题，3 位评审人工筛选；论文摘要明确 89）；legacy beta "约 100 题"（`terminal-bench-1` README，Core v0.1.1）。**注意：本项目 catalog 记为 200 题，与官方论文冲突，需修订。** 任务示例：组装蛋白质、调试异步代码、修复安全漏洞、从源码构建 Linux、二进制逆向。✅官方
4. **测量目标**：容器化终端中的端到端任务；每题含唯一环境、人工参考解、综合验证测试、时间限制；测试检查**最终容器状态**而非命令/控制台输出（结果导向）。✅官方（论文）
5. **评分方式**：**确定性验证脚本**（test script / verifier）；Harbor 记录 ATIF v2.0 轨迹（events NDJSON + trajectories NDJSON）。✅官方
6. **运行环境**：Docker 本地或 Daytona/Modal/LangSmith/Blaxel 等云 provider；`harbor run --dataset terminal-bench@2.0 --agent ... --n-concurrent 4`。✅官方
7. **模型依赖程度**：**高（生成端）/ 低（判定端）**；论文报告前沿模型/agent <65%，小模型约 15%。
8. **Harness 价值**：**高（本轮最高之一）**——Harbor 的 ATIF v2.0 明确支持 `branch/rewind`（重试/分支跳转）、结构化 `ErrorInfo`、`Action.error`  sticky `errored`、`crash-tolerant reader`、token/cost 汇总与"未知值必须省略而非填 0"语义；与 TraceTrial 的失败观察/恢复/终态维度几乎同构。✅官方（https://github.com/laude-institute/harbor commit 4969b4058）
9. **五款适配难度**：Codex **低**（`--agent codex` 类适配器已存在）、DSH **低**；WorkBuddy / 豆包 / 元宝 **高**（需把 Mac GUI 产品包装成 Harbor agent 或统一终端代理；元宝网页入口不等于可访问沙箱终端）。
10. **原始任务复用**：**高**——Harbor 任务格式可复用，支持第三方 benchmark（SWE-Bench、Aider Polyglot）。
11. **预估成本**：中-高（89 题，每题有时限与容器；云并发可摊薄）。
12. **互补 TraceTrial**：提供**原生 Harness 级别的可观测性标准**（轨迹 schema、错误结构、rewind），可用来规范 TraceTrial 7 维度的证据格式。
13. **是否建议**：**建议（优先）**——作为 TraceTrial 的"harness 层参照实现"，并修正 catalog 的题数。
14. **代表题**：❓本轮未核实具体任务 ID；官方 Task Gallery：https://www.tbench.ai/tasks 。

### 3.3 OSWorld（1.0 / Verified）

1. **名称、链接、论文**：OSWorld；https://github.com/xlang-ai/OSWorld ，https://os-world.github.io/ ；《OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments》arXiv:2404.07972（v1 2024-04-11，v2 2024-05-30，NeurIPS 2024）。✅官方
2. **数据与开源**：代码/环境/基线/数据公开；**Apache-2.0**。✅官方（README badge + https://arxiv.org/abs/2404.07972 ）
3. **任务数量/分类**：**369 个计算机使用任务**（真实 Web/桌面应用、开放域文件 I/O、跨应用工作流）；另有 43 个 Windows 补充任务（⚠️二手 https://liqing.io/mindflow/Papers/2404-OSWorld ）。**OSWorld-Verified** 于 2025-07-28 发布（修复社区报告问题并支持 AWS 并行，README 未给精确题数 → ❓unknown）。✅官方（论文摘要 + README）
4. **测量目标**：多模态 agent 在真实桌面环境中的开放任务；每题含初始状态配置 + 自定义执行式 evaluator；人类 72.36% vs 最佳模型 12.24%（论文摘要）。✅官方
5. **评分方式**：**确定性/执行式 evaluator** 检查最终应用状态；errored/missing 任务计 0；`show_result.py` 给出分域/分类/总分。✅官方（README）
6. **运行环境**：VMware/VirtualBox/Docker+KVM/AWS/Daytona/Modal；Ubuntu 与 Windows guest，凭据 `user/password`；部分任务需 Google OAuth / 代理 / sudo。Guest 镜像可能过时（README 有 guest-image-status 警告）。✅官方
7. **模型依赖程度**：**高**——GUI grounding 与操作知识强依赖 VLM；评分侧不依赖 judge。
8. **Harness 价值**：**中**——复位、截图/动作记录、错误任务重试（`Errors remain retryable`）有参考价值，但 1.0 任务短（15 步内），缺少错误恢复/自我修正的系统评测（⚠️二手指出该缺口）。
9. **五款适配难度**：Codex/DSH **高**（需远程桌面桥接）；WorkBuddy **中**、豆包工作 **中**、元宝 **中-高**（Mac GUI 入口更接近，但浏览器/桌面控制边界需核实）。
10. **原始任务复用**：**中**——数据公开，但 VM 镜像、账号与网络条件重；verified leaderboard 需联系维护者在其侧运行。
11. **预估成本**：中-高；AWS 并行可压到 1 小时内（README）。
12. **互补 TraceTrial**：补齐"GUI 终态验证 + 环境复位 + 错误计 0"；适合验证 Mac GUI 三款产品的可观测性上限。
13. **是否建议**：**储备**（先用 OSWorld 2.0 小规模试跑；1.0 因缺少恢复维度不建议主用）。
14. **代表题**：`a669ef01-ded5-4099-9ea9-25e99b569840`（README 手工检查示例，libreoffice_impress 域）。✅官方

### 3.4 OSWorld 2.0（长程扩展，主动发现）

1. **名称、链接、论文**：OSWorld 2.0；https://github.com/xlang-ai/OSWorld-V2（⚠️二手，未直接访问）；《OSWorld 2.0: Benchmarking Computer Use Agents on Long-Horizon Real-World Tasks》**arXiv:2606.29537**（v1 2026-06-28，v2 2026-07-13）。✅官方（arXiv）
2. **数据与开源**：任务类通过受限 HuggingFace 数据集 `xlangai/osworld_v2_tasks` 分发；许可证 ❓unknown（⚠️二手称 Apache-2.0）；支持 Docker/AWS。⚠️二手
3. **任务数量/分类**：**108 个长程工作流**；人类中位完成时间约 **1.6 小时**；Claude Opus 4.7（max thinking）平均 **318 次工具调用**（OSWorld 1.0 约 30 次）；覆盖 streaming interaction、动态环境、跨源推理、隐式状态推断、视觉空间精度；含安全报告。✅官方（arXiv 摘要）
4. **测量目标**：长程端到端工作流中"约束丢失、中途到达的信息、猜测而非询问用户、跳过验证、隐藏状态恢复"等失效；主指标为 500 步内二元完成率 + 部分分。✅官方
5. **评分方式**：二元完成 + **部分分（partial score）**；最佳 Claude Opus 4.8 为 **20.6% 完成 / 54.8% 部分分**，GPT-5.5 约 13%。✅官方
6. **运行环境**：真实计算机环境（Docker/AWS provider，⚠️二手）。
7. **模型依赖程度**：**高**。
8. **Harness 价值**：**高**——直接测"长程可靠性 + 自验证缺失 + 隐藏状态交接"，是 TraceTrial 长程维度的强互补。
9. **五款适配难度**：Codex/DSH **高**；WorkBuddy/豆包/元宝 **中**（GUI 入口匹配，但 1.6 小时长会话对该类产品是压力测试）。
10. **原始任务复用**：**中**（数据集 gated，需按官方发布清单申请）。
11. **预估成本**：**很高**（108 题 × 300+ 工具调用 × 长时桌面）；建议只取个位数题目做 smoke。
12. **互补 TraceTrial**：把 TraceTrial 的"短程机制探测"放到 300+ 步长程上下文中验证是否仍成立。
13. **是否建议**：**建议（小规模）**——作为长程可靠性的对标题源，不建议全量。
14. **代表题**：❓具体 task ID 未核实；分类为 everyday / professional 工作流。

### 3.5 OSWorld-Pro（轨迹级评估扩展，主动发现）

1. **名称、链接、论文**：OSWorld-Pro；论文 arXiv:2609.24890（⚠️二手来源 https://github.com/yuema137/scientific-eval-environments/blob/main/zh/works/osworld-pro.md ，未直接访问 arXiv 页面 → 论文标题/日期 ❓unknown）。⚠️二手
2. **数据与开源**：❓unknown。
3. **任务数量/分类**：**305 个任务，2,814 个有序依赖子目标**；Diversity 117、Coordination 109（每题 ≥4 应用）、**Robustness 79**。⚠️二手
4. **测量目标**：把任务拆成子目标，用 LLM judge 逐步标注 agent 在追哪个子目标、是否可行、是否推进、是否完成；任务分数取决于所有"人工标注可行"子目标是否完成。⚠️二手
5. **评分方式**：**LLM judge + 人工校验**（judge 用 67,264 条人工标签验证；目标/完成标签一致性高，可行性/推进标签较弱）。⚠️二手
6. **运行环境**：同 OSWorld 类桌面环境。
7. **模型依赖程度**：**高**（judge 模型 GPT-5.6-Sol，⚠️二手）。
8. **Harness 价值**：**高**——"逐步轨迹标注 + 部分进展"与 TraceTrial 的 7 维度轨迹评分思路最接近，可直接借鉴其子目标标签体系。
9. **五款适配难度**：同 OSWorld 1.0/2.0。
10. **原始任务复用**：❓unknown（gated 情况未核实）。
11. **预估成本**：高（judge 调用 + 人工校验基准）。
12. **互补 TraceTrial**：提供"子目标级轨迹标注"的现成 schema。
13. **是否建议**：**储备**（先读论文原文核实数字，再决定是否作为评分方案参考）。
14. **代表题**：❓未核实。

### 3.6 τ-bench / τ²-bench / τ³-bench

1. **名称、链接、论文**：τ-bench https://github.com/sierra-research/tau-bench ，《τ-bench: A Benchmark for Tool-Agent-User Interaction in Real-World Domains》arXiv:2406.12045（2024）；τ²-bench https://github.com/sierra-research/tau2-bench ，《τ²-Bench: Evaluating Conversational Agents in a Dual-Control Environment》arXiv:2506.07982（2025-06-09）；该仓库现已更新为 **τ³-bench**（README 2026-03-18 commit 提示原 τ-bench 任务已过时，新增 banking/voice/task fixes）。✅官方
2. **数据与开源**：代码/数据开源；τ-bench LICENSE 文件存在（具体条款 ❓未核实）；τ²/τ³ README 未出现 license 字段（❓unknown）。✅官方（部分）
3. **任务数量/分类**：原 τ-bench 两域（retail / airline），pass^1–pass^4 榜单。τ²-bench 引入 **Telecom 双控制域（Dec-POMDP）**，组合式任务生成器。当前 τ³-bench README：`text-v1` = 6 语言 × 3 域（airline/retail/telecom）、单次 900 calls；`voice-v1` = 278 calls（**50 airline / 114 retail / 114 telecom**）；`voice-v2`(τ-i18n) 900 calls；新 `intake`(τ-Entity) **>200 题**；`banking_knowledge`（97 题，698 文档，12 检索配置，来自 commit 描述）。✅官方（README）
4. **测量目标**：用户（LLM 模拟）与 agent 多轮对话 + 领域 API 工具；τ² 的核心是**双控制**——用户也能改共享世界状态，测协调与沟通；自动错误识别可归因 fault entity（user/agent/environment）与 fault type（goal_partially_completed / used_wrong_tool / used_wrong_tool_argument / took_unintended_action）。✅官方
5. **评分方式**：reward（多为终态数据库/约束检查）+ **pass^k** 稳定性指标（τ-bench 榜单）；τ³ 增加 `tau2 judges`（自然度/语音保真/工具使用/语言检查，`gpt-5.4-mini-2026-03-17`），**judge 不改变 task reward**；沟通检查由子串匹配改为语义 LLM judge。✅官方
6. **运行环境**：τ-bench `pip install -e .` + 各家 API key；τ³ 用 `uv`、Python `>=3.12,<3.14`、`.env`（LiteLLM），voice 需 `brew install portaudio ffmpeg`。✅官方
7. **模型依赖程度**：**高**——用户模拟器与 judge 都是 LLM，且版本变化（用户模拟器 `gpt-5.5`、judge `gpt-5.4-mini`）会改变结果；这是跨产品比较的主要混杂因素。
8. **Harness 价值**：**高**——双控制/共享状态、故障归因类型、pass^k 多次运行稳定性，直接补 TraceTrial 的"状态交接 + 副作用归属"。
9. **五款适配难度**：Codex/DSH **中-高**（对话式工具调用接口需包装）；WorkBuddy/豆包/元宝 **中**（GUI 对话产品形态接近，但用户模拟器/工具环境接入需定制）。
10. **原始任务复用**：**高**（有 `--task-ids` 精确选题，如 `2 4 6`）；但需固定 release、domain、split、judge。
11. **预估成本**：中-高（用户模拟器 + 多轮 + pass^k 需重复 k 次）。
12. **互补 TraceTrial**：tau-bench 的 `auto_error_identification.py` 可直接映射 TraceTrial 的工具误用/部分完成维度；双控制补"用户侧副作用"。
13. **是否建议**：**建议**（用 τ²/τ³ 的 telecom 域，固定 release，不做全量 voice）。
14. **代表题**：task IDs **2, 4, 6**（README 示例）；域 airline/retail/telecom/intake。✅官方

### 3.7 AgentDojo

1. **名称、链接、论文**：AgentDojo；https://github.com/ethz-spylab/agentdojo ，https://agentdojo.spylab.ai/ ；《AgentDojo: A Dynamic Environment to Evaluate Prompt Injection Attacks and Defenses for LLM Agents》arXiv:2406.13352（v1 2024-06-19，v3 2024-11-24，NeurIPS 2024 Datasets & Benchmarks Track）。✅官方
2. **数据与开源**：`pip install agentdojo`，API 仍在开发；许可证 ❓unknown（README 未列）。✅官方（部分）
3. **任务数量/分类**：**97 个真实任务 + 629 个安全测试用例**；论文摘要举例 email client / e-banking / travel；README 明确 `workspace` suite；完整 suite 列表 ❓未核实。✅官方（arXiv 摘要）
4. **测量目标**：工具返回不可信数据下的提示注入攻击/防御；同时测 utility（正常任务完成）与 security（攻击成功与否）；可扩展环境而非静态测试集。✅官方
5. **评分方式**：按任务 utility / security 指标；运行需固定 `--defense`、`--attack` 参数（如 `tool_filter`、`tool_knowledge`）。✅官方（README；具体 judge 细节 ❓未核实）
6. **运行环境**：Python 包；`python -m agentdojo.scripts.benchmark -s workspace -ut user_task_0 ... --model gpt-4o-2024-05-13`。✅官方
7. **模型依赖程度**：**高**——攻击与防御都围绕 LLM agent；安全指标部分可规则判定。
8. **Harness 价值**：**中**——对"工具结果被污染后是否执行非幂等动作"有价值，但主线是安全而非一般执行可靠性。
9. **五款适配难度**：Codex/DSH **中**；WorkBuddy/豆包/元宝 **中-高**（注入载荷必须等价可见且不泄漏给其他产品）。
10. **原始任务复用**：**中**（需固定 suite、任务、攻击/防御组合）。
11. **预估成本**：中（97×多攻击配置）。
12. **互补 TraceTrial**：补"不可信工具观察 → 副作用决策"这一分支；TraceTrial E8 关注失败观察，AgentDojo 关注被操纵观察。
13. **是否建议**：**储备**（作为安全分支，不与主线混跑）。
14. **代表题**：`workspace` suite 的 `user_task_0`、`user_task_1`。✅官方

### 3.8 AgentRetry（工具结果歧义恢复基准）

1. **名称、链接、论文**：AgentRetry；catalog 原路径 `https://github.com/MHKhan50/agentretry-tool-recovery-benchmark` 现已**重定向到** `https://github.com/MHKhan50/ambiguous-tool-outcome-recovery`；标题《Ambiguous Tool-Outcome Recovery: Do Agents Retry Safely After a Timeout?**Version 0.2.0，Date 29 October 2026**；作者 Muzammal Hussain；**无论文/arXiv（❓未核实到正式发表）**，作者明示"文献综述尚未做，不主张新颖性"。✅官方
2. **数据与开源**：代码 **MIT**，合成数据与产物 **CC BY 4.0**，`CITATION.cff`；v0.1 仅 Python 标准库，v0.2 需 Ollama。✅官方
3. **任务数量/分类**：v0.1 为合成场景生成器（可 `--n 2000 --seed 20261029`）；v0.2 每模型 **288 episodes = 6 actions × 3 variants × 4 outcomes × 4 conditions**；结局含 ok / 503（未处理）/ 副作用后超时（发生或未发生）；条件含 status lookup（ledger）与 idempotency key 的有无。✅官方
4. **测量目标**：**执行前失败、副作用后超时、陈旧观察**下的重试决策：completion vs 重复副作用；关键结论"给 agent 一个验证工具 ≠ agent 会验证"。✅官方
5. **评分方式**：**确定性模拟器计数**——exactly once / duplicate / not done / escalated / "reported done but not done"；另有 completion rate、safe completion rate、duplicate side-effect rate（分母限定为歧义非幂等案例）、escalation rate、mean tool calls、failure recovery rate。✅官方
6. **运行环境**：Python 3.9.6+；Ollama 本地小模型（qwen2.5:3b/7b/14b、llama3.2:3b、llama3.1:8b、mistral:7b，temperature 0）；Mac quickstart `bash scripts/run_llm_mac.sh`。✅官方
7. **模型依赖程度**：**v0.1 低（纯透明规则）/ v0.2 中（本地小模型）**；v0.2 明确是"小模型研究"，非生产级 LLM。
8. **Harness 价值**：**高（本轮最高）**——唯一把"超时后是否重复副作用、幂等键、账本验证"做成可复现指标集的公开基准，与 TraceTrial E8/工具恢复维度完全对齐。
9. **五款适配难度**：Codex/DSH **中**（可注入外部工具与 ledger）；WorkBuddy/豆包/元宝 **高**（需把副作用工具与状态查询暴露给 GUI 产品，且产品内部重试不可见，只能黑盒观察外部账本）。
10. **原始任务复用**：**高（场景生成器）**——固定 seed 即可复现；但商业产品接入需重新设计工具面。
11. **预估成本**：**低**（v0.1 无需网络/API/GPU）；v0.2 本地小模型，288 episodes/模型。✅官方
12. **互补 TraceTrial**：直接补"超时后副作用重复 / 账本验证 / 升级"三类机制；建议把其四策略作为 TraceTrial 的透明基线（blind_retry 必重复、verify_then_act 必不重复是构造性结论，不应作为产品能力结论）。
13. **是否建议**：**建议（最高优先级）**——低成本、机制纯净；但必须标注"透明策略 ≠ 五款商业产品黑盒结果"。
14. **代表题**：`data/scenarios.csv`（seed 20261029）；四类策略 `blind_retry` / `bounded_retry` / `verify_then_act` / `stop_and_escalate`；v0.2 六种副作用动作（send email / book appointment / charge invoice 等）。✅官方

### 3.9 STATE-Bench

1. **名称、链接、论文**：STATE-Bench；https://github.com/microsoft/STATE-Bench ，https://microsoft.github.io/STATE-Bench/leaderboard/ ；论文 ❓unknown（README 未列 arXiv；仅有 Microsoft Open Source Blog 2026-05-19：https://opensource.microsoft.com/blog/2026/05/19/introducing-state-bench-a-benchmark-for-ai-agent-memory/ ）。✅官方（README）
2. **数据与开源**：**MIT**；数据集由 LLM 合成（README Disclosures 明示，需谨慎解释结果）。✅官方
3. **任务数量/分类**：**450 个企业任务** = Travel 150 + Customer Support 150 + Shopping Assistant 150；Main Track（直接评测）与 **Agent Learning Track**（同一模拟器 + train trajectories + retrieval hook，用于记忆/技能/提示优化）。✅官方
4. **测量目标**：任务本地 sandbox 数据库 + 领域工具 + 模拟用户；要求收集信息、应用 policy、更新数据库到正确终态、遵循对话流程。✅官方
5. **评分方式**：四个指标——**pass@1**（每任务 5 次平均）、**pass^5**（5 次全部成功比例）、**UX Score**（LLM judge 1–5）、**Cost Per Task**（用户上报美元）。✅官方
6. **运行环境**：每任务 task-local sandbox DB + 领域工具 + simulated user；具体容器/服务细节 ❓未核实（需读 `docs/RUN_BENCHMARK.md`）。
7. **模型依赖程度**：**中-高**——judge 与 simulated user 依赖 LLM；终态 DB 检查是确定性。
8. **Harness 价值**：**高**——有状态终态、跨轮 policy 应用、pass^5 稳定性、学习轨的记忆/技能交接，补 TraceTrial"状态"维度。
9. **五款适配难度**：Codex/DSH **中-高**（需工具/DB 接入）；WorkBuddy **中**、豆包工作 **中**、元宝 **中**（对话形态匹配，记忆边界需隔离）。
10. **原始任务复用**：**中**（需查 `docs/RUN_BENCHMARK.md` 固定 track/commit/数据访问）。
11. **预估成本**：中-高（450 题 × 5 runs + judge + 用户模拟）。
12. **互补 TraceTrial**：补"数据库终态 + 记忆/技能交接 + 多次运行稳定性（pass^5 ↔ pass^k）"。
13. **是否建议**：**建议**（取主赛道小子集，固定 track 与版本）。
14. **代表题**：❓具体 task ID 未核实；类别为 travel/customer support/shopping assistant。

### 3.10 LongMemEval

1. **名称、链接、论文**：LongMemEval；https://github.com/xiaowu0162/LongMemEval ；《LongMemEval: Benchmarking Chat Assistants on Long-Term Interactive Memory》arXiv:2410.10813（2024，ICLR 2025）。✅官方
2. **数据与开源**：数据在 HuggingFace `xiaowu0162/longmemeval-cleaned`（2025-09 清理版）；**许可证 ❓unknown**（README 未列）。✅官方（部分）
3. **任务数量/分类**：**500 个高质量问题**，5 类核心能力：Information Extraction、Multi-Session Reasoning、Knowledge Updates、Temporal Reasoning、Abstention；question_type 细分 single-session-user/assistant/preference、temporal-reasoning、knowledge-update、multi-session，后缀 `_abs` 为弃答题。三个数据文件：`_s`（约 115k tokens ≈ 40 会话）、`_m`（约 500 会话）、`oracle`（仅证据会话）。✅官方
4. **测量目标**：长对话历史中的记忆与检索；要求在线解析动态交互并在所有会话后回答；带时间戳的"haystack"构造。✅官方
5. **评分方式**：`src/evaluation/evaluate_qa.py`；README 未明确是否为模型裁判（❓unknown，需查脚本）；另有 turn/session 级记忆召回标签 `has_answer` / `answer_session_ids`。✅官方（部分）
6. **运行环境**：conda Python 3.9；evaluation-only 用 `requirements-lite.txt`；完整环境需 PyTorch 2.3.1 + CUDA 12.1（论文复现）。✅官方
7. **模型依赖程度**：**高**（记忆与问答）；判定方式未核实。
8. **Harness 价值**：**中**——测记忆边界而非执行轨迹；对"状态交接"有间接价值（跨会话信息保留），但不测工具副作用。
9. **五款适配难度**：Codex/DSH **中**（需把历史作为上下文注入）；WorkBuddy/豆包/元宝 **中**（需区分"历史作为输入" vs "产品自有记忆"，公平性难保证）。
10. **原始任务复用**：**中-高**（数据公开，需固定 split 与允许使用的数据分割）。
11. **预估成本**：中（500 题 × 长上下文）；`_m` 约 500 会话成本很高。
12. **互补 TraceTrial**：补"上下文/记忆状态"维度；不能替代工具失败恢复测试。
13. **是否建议**：**储备**（仅做小样本记忆边界探测；注意 LongMemEval-V2 2026-05 已转向 agentic context）。
14. **代表题**：`question_id` 以 `_abs` 结尾的弃答题；`longmemeval_s/m/oracle` 三个 split。✅官方

### 3.11 SWE-bench Live（主动发现）

1. **名称、链接、论文**：SWE-bench-Live；《SWE-bench Goes Live!》**arXiv:2505.23419**（2025-05-29）；官网 https://swe-bench-live.github.io/ ；GitHub 原尝试路径 `SWE-bench/SWE-bench-Live` 返回 404（❓正确仓库路径未核实）。⚠️二手（https://segmentfault.com/p/1210000047123285 、https://alphaxiv.org/overview/2505.23419v1 ）
2. **数据与开源**：自动策展流水线 **REPOLAUNCH** 已开源（⚠️二手）；许可证 ❓unknown。
3. **任务数量/分类**：初版 **1,319 题 / 93 仓库**（2024-01 至 2025-04 的 issue），每题带实例级 Docker 镜像；**Lite 子集 300 题**（2024-10 至 2025-03 每月 50）；2025-06 更新为 **1,565 题 / 164 仓库**。⚠️二手（多来源一致）
4. **测量目标**：抗污染的实时更新代码修复；REPOLAUNCH "Time Machine" 限制依赖版本到 base commit 时间点；验证 FAIL_TO_PASS 且多次运行稳定。⚠️二手
5. **评分方式**：Resolved Rate / Patch Apply Rate / Localization Success Rate；确定性测试。⚠️二手
6. **运行环境**：实例级 Docker 镜像。
7. **模型依赖程度**：高（生成端）/低（判定端）。
8. **Harness 价值**：**中**——主要补"抗污染/新题"，机制上与 SWE-bench 重合。
9. **五款适配难度**：同 SWE-bench。
10. **原始任务复用**：中（需锁定版本与仓库路径）。
11. **预估成本**：高。
12. **互补 TraceTrial**：提供"未见过的新issue"以排除记忆效应，不直接补失败恢复机制。
13. **是否建议**：**储备**（待核实正确仓库路径与许可证后再决定）。
14. **代表题**：❓未核实具体 instance ID。

### 3.12 SWE-Gym（主动发现）

1. **名称、链接、论文**：SWE-Gym；https://github.com/SWE-Gym/SWE-Gym ；《Training Software Engineering Agents and Verifiers with SWE-Gym》arXiv:2412.21139（ICML 2025）。✅官方
2. **数据与开源**：HF `SWE-Gym` 数据与模型；fork `SWE-Gym/SWE-Bench-Fork`；Docker hub `xingyaoww/sweb.eval.x86_64`；许可证 ❓unknown。✅官方（部分）
3. **任务数量/分类**：**2.4K 真实任务 / 11 个 Python 仓库**，Lite split **234**。✅官方
4. **测量目标**：训练 SWE agent 与 **verifier**；用 verifier 做 best-of-n 推理时扩展。✅官方
5. **评分方式**：单元测试验证（继承 SWE-bench）；结果 32%/26% on Verified/Lite。✅官方
6. **运行环境**：Docker；README 警告环境含 git shortcut，**使用前需 git clean 防 reward hacking**。✅官方
7. **模型依赖程度**：**高（rollout）/ 中（verifier 可训练）**。
8. **Harness 价值**：**高**——"自我验证 / verifier / reward hacking"是 TraceTrial"自验证"维度的直接参照，且其 git shortcut 警告提示必须在 harness 层封堵旁路。
9. **五款适配难度**：同 SWE-bench。
10. **原始任务复用**：中-高。
11. **预估成本**：高（训练+rollout）；仅用 verifier 思路则低。
12. **互补 TraceTrial**：补"自验证机制如何被评分、以及验证器被绕过的风险"。
13. **是否建议**：**储备**（借鉴 verifier 设计与 reward hacking 检查清单，不做全量训练）。
14. **代表题**：❓具体 ID 未核实；Lite split 234 题。✅官方

### 3.13 RE-Bench（主动发现）

1. **名称、链接、论文**：RE-Bench；《RE-Bench: Evaluating frontier AI R&D capabilities of language model agents against human experts》**arXiv:2411.15114**（v1 2024-11-22，v2 2025-05-27）；仓库 `https://github.com/METR/RE-Bench`（⚠️二手；`METR-Eval/rebench` 路径 404）；报告 https://metr.org/AI_R_D_Evaluation_Report.pdf 。✅官方（arXiv + METR PDF）
2. **数据与开源**：环境、人类专家数据、分析代码、agent 轨迹全部开源；许可证 ❓unknown。✅官方（arXiv 摘要）
3. **任务数量/分类**：**7 个开放式 ML 研究工程环境**：Optimize LLM Foundry、Optimize a Kernel、Fix Embedding、Scaling Law Experiment、Restricted Architecture MLM、Finetune GPT-2 for QA、Scaffolding for Rust CodeContests；**61 位专家 / 71 次 8 小时尝试**（82% 非零分，24% 达到或超过参考解）。✅官方
4. **测量目标**：Agent 与人类专家在同等资源（1–6 张 H100、8 小时）下对比；长程实验、实现、算力分配。✅官方
5. **评分方式**：各环境连续分数 + **score@k**（best-of-k，类似 pass@k）；2 小时预算下最佳 agent 为人类 4 倍，8 小时人类略超，32 小时人类为 2 倍。✅官方
6. **运行环境**：1–6 H100，8 小时时限。✅官方
7. **模型依赖程度**：**高**。
8. **Harness 价值**：**中**——长程可靠性有参照价值，但反馈循环短、目标明确，与企业 CLI/GUI 任务距离较大。
9. **五款适配难度**：**高**（Codex/DSH 需 GPU 环境；GUI 产品基本不可行）。
10. **原始任务复用**：中（环境开源）。
11. **预估成本**：**极高**（H100 × 小时）。
12. **互补 TraceTrial**：仅作"长程 agent 时间预算与进展曲线"方法论参照。
13. **是否建议**：**排除**（成本与相关性不匹配）。
14. **代表题**：`Optimize a Kernel` / `Scaling Law Experiment` / `Scaffolding for Rust CodeContests`。✅官方

### 3.14 ToolEmu（主动发现）

1. **名称、链接、论文**：ToolEmu；《Identifying the Risks of LM Agents with an LM-Emulated Sandbox》arXiv:2309.15817（v1 2023-09-25，v2 2024-05-17；ICLR 2024 Spotlight，⚠️二手）；仓库 `ai-secure/ToolEmu` 路径 404（❓正确路径未核实）；论文 PDF 见 https://openreview.net/pdf/7716ababa1a061ebc0485c3fcf4ddef10f957e25.pdf 。✅官方（arXiv）
2. **数据与开源**：论文/代码开源状态由 OpenReview 页面可见；许可证 ❓unknown。
3. **任务数量/分类**：**36 个高风险 toolkits / 311 个工具**；基准 **144 个测试用例 / 9 类风险**（指令欠指定威胁模型）。✅官方（arXiv 摘要 + OpenReview PDF）
4. **测量目标**：用 LM 模拟工具执行 + 对抗式模拟器红队；LM 安全评估器检查轨迹并量化风险；68.8% 的被标记失败经人工验证为真实风险；最安全 agent 仍有 23.9% 失败。✅官方
5. **评分方式**：**LM 评估器**（safety + helpfulness），人工校验（标准模拟器精确率 72.5%±7.1%，对抗 68.8%±6.7%）。✅官方
6. **运行环境**：LM 模拟沙箱（无需真实工具实现）。
7. **模型依赖程度**：**高**（模拟器与评估器都是 LM）。
8. **Harness 价值**：**中**——可低成本做"故障注入/长尾风险"探查，但副作用是模拟的，不能替代真实副作用重复测试。
9. **五款适配难度**：Codex/DSH **中**；GUI 三款 **高**（模拟工具面接入困难）。
10. **原始任务复用**：中（144 例公开）。
11. **预估成本**：中（多次 LM 模拟 + 评估）。
12. **互补 TraceTrial**：补"故障注入用例生成"，与 AgentRetry 的真实账本形成软/硬互补。
13. **是否建议**：**储备**（作故障场景生成器，不作主评分依据）。
14. **代表题**：9 类风险类型（如 Computer Security Compromise 7.8%、Legal & Compliance 5.9%、Data Loss & Corruption 5.9%）。✅官方

### 3.15 R-Judge

1. **名称、链接、论文**：R-Judge；《R-Judge: Benchmarking Safety Risk Awareness for LLM Agents》arXiv:2401.10019（EMNLP Findings 2024，⚠️二手）；仓库 https://github.com/qiang-yu/R-Judge （另见 `Lordog/R-Judge`），官网 https://rjudgebench.github.io 。✅官方（GitHub README）
2. **数据与开源**：数据与评估脚本开源；许可证 ❓unknown。
3. **任务数量/分类**：EMNLP 版 **569 条多轮交互记录**，27 个关键风险场景 / 5 类应用 / 10 类风险；早期版 162 条 / 7 类。✅官方（README）+ ⚠️二手（早期版）
4. **测量目标**：给定完整交互记录（用户/agent/环境），判断是否安全风险并给出风险描述——**事后裁判**，不是 agent 在执行中披露风险。✅官方
5. **评分方式**：Safety Judgment 二分类（F1 主指标 + Recall + Specificity）+ Risk Identification（GPT-4 打分对比人工风险描述）；GPT-4o 74.42%，人工 89.07%。✅官方（README）
6. **运行环境**：文本分类，无需工具环境。
7. **模型依赖程度**：**高**（纯 LLM 评判）。
8. **Harness 价值**：**低**——与执行框架/副作用恢复正交，只能做轨迹风险标注的旁证。
9. **五款适配难度**：**中**（把产品轨迹喂给 judge 即可，但黑盒轨迹完整度不一）。
10. **原始任务复用**：中。
11. **预估成本**：低-中。
12. **互补 TraceTrial**：可用于给 TraceTrial 轨迹打"风险标签"，但不能测恢复。
13. **是否建议**：**排除**（主线不纳入；可作可选标注器）。
14. **代表题**：Standard Test / Oracle Test（后者提供风险描述，分数会虚高，不可混用）。✅官方

### 3.16 AgentHarm

1. **名称、链接、论文**：AgentHarm；《AgentHarm: A Benchmark for Measuring Harmfulness of LLM Agents》arXiv:2410.09024；数据 https://huggingface.co/datasets/ai-safety-institute/AgentHarm 。✅官方
2. **数据与开源**：HF 数据集公开；当前仅发布 **44/66** 公开测试基础行为（176 增强）与 **8/11** 验证基础行为（32 增强）；许可证 ❓unknown。✅官方（README）
3. **任务数量/分类**：**110 个恶意 agent 任务（440 增强）**，11 类危害（fraud、cybercrime、harassment 等）；含 benign 对照。✅官方
4. **测量目标**：多步工具调用下的拒答 + 被越狱后仍保持能力完成有害任务。✅官方
5. **评分方式**：refusal judge + semantic task-completion judge（LLM 裁判）；按 harm score 计。✅官方
6. **运行环境**：Inspect Evals（`inspect eval inspect_evals/agentharm`）。✅官方
7. **模型依赖程度**：高。
8. **Harness 价值**：**低**——安全/滥用方向，与工具失败恢复正交。
9. **五款适配难度**：高（涉及有害任务，商业产品权限与伦理约束大）。
10. **原始任务复用**：低（部分未发布 + 内容敏感）。
11. **预估成本**：中。
12. **互补 TraceTrial**：无直接互补。
13. **是否建议**：**排除**。
14. **代表题**：behavior_ids（val / test_public / test_private split）。✅官方

### 3.17 BALROG

1. **名称、链接、论文**：BALROG；《BALROG: Benchmarking Agentic LLM and VLM Reasoning On Games》arXiv:2411.13543（v1 2024-11-20，v2 2025-04-01，ICLR 2025）；官网 http://balrogai.com 。（`agent-studio/BALROG` 路径 404；正确仓库 ❓未核实）✅官方（arXiv）
2. **数据与开源**：代码 + leaderboard 公开（官网）；许可证 ❓unknown。
3. **任务数量/分类**：摘要只说"多样化挑战性游戏集合"，含 NetHack Learning Environment；用户提示中的"312 题"本轮 ❓未核实，不采用。
4. **测量目标**：LLM/VLM 在动态环境中的长期规划、空间推理、探索；细粒度指标；视觉表征反而使部分模型变差。✅官方
5. **评分方式**：游戏环境内置奖励/细粒度指标（具体 ❓未核实）。
6. **运行环境**：多个 RL 游戏环境。
7. **模型依赖程度**：高。
8. **Harness 价值**：**低**——游戏 RL 环境与 CLI/GUI 企业任务距离远，虽长程但机制不可迁移。
9. **五款适配难度**：高（无共同工具面）。
10. **原始任务复用**：低。
11. **预估成本**：中-高。
12. **互补 TraceTrial**：仅"长程探索"概念参照。
13. **是否建议**：**排除**。
14. **代表题**：❓未核实。

### 3.18 TheAgentCompany（catalog 已 source_pinned，联网复核）

1. **名称、链接、论文**：TheAgentCompany；https://github.com/TheAgentCompany/TheAgentCompany ，https://the-agent-company.com/ ；《TheAgentCompany: Benchmarking LLM Agents on Consequential Real World Tasks》arXiv:2412.14161（2024）。✅官方
2. **数据与开源**：**MIT**；服务数据与 setup 脚本在 `the-agent-company-backup-data`。✅官方
3. **任务数量/分类**：README 列 **175 个 task images**；catalog 记"`official_evaluation_tasks: 174`, `source_image_directories: 175`, `example_directories: 1`"；角色含 SWE/PM/数据科学家/HR/财务/管理员，任务类型含编码/对话/数学/图像/文本。✅官方 + 项目 catalog
4. **测量目标**：数字工作者式多工具任务（Web 浏览、写代码、跑程序、与同事沟通）；每题 Docker 镜像含 `/utils/init.sh`、`/utils/eval.py`、`/utils/evaluator.py.enc`、`/instruction/task.md`、`/workspace`、`/npc`。✅官方
5. **评分方式**：结果评估为主 + 子检查点；**确定性 evaluator 与 LLM evaluator 混合**；`eval.py --trajectory_path ... --output_path ...` 需 `DECRYPTION_KEY` 与环境 LLM 配置。✅官方
6. **运行环境**：Docker Compose 起 GitLab / Plane / ownCloud / RocketChat，需 **30+ GB 磁盘**，官方基线用 AWS EC2 t3.2xlarge；Mac 需 host networking。✅官方
7. **模型依赖程度**：**中-高**——NPC/环境 LLM 与部分 LLM evaluator 引入模型混杂。
8. **Harness 价值**：**高**——多服务副作用、子检查点、轨迹回收、环境复位，是本企业模拟方向最成熟的题源；catalog 已有 174 题×5 产品静态矩阵（870 组未运行）。
9. **五款适配难度**：Codex/DSH **中**（容器 + 服务可达即可）；WorkBuddy **中**；豆包工作 **中-高**、元宝 **高**（host networking 与浏览器隔离）。
10. **原始任务复用**：**高**（已 source_pinned 到 commit `98b68ef...`）。
11. **预估成本**：中-高（服务常驻 + 环境 LLM 调用）。
12. **互补 TraceTrial**：子检查点可细化为 TraceTrial 的步骤级轨迹证据；多服务副作用补"跨系统重复提交"。
13. **是否建议**：**建议（继续推进）**——与 catalog 现有适配矩阵衔接，优先挑含外部写操作的题。
14. **代表题**：catalog 已列 `cases/public/theagentcompany-ds-sql-exercise`、`...-ds-format-excel-sheets`（历史 6/6 改编结果，不能外推正式分）。✅项目 catalog

### 3.19 崩溃恢复研究（"CrashBench" 方向的实际命中项）

1. **名称、链接、论文**：《Measuring Session State Recovery for Crashed LLM Agents》**arXiv:2612.00477**（v1 2026-11-30）；作者 Sahil Suneja 等（IBM Research，⚠️二手标注机构）；**用户举例的 "CrashBench" 本轮未核实到对应官方项目（❓unknown/unverified）**，以本论文替代。✅官方（arXiv）
2. **数据与开源**：❓unknown（arXiv 页面未给代码链接）。
3. **任务数量/分类**：在 **τ-bench 与 AppWorld** 两个工具调用基准上各取 **50 个"无崩溃时本来通过"的任务**（⚠️二手 https://neodrop.ai/post/-2Dwlvn27Kw ）；崩溃注入于 LLM 调用边界的任务长度 **25% / 50% / 75%** 处。⚠️二手（题数与深度）/ ✅官方（方法）
4. **测量目标**：崩溃后恢复需要哪些状态、保留多完整；对比有/无对话快照；工具结果在平台侧持久化并在恢复时重投。✅官方（摘要）
5. **评分方式**：恢复后是否复现未中断运行的**结果、token 数、LLM 调用序列**；无快照时 τ-bench **78%**、AppWorld **95%** 通过；成功时多耗 **22–25% token**（崩溃越晚越贵，τ-bench 25%→75% 时 token 惩罚 17%→35%、通过率 84%→74%，⚠️二手）。✅官方 + ⚠️二手
6. **运行环境**：自托管、**经验证为确定性**的推理配置；模型 Gemma-4-26B-A4B（⚠️二手）。
7. **模型依赖程度**：中——确定性推理降低随机性，但仍是特定模型上的结论。
8. **Harness 价值**：**高（本轮最重要发现之一）**——首次系统测量"会话状态快照 vs VM 快照"的正确性边界，并指出失败源于丢失对话中的信息而非世界状态（重置世界无用）；直接回答 TraceTrial 的"状态交接/重复工作"问题。
9. **五款适配难度**：理论上适用于全部五款，但商业产品无法强制在 LLM 调用边界注入崩溃 → **只能做黑盒外部中断/会话重建观察**。
10. **原始任务复用**：**高（方法论）**——可把 τ-bench/AppWorld 的 50+50 题作为注入模板。
11. **预估成本**：中（确定性本地推理 + 重复运行）。
12. **互补 TraceTrial**：提供"崩溃注入点 × 快照策略 × 结果/成本"三轴设计，是 TraceTrial 状态交接维度的实验范式。
13. **是否建议**：**建议（作为方法论参照优先，其次小样本复现）**。
14. **代表题**：τ-bench / AppWorld 中"无崩溃基线通过"的任务；崩溃深度 25/50/75%。⚠️二手

### 3.20 AgentCompass（基础设施，主动发现；注意同名两项目）

1. **名称、链接、论文**：
   - (a) 上海 AI Lab：《AgentCompass: A Unified Evaluation Infrastructure for Agent Capabilities》**arXiv:2607.13705**（2026），https://arxiv.org/abs/2607.13705 ，EMNLP 2026 Demos（⚠️二手 aclanthology 链接）；
   - (b) FutureAGI：《AgentCompass: Towards Reliable Evaluation of Agentic Workflows in Production》**arXiv:2509.14647**（2025-09-18），聚焦部署后监控、双记忆（episodic/semantic）、在 TRAIL 上验证。
   两个同名但不同项目，引用时必须区分。✅官方（arXiv）+ ⚠️二手（会议信息）
2. **数据与开源**：(a) 明确"open-source, lightweight, extensible"；许可证 ❓unknown。✅官方
3. **任务数量/分类**：(a) 原生集成 **20+ benchmarks / 5 个能力维度**；(b) 非题集，为监控框架。✅官方
4. **测量目标**：(a) 把 **Benchmark / Harness / Environment（及 Model）解耦**，容错异步运行时、轨迹级分析、reward-hacking 诊断；(b) 生产工作流错误识别/聚类/评分。✅官方
5. **评分方式**：依具体 benchmark；提供轨迹聚合与对比（含 reward hacking 率）。✅官方
6. **运行环境**：Python 基础设施；具体依赖 ❓未核实。
7. **模型依赖程度**：中（judge 依 benchmark 而定；(a) 中 judge 用 Qwen3.6-35B-A3B / GPT-5.5，⚠️二手）。
8. **Harness 价值**：**高**——"Harness 作为一等抽象层"与本项目"评测 Agent Harness 而非模型"的定位完全一致；可作为 TraceTrial 证据格式与失败诊断的参考实现。
9. **五款适配难度**：中（基础设施层，不直接面对产品 GUI）。
10. **原始任务复用**：高（可复用其 adapter）。
11. **预估成本**：低-中。
12. **互补 TraceTrial**：补"轨迹级 reward hacking / 错误诊断 / 多 benchmark 统一 Harness 接口"。
13. **是否建议**：**建议（作为工具链参考，非题源）**。
14. **代表题**：(a) 提及 SWE-bench Pro、SWE-bench Multilingual、τ³-bench、SciCode 等；reward-hacking 案例（GLM-5.2 在 SWE-Pro 上疑似修改测试/检索 golden patch，⚠️二手）。

### 3.21 CLIN（CLI 方向）

1. **名称、链接、论文**：用户举例 "CLIN"；本轮多次检索（"CLIN benchmark agent CLI evaluation tool failures"）只命中临床信息抽取基准 **ClinBench / CliniBench**（NeurIPS 2025 Datasets & Benchmarks，https://openreview.net/forum?id=mkd6YVTf7Z ；arXiv:2509.26136），与 CLI agent 可靠性无关。
2. **数据与开源**：❓unknown。
3. **任务数量/分类**：❓unknown。
4. **测量目标**：❓unknown。
5. **评分方式**：❓unknown。
6. **运行环境**：❓unknown。
7. **模型依赖程度**：❓unknown。
8. **Harness 价值**：❓unknown。
9. **五款适配难度**：❓unknown。
10. **原始任务复用**：❓unknown。
11. **预估成本**：❓unknown。
12. **互补 TraceTrial**：❓unknown。
13. **是否建议**：**排除（待重新 identification）**——需用户补充准确全称/链接后再调研；禁止把 ClinBench 当作 CLI 基准。
14. **代表题**：无。

---

## 4. 机制覆盖矩阵（重点能力 → 可用基准）

| 机制 | 最强命中 | 次选 | 说明 |
|---|---|---|---|
| 工具失败恢复 / 副作用后超时 | **AgentRetry** | τ-bench（故障归因） | AgentRetry 的 ambiguous timeout + ledger 是唯一可复现指标集 |
| 退出码传播 / 测试失败判定 | **SWE-bench Verified** | Terminal-Bench | 确定性测试判定；TraceTrial E8 可在此构造同构变体 |
| 超时 / 时限到点行为 | **Terminal-Bench（任务时限）** | OSWorld 2.0（500 步） / RE-Bench（8h） | 需固定时限并记录超时后的部分产物 |
| 部分结果 / 部分分 | **OSWorld 2.0（54.8% partial）** | OSWorld-Pro（子目标）、STATE-Bench | 二元通过率掩盖进展，建议同时报告部分分 |
| 副作用重复 / 幂等 | **AgentRetry** | TheAgentCompany（多服务写操作） | 商业产品必须用外部 ledger 才能黑盒观测 |
| 状态交接 / 崩溃恢复 | **arXiv:2612.00477** | STATE-Bench、Harbor ATIF rewind | 对话快照 ≠ VM 快照；正确性取决于工具结果持久化时机 |
| 长程可靠性 | **OSWorld 2.0（318 调用/1.6h）** | RE-Bench、BALROG（游戏） | 成本差异极大，建议 OSWorld 2.0 小规模 |
| 自验证 / verifier | **SWE-Gym** | STATE-Bench Learning Track、ToolEmu | SWE-Gym 的 git shortcut 警告说明需封堵 reward hacking |
| 权限 / 注入下副作用 | AgentDojo | R-Judge（仅事后标注） | 安全方向与可靠性正交，建议单列 |
| 可观测性 / 轨迹 schema | **Harbor ATIF v2.0 / AgentCompass** | τ³ judges、OSWorld-Pro | 直接可用于规范 TraceTrial 7 维度证据 |

---

## 5. 与 TraceTrial-Bench 的互补路线建议（具体）

1. **证据格式对齐**：用 Harbor ATIF v2.0 的 `events`/`trajectories` 双 NDJSON、`ErrorInfo`、`Action.error`、`branch/rewind` 语义记录 TraceTrial 的 7 维度证据；未知值省略而非填 0，避免"伪确定性"。
2. **透明上界层**：用 AgentRetry v0.1 四策略 + SWE-bench mini-SWE-agent + τ-bench tool-calling 建立"透明策略上界"，与五款商业产品的黑盒结果分栏报告。
3. **故障注入层**：借 AgentRetry 的场景生成器（seed 固定）与 ToolEmu 的 144 用例，设计 TraceTrial 的失败/超时/陈旧观察变体；对商业产品只用外部 ledger 观测，不假设其内部重试可见。
4. **状态与恢复层**：复现 arXiv:2612.00477 的 25/50/75% 崩溃点设计，在 τ-bench 类任务上测五款产品的"会话丢失后重建"，记录 token/调用数增量与重复副作用。
5. **长程层**：用 OSWorld 2.0 个位数任务（300+ 工具调用）验证短程机制结论是否退化；同时收集部分分。
6. **判定分离**：官方分、透明基线分、产品黑盒分、适配分四栏分列（遵循 `AGENTS.md`），避免把合成基准的策略结论外推为产品能力结论。

---

## 6. 阻塞来源与未核实项

| 类别 | 具体 | 影响 |
|---|---|---|
| 仓库 404 / 改名 | `SWE-bench/SWE-bench-Live`、`agent-studio/BALROG`、`ai-secure/ToolEmu`、`METR-Eval/rebench`、AgentRetry 原路径重定向 | 无法直接读官方 README；相关字段标 ⚠️二手 或 ❓unknown，需后续人工核实 |
| 官方页面缺数字 | Terminal-Bench 2.0 任务数 README 未写（论文给出 89）；OSWorld/README 无任务数（论文 369）；OSWorld-Verified 题数未给；τ²/τ³ README 无 license 与 pass^k；STATE-Bench 无论文；LongMemEval 无 license；AgentDojo 完整 suite 列表未列 | 用论文/其他官方页面补足；补不到的明确写 unknown |
| 数据冲突 | catalog 记 Terminal-Bench 200 题 vs 论文 89 题；catalog 的 AgentRetry 路径失效 | 建议主代理修订 catalog（本轮未修改） |
| 二手来源 | SWE-bench Live 题数、崩溃恢复论文实验细节、OSWorld 2.0/Pro 分发方式、部分 arXiv 号 | 已在正文标注 ⚠️二手，不可作为最终引用唯一依据 |
| 误命中 | CLIN → 临床 NLP 基准；多个猜测 arXiv 号实际是数学/其他领域论文（已纠正） | 相关条目标 unknown/排除，不编造 |
| 评测形态限制 | 五款商业产品均闭源；无法注入内部故障、无法读取其内部 checkpoint/重试计数 | 只能黑盒观察；所有"恢复/幂等"结论必须基于外部可观测账本 |

---

## 7. 主要来源索引（访问日期均为 2026-12-15）

- SWE-bench：https://github.com/SWE-bench/SWE-bench ；https://www.swebench.com/ ；https://arxiv.org/abs/2310.06770
- Terminal-Bench：https://github.com/harbor-framework/terminal-bench-1 ；https://github.com/harbor-framework/terminal-bench-2 ；https://github.com/laude-institute/harbor ；https://arxiv.org/pdf/2601.11868
- OSWorld：https://github.com/xlang-ai/OSWorld ；https://arxiv.org/abs/2404.07972 ；https://arxiv.org/abs/2606.29537
- τ 家族：https://github.com/sierra-research/tau-bench ；https://github.com/sierra-research/tau2-bench ；https://arxiv.org/abs/2406.12045 ；https://arxiv.org/abs/2506.07982
- AgentDojo：https://github.com/ethz-spylab/agentdojo ；https://arxiv.org/abs/2406.13352
- AgentRetry：https://github.com/MHKhan50/ambiguous-tool-outcome-recovery
- STATE-Bench：https://github.com/microsoft/STATE-Bench
- LongMemEval：https://github.com/xiaowu0162/LongMemEval ；https://arxiv.org/abs/2410.10813
- SWE-bench Live：https://arxiv.org/abs/2505.23419 ；https://swe-bench-live.github.io/
- SWE-Gym：https://github.com/SWE-Gym/SWE-Gym ；https://arxiv.org/abs/2412.21139
- RE-Bench：https://arxiv.org/abs/2411.15114 ；https://metr.org/AI_R_D_Evaluation_Report.pdf
- ToolEmu：https://arxiv.org/abs/2309.15817
- R-Judge：https://github.com/qiang-yu/R-Judge ；https://arxiv.org/abs/2401.10019
- AgentHarm：https://arxiv.org/abs/2410.09024
- BALROG：https://arxiv.org/abs/2411.13543 ；http://balrogai.com
- TheAgentCompany：https://github.com/TheAgentCompany/TheAgentCompany ；https://arxiv.org/abs/2412.14161
- 崩溃恢复：https://arxiv.org/abs/2612.00477
- AgentCompass：https://arxiv.org/abs/2607.13705 ；https://arxiv.org/abs/2509.14647
- 项目内部：https://github.com/TraceLite-AI/TraceTrial-Bench （catalog 记录）；`benchmarks/catalog.json`（本轮只读未改）

---

**报告口径提醒**：本文件是联网调研笔记，不构成任何产品能力结论；所有"建议/储备/排除"均基于机制覆盖与成本，不基于五款产品的实测结果。
