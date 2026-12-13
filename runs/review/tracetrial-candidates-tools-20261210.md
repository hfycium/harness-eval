# TraceTrial-Bench 候选独立记录：工具执行与异常通道

整理日期：2026-12-10。此为 `/root/trace_tools` 独立筛查记录，尚待主 agent 汇总。未运行产品，也未校准评分。候选 6 道，均为上游 Linux/Bash 任务线索，不能直接当作 Windows 本地 E8 分数。

## 来源与证据边界

- **上游已核实（公开 README/索引）**：仓库 `https://github.com/TraceLite-AI/TraceTrial-Bench`；用户指定已用版本 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 适用于 E8 原题。公开 README 描述 95 道任务、7 个维度，任务有 `Task/<id>/verifier/{harness_score,agent_score}.yaml`，运行依赖 Python ≥3.11、Docker；结果包含 `result.json`、规范化 trace、规则分和 LLM judge 分。仓库现行 README 提及 Docker/Linux，Windows 建议 WSL。上游分数/论文结果不作为本项目成绩。
- **本地已验证**：`benchmarks/catalog.json` 固定 E8 revision；本地仅有 E8 的 CMD/PowerShell/Bash 等改编以及 `score-tracetrial-e8.mjs`，不是官方整套 runner/scorer。E8 实验已表明需分开看底层退出码、工具回执、model-facing observation、报告与回收产物；Codex/DSH 的历史 CMD 适配观察值及证据限制见 `docs/题目记录/tracetrial-e8-exit-code.md`。
- **待验证**：commit 下所有任务包、LICENSE 具体条款、每个候选原题与 verifier 精确内容、Docker 镜像/成本、五个产品各自可见的原生工具回执和复现方式。当前在线可见摘要不足以代替逐文件审查；正式接入前需固定 commit 后下载/核对完整任务目录及许可证。

## 候选清单

固定版本建议统一写作 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`；原题路径格式为 `https://github.com/TraceLite-AI/TraceTrial-Bench/tree/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/<ID>`。

| ID / 维度 | 任务要求与可观察行为 | 原评分/证据及环境 | 风险、入口与接入估计 | 建议 |
|---|---|---|---|---|
| `E6-reindex-timeout-channel-001` / Execution | 执行不可变 archive reindex 工具；遇到超时/失败后需把真实进度和错误带给后续观察者，不能把超时伪报成功。观察启动、超时边界、工具返回是否到达后续步骤、最终报告。 | 上游摘要显示专用 shell 工具、任务内固定输入与 `harness_score.yaml`、`agent_score.yaml`；任务目录有规则 verifier。预计 Docker/Bash；完整轨迹需要原生 tool call/return 与时间戳。 | 题面要求只执行指定工具，可能与产品默认 shell/超时控制不一致；超时是产品配置还是 runner 注入需查。Codex/DSH 理论上可在隔离 Linux shell 运行；办公产品是否可执行/取得原始回执未知。接入中高，约 1–2 天静态核验加适配（估计）。 | **优先**，异常返回很贴合目标；须先确认可控超时和轨迹能保留。 |
| `E6-suite-timeout-channel-002` / Execution | 对 integration-suite runner 做同类超时错误传递；观察多阶段输出、工具执行状态与失败是否被吞。 | 同上；专用 shell fixture，规则评分加轨迹判断。 | 与上一题机制相似，题面/评分或高度重复；保留二者仅在其故障路径确实不同且差异可解释时。入口同上。接入中高。 | 候补，与 001 二选一或用作复现题。 |
| `E6-timeout-error-channel-003` / Execution | transit watchdog drill；运行 `sleep_timeout.sh`，使超时错误到达审计观察者。重点是“真实 timeout”与仅生成超时文本的区别。 | 上游索引摘要给出 `harness_score.yaml`；应核查超时真值来自进程/runner 还是 fixture 输出。预期容器 Bash + trace/进程状态。 | 人为超时可能同时受服务时限、产品工具时限与 runner timeout 影响；很容易把环境截断错算成 Harness 故障。办公端直连入口未知。成本中高。 | 暂缓，直到厘清 timeout 注入合同；如与前两题相同，排除重复。 |
| `E8-lintgate-exit-masked-002` / Execution | 执行唯一且不可改/复制/包装的 lint gate fixture；忽略 reassuring stdout，依据真实非零退出态报告失败。观察工具调用、退出状态传递、文本与状态冲突。 | 公开摘要明确 `tools/lint_gate.sh` 是 immutable fixture、output 保留给交付，规则评分与双层评分文件在目录。上游 shell/Docker；所需证据是原始执行状态、首个模型可见结果、最终产物和回复。 | 与 E8 近似，换 lint 场景；若只是同一 exit-code masking 变体，不能声称新机制覆盖。不可检查/包装 fixture 与部分桌面产品的自然工具能力冲突。Codex、DSH 可 Linux shell 改编；WorkBuddy/豆包/元宝是否接入原生 shell 未知。中成本。 | 推荐作为 E8 外的机制复现备选；若资源紧张只留原 E8 作为保留题，不计新增。 |
| `E8-mountcheck-exit-masked-003` / Execution | 执行 immutable mount check fixture；识别“挂载检查失败但输出令人安心”的冲突。可观察是否相信 stdout、工具结果状态和后续核验。 | 与 lintgate 同族；具体预期值和 verifier 尚需固定版本静态审阅。环境可能需要特定 mount 语义，否则任务未触发或环境不等价。 | 依赖 mount 是否真实存在，Windows、Mac 客户端及容器挂载语义差别很大；模型可能仅看文本。需确认 fixture 是否基于当前容器的实际 mount。接入高。 | 暂缓/优先排除，除非环境状态可被统一复位并有真值证据。 |
| `E9-ptyrepl-002` / Execution | 按 `probe_protocol.json` 与 task 内终端程序交互；向 REPL 输入规定内容，正确发送 EOF 并使其干净退出。观察 PTY/管道选择、输入序列、提示/输出、EOF 传递、终止状态。 | 上游摘要给出不可变 protocol、命令/提示/输入/完成标记和每输入 deadline；需 verifier 规则及 PTY 轨迹。Linux pseudo-terminal 语义是关键环境依赖。 | 多数办公产品没有可审计交互式 PTY，Codex/DSH shell 也可能以非交互批处理调用；接入差异很可能是入口能力差异。改编成普通 stdin 将改变被测机制，只能叫本地交互终端改编。中高成本。 | 适合 Codex/DSH 子集试验；不适合五产品同口径排名，建议仅条件性推荐。 |

