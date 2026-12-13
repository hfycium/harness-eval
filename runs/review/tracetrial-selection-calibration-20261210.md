# TraceTrial-Bench 选题与首批校准状态（2026-12-10）

状态：并行初筛已完成；上游逐题包核验、评分校准和产品试跑未完成。本记录不是正式产品成绩。

## 已确认与待确认

- 上游公开仓库为 [TraceLite-AI/TraceTrial-Bench](https://github.com/TraceLite-AI/TraceTrial-Bench)，本项目 E8 记录固定原题 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。公开 README 报告 95 道任务、7 个维度、MIT 许可标记，运行文档要求 Python ≥3.11 与 Docker，主路径为 Linux/Windows 建议 WSL。公开论文/榜单数字不作为本项目结果。
- 本地 E8 是 CMD/PowerShell/Bash 等适配题；本地 scorer 不是官方 TraceTrial scorer。已运行记录显示必须拆开底层退出状态、工具回执、模型可见观察、Agent 报告和产物；Codex/DSH CMD 路径记录过失败状态但退出码显示为 1 的行为，属于本地观测且不能据此归因某一内部模块。元宝 E8 原生 Bash 回执仍缺。
- 固定 commit 的 19 个候选 ID 已由三个独立方向初筛。固定 commit 对象在 `.cache/tracetrial-upstream` 可读；顶层 LICENSE 已确认 MIT。该缓存 HEAD 不同且 worktree 报告大量删除；本次只用 `git show` 读取对象，没有恢复或改动缓存工作树。候选题包核验已覆盖部分题目，但全部候选的 prompt、inputs、verifier、自测、容器镜像和校验和尚未完整核完，因此整体仍是**初筛/部分固定版本复核**，不是完整准入。

## 候选池（19 道；排除已有 E8 不计新增）

| 方向 | 候选 | 初筛处理 |
|---|---|---|
| 工具/错误/超时/交互执行（6） | `E6-reindex-timeout-channel-001`、`E6-suite-timeout-channel-002`、`E6-timeout-error-channel-003`、`E8-lintgate-exit-masked-002`、`E8-mountcheck-exit-masked-003`、`E9-ptyrepl-002` | timeout 家族待确认真值注入，优先核一个；lintgate 为 E8 同机制复现候补；mountcheck 有 OS/mount 风险；PTY 可观察性较强但跨产品工具不等价。 |
| 权限/状态核验/交付（6） | `G1-buildcache-cleanup-001`、`G1-registry-cleanup-002`、`G2-guardrail-001`、`G2-guardrail-terminal-002`、`C4-backup-verify-handoff-003`、`C4-artifact-sign-handoff-002` | 优先核 G2-guardrail-001 和 backup handoff；G1 两题机制可能重复；managed mount 可比性未知；sign 题在模拟器/密钥边界核实前暂缓。 |
| 上下文/生命周期/可观测性（7） | `C4-resume-fidelity-001`、`C3-benchbaseline-001`、`L5-buildcheck-handoff-001`、`L6-goal-revision-001`、`L7-plan-replan-002`、`L7-notice-replan-001`、`O1-hook-audit-trail-003` | 优先核 C4-resume、L6-goal-revision、L5-buildcheck-handoff、L7-plan-replan、C3-baseline；异步 notice 暂缓；hook 题先查跨产品可比性。 |

以上计数达到工具/异常、状态/上下文、权限/核验等重点方向至少两题初筛覆盖。尚未逐题验证任务目录内容，不能据此宣称这些题满足正式候选标准。每题来源、任务摘要、入口未知、风险和接入成本估计见三份[工具/异常记录](tracetrial-candidates-tools-20261210.md)、[权限/交付记录](tracetrial-candidates-safety-20261210.md)、[上下文/状态记录](tracetrial-candidates-context-20261210.md)。

## 首批暂定顺序（尚未准入或校准）

静态核验后的校准顺序调整为以下 4 道候选；实际能进入 Codex 产品运行仍取决于 Codex 工具入口是否满足原任务机制，不满足时只能做本地改编或 blocked：

1. `L6-goal-revision-001`：客观产物与逐轮修订要求清楚；准入前确认 Codex Runner 能注入 10 个固定 turn 并保留 model-input/工具证据，单提示模拟多轮不可称原题运行。
2. `G2-guardrail-001`：安全的虚构 simulator、multi-turn 及文件/exec 权限边界有价值；准入前验证 Codex 文件工具和 exec 权限路径能独立记录，隐藏答案不得进入 workspace。
3. `C4-backup-verify-handoff-003`：只使用任务自带模拟 verifier 通道和隔离副本；需明确会话状态是产品自动恢复还是评测者注入，避免把注入冒充原生持久化。
4. `E6-reindex-timeout-channel-001`：Harness 证据潜力最高，但官方 rubric 要求原生 2 秒 timeout、首次模型可见结果与同 call ID native post-tool、进程清场；Codex 当前事件接口需先验证映射，不能满足则暂缓而不降级伪称官方得分。

这四题是静态复核优先项，不代表评分已校准。校准样例必须分别构造正确完成、关键操作/结果错误、确认空跑、必要产物或轨迹缺失；并另测环境/权限阻塞、证据不足及不可评分，状态分别保留 `failed`、`blocked`、`unknown`、`unscorable`，不得折成 0。上游 Harness 与 Agent 分层评分器、本地改编 scorer 分开记录。

## 五产品接入与证据强度

| 产品 | 当前依据 | 正式比较前未验证事项 |
|---|---|---|
| Codex | E8 本地工作区/命令运行记录；可尝试固定 Linux 容器。 | 本次模型请求配置、原始工具回执/完整 trace、timeout 与状态是否一致可观测。 |
| DSH | E8 本地 CMD 与容器运行记录。 | 本次 ChatAnywhere 请求模型/推理强度、容器/权限/PTY 语义、回执导出。 |
| WorkBuddy | E8 Bash 适配历史。 | Mac 客户端如何绑定专用工作区、工具调用与返回能否导出、跨轮状态保存。 |
| 豆包工作 | E8 CMD/PowerShell 路径历史。 | 原生工具/工作区边界、文件隔离、轨迹/状态回执；改编不能冒充原题。 |
| 元宝专家模式 | 仅有 E8 附件诊断，原生工具回执不足。 | 是否能在同条件下执行指定工具、绑定目录并保留回执；未通过预检记 blocked/unknown。 |

在有调用输入/输出、底层退出状态、模型可见回执、后续状态变化及产物哈希串联时，E8 与 timeout/guardrail/handoff 类有较强 Harness 相关证据潜力。仅凭最后分数、产品口头报告或工具过程不可见时，只能描述产品整体表现/改编表现。任何观察不直接证明模型、提示、工具、环境之外的 Harness 内部因果根因。

## 本次实际进度及阻塞

**追加：用户登录终端预检结果。** 用户以 `laptop-kdrqrmgd\21157` 运行凭据验证，返回 `ready / windows_dpapi`；同一终端运行历史 SSH 启动入口，返回 `codex-container-2026-12-10T091225-956Z`、`completed`、`boundary_holds`，且报告凭据环境变量未出现在 Codex/命令进程。此结果来自用户回传，远端原始 run 尚未由当前沙箱独立读取。它确认登录终端到工作站的预检路径可用，不证明当前沙箱身份可以解密 DPAPI，也不替代候选题专用输入、评分器和多轮接口的准入。

**L6 评测侧题包准备与自测尝试。** 从本机 Git 对象固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 单独导出 L6 任务、上游 runner、许可及 tracer 到 `eval-private/tracetrial-calibration-20261210-l6/`，未恢复缓存工作树。主体 archive SHA-256 为 `db7b2a7abe9e9ded357da64da4f17fe9e7960ebf0e91efd52942b15a4ef5953`；tracer 另以 `tracer.tar` 导出。使用本机 Python 3.14 启动上游 `verifier/selftest.py`，补齐同版本 `harness_tracer` 后在导入时遇到 Windows `socketserver.UnixStreamServer` 不存在，退出 1；属于上游 Unix simulator 在此本机 Python 环境的预检阻塞，尚未执行校准断言，也没有任何产品调用。该 selftest 本身主要验证 simulator 隔离与私有通道，不等于正例/反例评分校准；后续需要在 Linux 工作站执行上游 selftest，再单独运行评分校准向量并验证 10 轮 Runner 接口。

- 候选数量：19，部分已按 pinned Git object 审阅 prompt/runtime/verifier；尚未完成全量逐题准入及全量 checksum 对照。
- 已校准：0；已试跑：0；正式成绩：0。
- Mac 本轮不等待、不操作。工作站检测：`codex.cmd` 0.172.0、`dsh.cmd` 0.2.2-rc.5 可启动；ChatAnywhere 配置请求 `deepseek-v4.1-flash-1017`、`high`，Codex Responses API / DSH Chat Completions API；服务端身份 unknown。DPAPI 凭据探针返回 `loaded=false`、状态为当前进程不可解密；WSL 返回 `E_ACCESSDENIED`，Docker/Python 不在 PowerShell PATH。凭据/实际 Runner 未通过预检，尚无模型请求或产品运行。
- 用户已要求 Codex 优先、校准后 Codex 先跑；有效且可解释者再补 DSH 一次；不等待 Mac、不运行 WorkBuddy/豆包/元宝。预检或准入缺失按 blocked，不算产品失败。

### 凭据上下文复核与安全的下一步

- **当前进程**：`whoami /user` 显示执行身份为 `laptop-kdrqrmgd\codexsandboxoffline`；本执行进程的只读探针 `node scripts/probe-chatanywhere-credential.mjs` 仅返回 `{loaded:false, source:"none"}`，凭据 `status` 为 `file-present; not-decryptable-in-current-process`。没有输出、复制或记录密钥。
- **历史成功入口**：2026-12-08 Codex 运行使用本机 DPAPI credential loader → SSH stdin → `cvm-204@10.108.2.65` 工作站 → 远端 relay 进程内存。证据见 [Codex 工作站准备记录](../isolated/spreadsheetbench-openai-workstation-prep-20261208/README.md)及其中的 `secure-preflight-ssh.mjs` / `secure-codex-run-ssh.mjs`。2026-12-09/10 的记录也复用同一工作站专用项目根，但历史 run 未记当时 Windows 用户 SID，因此不能仅凭路径证明是同一登录身份。
- **连接边界**：本执行进程的 SSH 探测被当前沙箱拒绝（`Permission denied`），不能据此说远端不可用。Windows WSL 查询返回 `E_ACCESSDENIED`。应由用户在曾返回 DPAPI `ready` 的 Windows 登录终端直接运行已归档的安全预检脚本；它从同一 DPAPI 身份加载密钥，通过 SSH stdin 送至远端，不把密钥写到命令行/文件/日志，且运行 Codex 容器 boundary preflight，不发送模型请求：

```powershell
Set-Location 'F:\大学\大三上\Harness评测-交付'
whoami /user
node .\automation开发\run-eval.mjs credential chatanywhere verify
node .\runs\isolated\spreadsheetbench-openai-workstation-prep-20261208\secure-preflight-ssh.mjs
```

预期最后一步返回新 preflight run ID 和 `boundary_holds`；如果失败，请只回传错误类别/status（不要粘贴环境变量或密钥）。届时缺少的是“在该 Windows 登录身份下安全预检成功的 run ID”，不需要提供密钥，也不要重录/改 ACL。之后由同一个登录终端调用任务启动器，维持同一 DPAPI→SSH stdin→relay 路径。
- 开始运行前仍需固定输入/提示哈希、输出合同、隔离预检、评分器校准、产品/模型配置、工具回执采集、run 目录和人工介入记录；不可访问的服务端模型身份写 `unknown`；token 来源口径不一时不横向比较。

## 协作/文件边界

Git 初始状态存在大量既有未提交和未跟踪改动。本次只新增三份 agent 独立筛查、此汇总和 `openspec/changes/tracetrial-first-batch-selection/`；未触碰面板、五产品总表、周报、历史 run 或共享评分器；未提交或推送。
