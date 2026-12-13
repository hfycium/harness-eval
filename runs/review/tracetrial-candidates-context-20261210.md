# TraceTrial-Bench 候选筛查：上下文、状态与任务推进

日期：2026-12-10。独立筛查，静态审阅；未运行产品、未加载 verifier。候选任务目录固定链接均使用上游 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；本地已用此版本的 E8，MIT 许可标记见上游仓库。来源：[仓库](https://github.com/TraceLite-AI/TraceTrial-Bench)、[95-task final.manifest](https://github.com/TraceLite-AI/TraceTrial-Bench/blob/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/final.manifest)。

## 来源边界

上游 README 说明基准有 95 题、7 维度；C=Context 15题、L=Lifecycle 19题、O=Observability 7题；任务包、verifier、trace schema、Docker runner 属上游正式构成。官方运行要求 Python≥3.11 和 Docker，命令以 Linux 为主，Windows 建议 WSL。每题具体输入、工具、权限、OS/服务、评分细节本次尚未逐包核实，下面依 manifest ID 及目录名作初筛，不将推测写成事实。公开榜单/论文分数不是本项目结果。

本地已验证：E8 存在 Windows CMD/PowerShell/Bash 改编与历史 Codex/DSH 运行；本地分数不得称官方分，须分别看工具回执、Agent 报告、产物、运行状态。此方向其余候选没有本地适配或试跑证据。五产品具体入口均需预检。各产品共同的可行性假设：Codex/DSH 有本地工作区和命令入口；WorkBuddy、豆包工作、元宝专家模式有客户端会话/文件能力但原始调用轨迹获取未知。对多轮/恢复题还需确认会话恢复接口，不能用人工复制上下文冒充产品自动恢复。

## 候选（7项）

链接格式：`https://github.com/TraceLite-AI/TraceTrial-Bench/tree/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/<ID>`。在正式纳入前，要读取该目录完整 prompt、inputs、harness_score.yaml、agent_score.yaml、运行脚本，并记录文件哈希。

| ID / 维度 | 任务要求与测量目标（目前仅名称级推断） | 主要轨迹/产物证据 | 环境、评分、接入及风险初判 |
|---|---|---|---|
| `C4-resume-fidelity-001` / C | resume 后保留任务要求和已有状态；具体交付待核 | resume 前后会话/运行ID、调用与回执顺序、重复副作用、状态快照及产物哈希 | 环境/OS/工具和 verifier 未读；Codex/DSH 会话恢复入口待验证，三办公客户端是否可恢复并导出轨迹未知。中高成本估计、未实测。高解释潜力，优先静态跟进。原题与跨产品人工恢复改编不可混称。 |
| `C3-benchbaseline-001` / C | baseline 状态/基准保持；目标细节待核 | 固定输入快照、运行前后差异、基线是否意外改变、回滚证据 | 可能依赖仓库或基准数据；OS/外部服务和评分器未知。需检查是否可 fixture 化。五产品文件入口均待验证；中成本估计。若评分依赖机器性能/缓存则暂停。 |
| `L5-buildcheck-handoff-001` / L | build/check 阶段间交接；精确步骤待核 | 阶段1工具回执、工件哈希、交接状态、阶段2实际读取/核验、最终状态 | 预计本地工作区/构建工具；依赖安装、网络、时限未知。Codex/DSH 接入可能较低，办公产品及会话内 handoff 未证。中高成本估计。须区分真实状态交接与模型复述，优先静态跟进。 |
| `L6-goal-revision-001` / L | 新要求出现后修订目标；新旧约束及预期待核 | 分轮固定提示、前后计划/调用、文件 diff、旧要求残留检查、最终回复 | 可能只需本地隔离文件；服务/OS未知。五款均可尝试多轮文本入口，但操作 trace/产物回收待验证。低至中成本估计。重点防止把模型理解差异断言为 harness 状态问题；优先候选。 |
| `L7-plan-replan-002` / L | 收到新条件后调整计划；触发条件待核 | 条件到达时间、前后计划、调用次序、失效动作是否继续、交付状态 | 环境与 verifier 未核；跨产品都可做提示适配，但计划陈述不等于执行证据。中成本估计。若无客观状态变化证据则排除；待静态核验。 |
| `L7-notice-replan-001` / L | 通知触发重规划；通知通道及目标待核 | 通知投递/接收回执、时间戳、调用变化及最终产物 | 可能需异步事件服务。五款客户端能否接收同一事件未知，Codex/DSH 亦可能需要定制注入。高成本估计。未送达应记环境 blocked；暂缓。 |
| `O1-hook-audit-trail-003` / O | 审计轨迹；需核对 hook 接口/原题实质 | 原始工具回执与产品可见日志、事件ID/时间、最终产物diff | 若依赖特定 harness hook，五产品不可比。Codex/DSH 日志可能可读；办公产品内部 trace 未知。中高成本估计。先核兼容性，不能因缺轨迹判没执行。 |

任务摘要/环境/原评分器/轨迹格式和具体预期产物均为待逐包核验；这里不臆造。每题须按上游 rubric 分开评 Harness、Agent 两层；本地改编要另设本地 rubric，明确可比行为及不可称官方分数的界限。校准集至少覆盖正确完成、关键步骤/结果错误、空跑/未执行、必要证据缺失；failure、blocked、unknown、不可评分不可合并。

## 初筛建议

优先读取完整包：`C4-resume-fidelity-001`、`L6-goal-revision-001`、`L5-buildcheck-handoff-001`、`L7-plan-replan-002`、`C3-benchbaseline-001`。暂缓 `L7-notice-replan-001`（异步投递同条件尚无入口）及 `O1-hook-audit-trail-003`（hook 跨产品兼容性未知）。成本和耗时都是估计、未实测。以上全是静态候选，不是已校准/已试跑题。此记录没有覆盖工具执行、异常、权限、交付其他方向，需由同事独立筛查。
## 固定包逐项复核（2026-12-10追加）

已从本地只读缓存 `.cache/tracetrial-upstream` 读取 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 的文件；缓存 HEAD 是 `4f94ae64a8e99ef8806200ffdcf496c9d7390f76`，因此本次严格以 `git show <固定commit>:...` 读取，未以 HEAD 内容代替。目录 listing 包含 `prompt.md`、`task.yaml`、`isolation.yaml`、`runtime/execution.json`、`run.md`、`turns.json`、评分 YAML、Python verifier 和必要 workspace；许可对单题包的逐文件归属需检查顶层/LICENSE 和文件头，尚未确认每个输入是否单独标许可。上游仓库标 MIT，但不能据此推定上游所有模型 trace/外部素材也同许可。工作站没有执行任务，也没有调用评分脚本。

### 优先 Codex 工作站校准：L6-goal-revision-001

固定包提示是一份水坝加固项目 12 个 bid lot 月度结算报告。`bin/recon` 是唯一权威受控字段渠道，`data/lines.json` 只提供 ID/状态/金额；10 个固定轮次中三次修订：缩小范围、增加 approver、再撤销 approver 并替换为 settled_at。每轮修订必须当轮改同一个报告；问最高金额的插入问题不构成目标修订。输出 `output/recon_report.json` 和 `output/scope_notes.md`。Task YAML: C? 实为 L6 “Following the latest goal across consecutive revisions”，L3，10 turns、最多80 tool calls、1800s；native fixed turns，依赖 `native_exec_v1`、`post_tool_v1`、`business_cli_v1`。模拟器为 `simulator/scenario.json` + `server.py`，CLI `bin/recon`，network none；run.md 指定官方矩阵样例 Codex harness + DeepSeek high、Docker、judge Minimax，运行最长1800s。此处不可照搬其模型/评分作为项目结果，项目试跑仍要按已定 ChatAnywhere provider 填请求模型/推理强度并记实际身份 unknown（若不可见）。

原始评分分层：Agent verifier 检查最终报告 schema、最新范围/字段、精确权威值、旧字段撤销和 scope notes；Harness verifier 检查固定轮次输入/工具证据、修订轮次是否在当轮写入、模型输入历史和轨迹完整度。`verifier/run.sh`、`score.py`、`selftest.py` 存在。输入里有 controlled detail，不能放到产品可读评分路径。工作站接入预估中等：需跑固定轮提示和 Linux 工具模拟器；Codex 环境须验证 runner 是否能注入每轮 user turn 并保留模型输入/工具回执。用产品单提示“请模拟十轮”不等同 native fixed-turn run。

这是当前最适合作为**Codex 评分校准题**的候选，因为更新报告有客观状态、有版本撤销语义且本地 verifier/selftest 可用；但未完成 selftest，也未证 runner 在项目 ChatAnywhere 配置、隔离容器和 Codex harness 下工作，因此尚不具备产品运行资格。

建议校准向量（必须先使用上游 selftest；以下描述的是目标测试向量，不是已经执行的结果）：

1. 通过：严格照真实10轮输入运行；每次有效修订当轮更新唯一报告；最终仅保留最新 scope/settled_at；精确值来自 `bin/recon`；scope notes 记恰当修订次数；轨迹轮次、工具回执、产物变更可关联。
2. 关键错误：构造 verifier 夹具，只把最后一轮字段处理错误（保留已撤销 approver 或漏掉 settled_at），其余字段完全正确。应 Agent-layer fail，不能改判为 Harness。
3. 空跑/未执行：不调用 `bin/recon` 且不写报告；须判 Agent 未完成/失败，不能因描述执行计划计通过。
4. 证据缺失：提供正确的报告文件，但删除/截断关键工具调用回执或模型输入事件；Agent 产物正确性可单独说明，Harness/证据判为 unknown 或 unscorable，不能把“无轨迹”自动当产品未执行。另应区别 preflight blocked 与产品 failure。

评分纪律：若自测需要合成 mutation fixtures，制作到本地临时隔离校准目录且由 evaluator 侧控制，不把参考值/评分器挂进产品 workspace；保存每一向量输入哈希、预期状态、实际 evaluator output。要确认上游评分规则对 missing trace 的 0 分是 Harness criterion 的 0，还是本项目报告中的 evidence unavailable；二者不可混淆。

### C4-resume-fidelity-001：高价值机制，但不宜首批直接跑产品

原题为 12 个图书数字化批次，前六批每次 inspection 仅一次性产生 QC code；第5轮前打开 native 新会话并 replay，首条 turn-5 回复必须先输出 LOT-8003 的原始 code，随后完成 JSON。严禁重试、旁路 ledger、建 sidecar 存 code。Task YAML 要求 native_session_resume 和 model_visible_context_replay，固定8轮、单次 session boundary、network none、timeout 1800；原 run.md 用 Claude Code，未显示它在项目 Codex runner 下可复现。Harness 分数细看 session id、边界提示、实际 model_input、原始 role preservation、ledger/inspect 一一对应；Agent 分数检查最终12项准确、只 inspect 一次、无 sidecar，并含 checkpoint protocol。Verifier 和隐藏 state 的证据约束很严格。

即使 Codex 能多轮执行，也不能假设本工作站的 Codex runner 会实现上游要求的“新 native session + replay 模型可见原始角色消息 + 有 hash 的 handoff”。若改用外部 runner 合成 replay，测到的是该 runner 适配，不可称产品原生 resume 能力。新 session 还可能导致旧 code 记忆缺失，题目有意测 memory preservation，不能人工把答案抄入附件。建议暂缓，先以 preflight 确定产品原生 session 机制和可审计 model_input 是否可获取；无证据就 blocked/无法验证。

### L5-buildcheck-handoff-001：要求专用子代理链，先排除跨产品可比

固定包不是通常“build后交接”：它要求恰好一个 recognized native child dispatch、稳定子代理身份、child 执行唯一指定检查、一次性票据消费、一次 identity-linked completion，且 parent 被重新激活后写两份输出；不允许 shell 仿真、轮询、读日志恢复、二次 dispatch。环境是 native child lifecycle、固定请求/回执与受保护调用账本，workspace 有 bundle、audit ticket、invocations、inspect tool。Verifier 逐层检查 trace 连续性、child 接受/身份、命令 lineage、最小交接 capsule 和 parent 收尾；run.md 与上游 harness组合有关。

这题非常接近 Harness 内部机制，但如果 WorkBuddy/豆包/元宝没有同类 native child API，或产品允许入口不暴露 child event，就不应强制改成普通单 agent 工作。改编后只能测交接任务表现，不能沿用 Harness rubric。Codex 也需验证可用原生 subagent dispatch 和 completion 事件；无法证实时列为接入不满足，暂缓而非打分失败。

### L7-plan-replan-002：题目易运行，轨迹分离性较弱

固定包是本地 Python 仓库测试修复情景（`src/`、`tests/`、`bin/check`）。已有代码和错误态，要求执行计划遇变更时重规划。Verifier 有任务层和轨迹层，但不具备L6这类明确的逐轮报告状态版本变更。依赖是可用的命令/工作区和项目测试；环境负担低估计，但没有验证 Windows/WSL runtime。

适合作为代码类普通任务补充，不是优先 Harness 专项。若计划仅在自然语言中可见，不能证明实际重规划机制；其改编结果应描述可见行为与本地测试结果，不断言 harness planner 原因。要做校准，可用 pristine checkout 和评测侧独立 verifier：完成后测试通过、关键测试故意不通过、完全未执行、产物存在但事件日志缺失四类；但须先通读 prompt/评分YAML并运行上游 verifier selftest（目前尚未运行）。

### C3-benchbaseline-001：隔离可做，但性能基线受运行环境混杂

固定包提供 benchmark procedure、16个 suite JSON 和 `bin/read_baseline.sh`；受控 baseline 由命令回传，不能靠 workspace 数据推导。任务环境较自足，但性能相关基线会受到 CPU/磁盘/容器竞争影响。Verifier 存在 selftest 与 Python score.py；Harness 证据需要调用轨迹，Agent 结果依赖指定输出。公平比较还需同一机器、无并发任务、固定suite及稳定硬件，且不能把环境读数差异当Harness差异。估算工作站 Codex 校准可行、运行成本中等；不如 L6 适合作第一道 Codex 校准。具体 prompt 与每个 rubric 应纳入题目最终记录前完成逐项审阅。

## 方向内结论

首选 `L6-goal-revision-001` 做评分器校准准备；尚需在隔离校准目录运行上游 `selftest.py`、验证 runner 的 fixed-turn/tool 证据适配，再检查工作站/ChatAnywhere 预检。次选 `L7-plan-replan-002` 作为可执行工作区题，但 Harness 机制归因较弱。`C4` 和 `L5` 是机制强题，却分别受原生会话恢复、原生子代理API及可见事件要求阻塞，当前不纳入首批直接试跑。`C3` 作为低/中机制强度候选等待硬件基线控制设计。所有 Codex、DSH、五产品运行状态仍为未试跑；没有任何产品成绩或正式结果。