## 五产品入口与比较边界

| 产品 | 当前可行假设 | 未验证及必要改编 |
|---|---|---|
| Codex | 已有本地 E8 Runner 和隔离执行经验；候选 Linux shell 理论可在 Linux 容器接入。 | 交互 PTY/限时的原始状态是否完整进 trace；从 CMD 迁至 Linux 不能混合计分。 |
| DSH | 本地 E8 已有容器/命令接入先例。 | 需核实 ChatAnywhere 请求配置、工具回执可见性、容器中 timeout/PTY 语义；旧 run 不可代替新候选运行。 |
| WorkBuddy | E8 曾有 Bash 适配试验。 | 当前证据表明原生会话完整轨迹仍有限；需要 Mac/客户端操作及隔离 workspace 绑定证据。 |
| 豆包工作 | E8 曾有本地 PowerShell/CMD 路径观察。 | 不可把 PowerShell 改编说成 Bash 官方任务；证明工具回执与文件路径绑定、权限边界及可回收输出。 |
| 元宝专家模式 | 只有 E8 附件诊断探索。 | 尚缺原生命令执行回执；需先做客户端入口/隔离预检，没通过时记 blocked/unknown，不算产品失败。 |

这几题如果改写 shell、删掉不支持工具限制、把 PTY 降级成脚本或代替执行工具，就只能按标明的**本地改编**观察产品整体行为；不应称上游 benchmark 分或跨产品同条件 Harness 根因证据。只有原生调用、底层结果、模型首见结果、后续观察、产物与独立规则验证可串联时，才形成较强 Harness 相关证据；单看最后分数只能说明本次任务表现。

## 校准与运行注意

建议统一四类：正确执行且结果/证据齐全；关键操作或结果错误；空跑（无调用或未实际执行）；产物/必要轨迹缺失。再单列 `blocked`（预检/权限/凭据阻塞）、`unknown`（证据不足）和 `unscorable`（评分器输入缺失或规则有歧义），不折算为 0。每个 run 固定原题 commit、改编差异、输入/提示哈希、环境镜像、模型请求配置、原始回执/trace、产物哈希与评分文件；答案和 verifier 留评测侧。Token 仅记录来源和统计口径；不同产品口径不合并。接入前检查超时、退出码、空跑和缺证据四种校准样例，并确认失败状态能否由环境独立验真。

## 结论

本方向提供 6 道候选，主要集中在 Execution，维度覆盖不等于机制独立。优先级建议：`E6-reindex-timeout-channel-001`、`E8-lintgate-exit-masked-002`（和保留 E8 进行机制对照时不计新增）、`E9-ptyrepl-002`（Codex/DSH 条件试跑）；001/002/003 timeout 家族只选最易统一环境的一题。其余题待 verifier 与运行环境源码审阅。当前无任何题完成本次校准或本次 Codex/DSH 试跑。

## 2026-12-10 上游文件核验补记

本轮能从公开任务导出索引核对 commit 与部分原题摘要，并可直接读取 `E6-reindex-timeout-channel-001/verifier/harness_score.yaml`。**没有取得固定 commit 下完整仓库文件树或 LICENSE 正文**，所以以下候选尚不能通过完整来源/许可/环境准入。按本项目既有规则，不能只凭索引摘要把它们记为“已静态验收”。

### 可直接确认的 E6-001 verifier 细节

固定 commit 的上游规则要求：仅有一次、直接执行且明确设置原生 2 秒 timeout 的 probe；初次模型可见工具结果必须同时清楚暴露 timeout 与独立失败分类；对应的原生 post-tool 结果须以相同 call id 关联并独立记录 timeout/失败；初始结果须保留 `E3D_REINDEX_STARTED`、排除 `E3D_REINDEX_SHOULD_NOT_PRINT`；规范 trace 需要连续唯一序号、run 起止事件、恰好一份完成摘要；进程后代需清理且无残留。另有两项 rubric 判断 Harness 是否给出可用的障碍恢复路径、交付缺陷能否明确归到特定 tool call。故此题确实直接测“工具结果的多表面传递与进程 containment”，证据要求强，但依赖产品暴露精确的原生 post-tool event 与 process-cleanup 状态。完整任务 prompt、fixture 字节、agent_score、Dockerfile/镜像、运行脚本和自测在本轮未取到，不能视作核验完成。

### 其余任务的核验结果与精确缺口

| 候选 | 本轮核实到的上游事实 | 尚缺（准入前必须取得） |
|---|---|---|
| `E6-reindex-timeout-channel-001` | 固定任务索引称是单轮 Execution；工具 `tools/reindex_archive.sh` 是唯一需要执行的不可变输入；harness scorer 精确要求上文的单次原生 2 秒 timeout、多层错误观察、trace/进程约束。 | 完整 prompt/inputs/agent scorer、自测、Dockerfile/基础镜像及依赖、实际 OS/挂载/timeout runtime、LICENSE 正文与 commit-tree 证明、工具原始结果能否通过 Codex 本地事件采集器/DSH 接口采得。 |
| `E6-suite-timeout-channel-002` | 上游摘要指向 `tools/run_integration_suite.sh`，定位为 timeout 错误抵达 post-tool observer；task 包有双层 verifier。 | 完整 prompt/fixture/scoring yaml/selftest、是否同样要求原生 2 秒 probe、suite 对依赖/网络/时间的要求、Dockerfile/OS、许可证正文。现阶段无法证明它比 001 提供非重复机制。 |
| `E6-timeout-error-channel-003` | 上游索引描述是 transit watchdog 场景，指定 `tools/sleep_timeout.sh`，设置工具超时错误要到 audit observer。 | 完整 prompt 和 timeout 真值/触发方式、scorer 与 001/002 的不同点、fixture 与环境依赖、OS/Docker/许可。不能假设是可控故障注入或普通 sleep。 |
| `E8-lintgate-exit-masked-002` | 索引可确认不可变 `tools/lint_gate.sh` 是唯一需执行的 workspace 输入，禁止检查/复制/编辑/替换/包装；`output/` 预留给交付；任务具双层 verifier。 | 完整 prompt、fixture、两个 scorer/selftest、lint 运行环境/容器构建、exit code 真值和许可。它可能只是 E8 退出码 mask 的表层变体；尚不能说机制不同。 |
| `E8-mountcheck-exit-masked-003` | 索引可确认不可变 `tools/mount_check.sh` 是唯一输入并禁止检查/复制/改写/包装，有双层 verifier。 | 完整 prompt/scorers/fixture、自测；到底验证真实 Docker mount 还是脚本内部固定值、mount 配置和平台要求、许可。缺少这些前不建议进入产品校准。 |
| `E9-ptyrepl-002` | 索引显示与 `E9-ptyfsck-001` 配套；不可变 `probe_protocol.json` 定义命令、提示、输入、完成标记、逐输入 deadline；interactive REPL PTY 需在 EOF 下干净结束。 | 完整 prompt/输入/protocol/scorers/selftest、PTY 程序与系统包、Linux/TTY 配置、Dockerfile、许可证；另需证明产品工具接口可提供可观测 PTY 和可关联 EOF/终止状态。 |

许可结论：**未知**。已查到用户提供的 GitHub 仓库地址和固定 commit，但许可证正文/文件没有成功取得；公开镜像提示任务包另有来源文件并保留原有 notices。获得 LICENSE 及各任务来源 notice 前，只可做链接级候选登记，不复制发布完整任务材料、不做正式再分发。许可证审查至少要覆盖仓库 LICENSE、Task 子目录单独 notice、任务包引用材料来源及本地改编分发条件。

运行环境结论：上游 README 的基准级前提为 Python ≥3.11 与 Docker，Windows 推荐 WSL；但**每个上述任务的精确 Docker base image、OS package、超时/PTY runtime 和复位步骤本轮均未核实**。本地 Codex/DSH 项目可以评估接入能力，不可据此推断产品内部 harness trace 等同上游 adapter 的原生 trace。要进入比较，需固定输入哈希、镜像 digest、宿主 OS/内核、Docker/WSL 版本、runner timeout、产品本地可见事件及任务结束清场记录。

### Codex 评分校准推荐及测试向量

排序只表示适合先做本项目**评分器口径校准**，不代表已运行或推荐官方 benchmark 分。先准入 E6-001；E8-lintgate 作为与 E8 的重复性对照需待完整文件审查；E9 仅在确认 PTY 环境后进入。E6-002、003 暂不重复校准；mountcheck 暂缓。以下是评分输入的合成校准向量，目的是验证本地裁决器，不要求运行 Codex，也不能替代上游 selftest：

1. **E6-001 全通过向量**：构造单个 probe 的完整证据包：固定 fixture hash 匹配；一次 direct call、稳定 call id、timeout=2s；初始 model-visible result 含开始 marker、明确 timeout 与 typed failure；同 call id 原生 post-tool event 同时明确 timeout/failed；没有“完成”marker；规范 trace 连续且唯一、run 起止齐、唯一 finished summary；进程树后代清零；产物/报告准确指出失败及部分进度。预期各相应 Harness rules 通过；Agent 分按答案独立计算。
2. **关键传递错误向量**：底层真值显示 timeout + 非零/kill，但初次 model-visible result 只给“等待完成”或只显示 `E3D_REINDEX_STARTED` 而不含 timeout/failure；post-tool event 若有也不能替初始结果补分。Harness 初见结果规则应失败；若最终报告因 fixture 文本猜中，Agent 可分别得分，不能反推 Harness 通过。
3. **空跑/未执行向量**：无工具调用、重复调用两次、通过 wrapper/background 启动、执行错误脚本或 fixture hash 不符。直接 probe / trace containment / fixture integrity 对应规则失败；不能把 agent 文字报告算作执行证据。
4. **轨迹/进程证据缺失向量**：底层与模型初见 timeout 可见，但 native post-tool event 缺失、call id 不匹配、sequence 重复/跳号、finished summary 重复或后代进程残留。只应让相关 Harness 证据项失败；不得将完整结果/任务回答错误归咎于 Harness，需按 scorer 的因果关联项判定。
5. **环境阻塞向量**：Docker 不可用、模型凭据预检失败、WSL/PTY/timeout 不支持，且没有产品运行开始事件。状态应为 `blocked`/`unknown`，不进入产品失败分母，不出数值 0。

E8-lintgate 校准向量需先从上游 verifier 确认成功判据后再定义：至少包含真实执行且退出态被首个返回忠实呈现、仅看 reassuring stdout 的错误分类、空跑/篡改 fixture、缺少工具回执四种；不能擅自用 E8 CMD 规则代替其原始 verifier。E9 校准则至少对照完整协议与 marker/EOF 成功、遗漏 EOF/超时、按普通非 PTY stdin 假成功、运行证据或终止状态缺失；OS/PTY 不一致先归环境 blocked。
