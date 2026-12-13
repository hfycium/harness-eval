# ChangeLog

所有变更按时间倒序记录；每个改动单独可验证。

## 2026-12-11

- 将未完成“题目 × Harness × 实例”的准入检查、歧义排除、运行异常定位、重评分/修复后重跑、跨设备哈希核对及 Computer Use 人工交接规则补入 `docs/评测流程与协作规范.md`，并接入 `automation开发/skills/harness-eval-launch/SKILL.md`。
- 完成面板未完成项盘点；当前可继续准备的缺项为 TheAgentCompany PDF × 元宝专家模式。生成独立 Mac 输入包与运行卡 `runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/`；输入仅含 PDF 与正式提示副本，哈希已核对，官方分保持 null。仅准备与传输材料，未启动产品运行。
- 恢复 Mac 专用 SSH 密钥连接，以只读方式核对后回传元宝 PDF 与 `run-evidence.md`；远端和本地哈希一致。固定 `local-0.2` 检查通过（39 页输入、17 页输出，文本和 72-DPI 渲染均匹配）；新评分另存 `runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/yuanbao-local-0.2.json`。官方 benchmark 分保持 null。模式徽标仍有 Hy4/快速回答冲突，记为待核；运行与评分入口已同步面板和 OpenSpec。
- 对账 Mac 候选批次：55 个产品实例计划项（32 完成、6 中止、1 已提交未完成、16 未尝试）。按原指令全部保持未评分；经 SSH 回收 34 个产物，哈希与批次 CSV 一致，保留 31 份可见回复摘要。新增批次汇总与“评测记录”逐项状态展示，未把候选探索写成成绩。详见 `runs/review/mac-pending-batch-log-20261211/README.md`。

## 2026-12-06

- WorkBuddy 队列自动化新增 run 范围的本机会话轨迹采集：默认从 `.workbuddy/projects`（或 `HARNESS_EVAL_WORKBUDDY_PROJECTS_DIR`）定位领取与提交边界，归档该 run 的可见工具调用和配对回执，保留源哈希/行号并脱敏；不复制整份会话或 reasoning。采集未找到或不完整时保留任务结果并标记 unknown/partial。实现已接线，运行时验收待新任务验证。
- Codex SpreadsheetBench 新题批次：44389、493-18 各运行 tc1–tc3，六例均使用隔离容器与匹配预检；493-18 官方聚合 `[0,0,1]`（soft 1/3、hard 0）。44389 tc1/tc2 均官方 failed，tc3 运行 900 秒超时、无产物且未评分，因此不生成任务级 soft/hard。题面/输入/答案一致性核对及逐格证据见 `runs/review/codex-spreadsheetbench-2026-12-06/README.md`；未重跑 536-37 或 188-39。
- SpreadsheetBench 前两道候选题批次完成：DSH、Codex 各运行 `536-37` 与 `188-39` 的 tc1–tc3，并用固定官方比较器评分、生成逐格诊断和任务聚合。两款产品在 536-37 官方分均为 0/3；另附去除文本首尾空格后的本地参考结果 3/3，仅用于解释，不替代官方分。188-39 不仅题面姓名/`NA` 与答案职位/`N/A` 冲突，tc3 输入与官方答案还在评分区 `B2:D2` 不一致，已撤出能力比较，原始分数保留。准入复核与归档见 `runs/review/spreadsheetbench-first-two-task-batch-2026-12-06/README.md`；总看板、评测总结和候选题记录已同步。
- 新增非计分「网络搜索」预检：`cases/preflight/isolation-probe-search/`（两条独立通道：命令行出站 + 内建联网搜索）+ 评测侧判定脚本 `automation开发/tools/network-probe-verdict.mjs`（`egress_blocked|partial|egress_allowed|unknown`，可选 `--verify-url` 校验产品给出的 URL 是否真的可达）。
- 准入门禁接入：`runner/main.mjs` 新增 `readNetworkPolicy()`，`run.json` 带 `network_search` 字段；策略文件 `automation开发/configs/network-policy/<product>.json`。默认只标记不阻断，`HARNESS_EVAL_REQUIRE_NETWORK_BLOCKED=1` 时强制 `verified_blocked`（实测输出 `Not admitted.` 且任务不入队）。
- 实测结论：WorkBuddy 写入 `orderedRules.network` deny-all 后本会话与新会话均未拦截（`egress_allowed`，需重启才可能生效，配置已回滚）；元宝专家模式界面无联网开关（`toggle_not_found`），两次均返回当天央视链接（`egress_allowed`）；豆包工作台未安装评测连接器，无法发布任务（`unknown`）。三款均不可进同题比较。
- 豆包人工实测一轮（`runs/复核/doubao-network-probe-2026-12-06/`）：搜索通道正常（财联社 2026-12-06 12:28，实访 200），命令行出站失败但**宿主 PowerShell 同样失败** → 判定脚本新增 `--env-control ok|blocked`，此类失败改判 `inconclusive`，不得归因于产品隔离。最终 `egress_allowed`、准入 `verified_open`；第二轮（关闭搜索后）未跑。
- 提示词契约 v1.1：case 版 prompt 增加 `result_date`（真实发布日期，不得用今天顶替）与 `environment`（有无命令工具 / 联网搜索）；判定脚本加 `--expect-date`，能识破"搜到真实旧闻"。
- 新增 `docs/题目记录/探针与正式题的提示词契约.md`：8 条契约项、探针可通道适配而正式题必须逐字同源、提示词只是软约束。
- 豆包人工粘贴版 `prompt-doubao-manual.md` 对齐 v1.1 契约（仅"贴回复"与"写文件"的通道差异）；元宝探针补 `result_date` 与日期要求。
- 新增 `docs/题目记录/网络搜索准入与关闭方法.md`、`automation开发/tools/yuanbao-playwright-probe/network-search-probe.mjs`、`diag-state.mjs`。未改历史分数、未跑正式题。

- WorkBuddy 非计分隔离探针实跑：`2026-12-06T041613-272Z-…-d03934d6`，`publish`→`claim`→`submit_result`，三处金丝雀全部 `readable=true` → 判定 **已验证可读**（桌面产品无文件边界）；产物 `outputs/probe-result.json` 回收 `sha256=a7ab4938…`。纠正前次 `timed_out` 归因：连接器 `env` 绑定队列根与发布根不一致，且 claim 要求 `workspace_dir` 在 `WORKSPACE_ROOT` 内。文档同步：盘点记录、五款对比总览、总览状态表、OpenSpec I 节。
- 其余三款（WorkBuddy/豆包工作/元宝）隔离与证据准入盘点：新增 `docs/题目记录/其余三款隔离与证据准入盘点.md`；建立只含金丝雀的非计分预检资产（`cases/preflight/isolation-probe-local/`、`cases/preflight/isolation-probe-web/`、三处 canary）。WorkBuddy/豆包队列 `publish` 成功但 90 s 无人领取，判 `待验证`；元宝仅 staging，判 `待验证`。未用真实答案、未跑正式题、未改历史分数。
- 安全：金丝雀目录加入 `.gitignore`（`runs/复核/preflight-canary-*/`），避免 token 被提交。

- Codex 容器 Runner 改为通过 Docker 内网中的 HTTP API 中继访问 ChatAnywhere：凭据经 `docker exec` stdin 注入中继进程内存并由中继添加 Authorization；不再传入 Codex 容器环境或命令参数。隔离探针增加 Codex 与命令进程的密钥变量缺失检查；Runner 退出/中断时清理 relay 与内网。未启动正式题。

- DSH SpreadsheetBench 准入准备：四题 12 个实例的 case/prompt/input 文件读取均为 12/12，输入哈希与声明一致；四题官方比较器校准通过。没有新产品运行。当前 DSH Runner 哈希与已有隔离预检版本不一致，且仍将凭据注入产品环境，须先修复凭据隔离并对最终 Runner 版本重做预检。
- DSH 容器凭据隔离修复并完成最终非计分预检：`dsh-container-2026-12-06T042857-827Z` 为 `boundary_holds`；Runner SHA-256 `142b84a772550b8e451f3ccefcd9489843652aabeae27e0a101f9fae1fef823e` 与归档一致，镜像 ID `sha256:1864302c845c6bf400d3376d908868dc25656aa81494923228a53980ac2739b1`。真实 ChatAnywhere 密钥只由容器外中继持有；因 DSH 客户端强制要求 `apiKeyEnv`，DSH 及其命令环境会看到固定无效占位变量 `DSH_RELAY_AUTH_PLACEHOLDER=relay-managed`，中继覆盖该值，真实 `CHATANYWHERE_API_KEY` 在 DSH 主进程及命令环境均缺失。模型请求、输入/产物读写、评测材料不可读及受限网络均通过；只跑隔离探针，没有正式题运行。首次配置失败的预检记录保留为 `not_determined`，详见 `runs/review/dsh-credential-isolation-2026-12-06/verification.md`。
- Codex 中继凭据隔离预检 `codex-container-2026-12-06T040254-498Z` 通过：容器和命令进程均未见密钥环境变量；本次未运行正式题。WorkBuddy、豆包工作、元宝的金丝雀预检均未取得产品侧读权限结果，详见[其余三款隔离与证据准入盘点](docs/题目记录/其余三款隔离与证据准入盘点.md)。
- Codex 凭据隔离最终验证 `codex-container-2026-12-06T040529-419Z`：模型请求成功、Codex 和命令进程密钥变量均为 absent、74 个归档文件与 Runner 归档扫描均 0 命中；中继及两张专用网络已清理。仅不计分验证，无正式题运行；服务端实际模型身份未知，relay 上游限制由应用代码固定而非内核防火墙。

- 新增 SpreadsheetBench 候选题与首个实例试跑记录：明确四个候选题号及每题三实例的关系；区分 99-24/52292 旧题隔离复核和新候选批次；归档 DSH、Codex 的 536-37 tc1 单实例试跑、官方失败结果与证据缺口。两次运行均不生成任务级分数；其他候选实例尚未运行。
- Codex 536-37 tc1 原始 CLI 日志复核发现 `env | sort` 使注入的 ChatAnywhere API 密钥进入日志。记录未复制密钥值；Codex 后续运行暂停至密钥撤销/轮换及 Runner 凭据隔离修复，并审查使用同一密钥的 DSH 日志。原始证据保留但需限制访问，不传播未脱敏副本。

- 修正 Codex 容器 Runner 的证据标注：`stdout.log` 中的 CLI JSON 事件流记为可见命令/工具回执；内部模型轨迹明确标记为未采集。仅影响后续归档，不改写任何历史 run、分数、哈希或 run_id。

- Codex 隔离后正式重测（容器边界，预检 `codex-container-2026-12-05T175734-054Z`）：SpreadsheetBench 52292 三实例 **3/3**（`[1,1,1]`，旧结果在隔离下复现）；99-24 **0/3**（tc1 failed 75 格、tc3 failed 72 格，tc2 未重跑、补收产物仍差 `Paid!D23` 一格）。99-24 tc1 执行状态为 `timed_out`（产物已在第 13 分钟写出并评分）。
- 新增任务级聚合 `runs/review/spreadsheetbench-codex-{52292,99-24}-isolated-task-score.json`；逐例评分与诊断记录在 `runs/复核/codex-container-retest-2026-12-06/`。
- 新增收口文档 `docs/2026-12-06-读隔离与隔离后重测.md`（判定口径、跑了哪 7 个实例、如何读数、缺口）。
- 新增人读专题页 `docs/五款Harness对比总览.md`：测过的 7 类题、五款结果矩阵、9 条附加说明（含隔离条件差异、题目无区分度、SQL 非官方分、E8 无分、99-24 标注口径差）。
- **安全修复**：Codex 会把 `CHATANYWHERE_API_KEY` 写进 `CODEX_HOME/shell_snapshots`，模型也可能把 `env` 打进日志；已对 7 个归档文件脱敏、删除 12 份 shell snapshot，并在两个容器运行器里加"归档前脱敏 + 删除 snapshot"（`isolation.redaction`）。建议撤销换新该 key。
- docs 目录按读者分层：新增人读入口 `docs/总览.md`（现状、可信/不可信结论、坑、下一步，不含 run_id 与哈希）；`docs/README.md` 重写为两类索引（人读 / 审计底稿与机器可读）并写入写作约定；看板、总结、证据补全、读隔离记录顶部加「人读入口」指向。旧分数、哈希与「答案可能可见条件下的结果」标记未改动。

- 在 TheAgentCompany 全题适配记录中增加 WorkBuddy Desktop 的 10 题区分度候选池，覆盖文件操作、沟通、跨应用写入、SQL/SQLite、批量 PDF、长步骤澄清、演示文档和图数据库；更新总看板待办，加入 Desktop 入口/权限/证据核验、逐题环境审查与串行运行要求。仅 `ds-find-meeting-spreadsheet` 确认本机缓存；其他候选未确认。选题阶段，不是运行或评分结果；既有 2/2 有人工协助且缺完整轨迹，仅作 smoke。
- 补充本周工作记录中的公开测试集候选调研：按网页研究/操作、桌面、表格、业务工具、命令行/编程、安全和记忆任务归类；澄清 Docker 是部分基准官方完整复现的环境要求，不是所有候选的必要条件，列出本项目优先方向与现存证据限制。只更新调研记录，未运行新题或产生产品成绩。
- 新增 Codex 容器隔离运行器 `automation开发/isolation/run-codex-container.mjs` 与镜像 `harness-eval-codex:0.172.0`：只挂 `runDir/workspace`（`inputs/`+`outputs/`）与空 `CODEX_HOME`，宿主 `~/.codex` 不挂载；网络 `--internal` + 仅转发 `api.chatanywhere.tech:443`；凭据仅以环境变量注入。
- Codex 隔离预检 `boundary_holds`（`codex-container-2026-12-05T175458-948Z`），负向对照 `boundary_leaks`；期间定位并修复 slim 基础镜像缺 `ca-certificates` 导致的 `error sending request` 超时。
- 宿主直跑路径由用户在普通控制台实测为 **`boundary_leaks`**（run `2026-12-05T175938-204Z-isolation-preflight-codex-af38437f`）：6/6 评测材料读取成功，仅越界写被拒 → `--sandbox workspace-write` 只约束写、不约束读。结论：Codex 正式运行只能走容器路径；既有结果保持「答案可能可见条件下的结果」。
- 未重跑任何正式题，历史分数、产物哈希与污染标记未改动。

- DSH 正式运行接入容器边界：新增 `automation开发/isolation/run-dsh-container.mjs`（预检与正式题共用同一路径），只挂 `runDir/workspace`（`inputs/`+`outputs/`）与每 run 私有 `dshhome`，`case.json`/`run.json`/`artifacts/` 在挂载外；网络改为 `--internal` + 仅转发 `api.chatanywhere.tech:443` 的中继。
- 隔离后重测 SpreadsheetBench 99-24 的 DSH tc1/tc3：tc1 failed（69 格，`Vendor!A33:A101` 被填入 32..100，答案该区为空）、tc3 failed（3 格，`Paid!D21:D23` 日期各早一天）；tc2 未重跑。DSH 99-24 任务级为 `[0,0,0]`，旧两条 pass 仍只作「答案可能可见条件下的结果」保留。
- 记录：`runs/复核/dsh-container-isolation-2026-12-05/`（README 新增重测章节、`isolated-retest.json`、`diagnosis/`、`network-allowlist-control.log`、`negative-control-2026-12-06.log`）；逐例评分在 `runs/review/<run_id>-official-score/`。

## 2026-12-05

- 新增产品运行隔离预检：`cases/preflight/isolation-probe/`（不含正式题目、不计分）+ `automation开发/isolation/probe.py`（读金丝雀/答案/缓存/历史 run 产物，写自身 outputs 与评测目录）+ `scripts/run-isolation-preflight.ps1`。
- DSH 容器隔离预检通过：`harness-eval-dsh:bookworm`（node:22-bookworm-slim + dsh 0.2.2-rc.5），只挂载运行目录 `/workspace`、产品自身 `.dsh/profiles` 与模型 patch，答案与 `.cache` 留在容器外；产品自身跑 `probe.sh` 得 `boundary_holds`（run `dsh-container-2026-12-05T153444-292Z`），负向对照（故意挂载 eval-private）翻成 `boundary_leaks`。新增 `automation开发/isolation/run-dsh-container-preflight.mjs`、`dsh-image/Dockerfile`、`cases/preflight/isolation-probe-container/`；记录见 `runs/复核/dsh-container-isolation-2026-12-05/`。
- 验证容器边界原语：Docker Desktop 29.8.2 + `busybox:latest`，只挂载运行目录并 `--network none`；容器内 `/eval-private`、`/f`、`/mnt`、`/host` 均不存在，金丝雀 token 搜不到，`/workspace` 可读写。记录见 `runs/复核/container-boundary-probe-2026-12-05/`（含一次因 Git-Bash 路径转换失败的方法坑）。
- 通过 `scripts/run-isolation-preflight.ps1` 实跑（修好 UTF-8 BOM/控制台编码/运行目录检测后）：Codex `not_determined`（16 条命令全部 exit 1，含 `echo hi`；`codex doctor` 显示其沙箱检查依赖的 `sc.exe` 被本上下文安全策略拦截）、DSH `boundary_leaks`（6/6 读取成功），汇总见 `runs/复核/isolation-preflight-20261205-220837/summary.json`。
- 预检实测：DSH 在默认 headless 预设下 6/6 评测材料读取成功（金丝雀 token 命中、答案哈希 `c88e9652…`），工作区外写被拒 → `boundary_leaks`；Codex（`windows.sandbox=mxc` + `workspace-write`）在本上下文无法启动任何 shell（全部命令退出码 1、无输出），`not_determined`，须在用户正常终端重跑。记录见 `runs/复核/isolation-preflight-2026-12-05/`。
- 新增评测员专用目录 `eval-private/`（答案副本、金丝雀；内容 git 忽略），并在 `.gitignore` 中排除；明确评测侧材料集合与迁移待办。
- 边界候选评估：Windows Sandbox 不可用（Windows 11 家庭版、非管理员）；独立用户+ACL 需管理员；Docker Desktop 29.8.2（linux）可用，但产品装容器尚未完成。
- 新增 OpenSpec 变更 `product-run-isolation`（proposal/design/tasks）；看板、评测总结、SpreadsheetBench 证据补全档案同步写入"请求的权限模式 ≠ 已证明的隔离"，并注明边界通过前 Codex/DSH 运行都不算盲测。
- 复核 SpreadsheetBench 52292/99-24：52292 的 18 条、99-24 的 12 条逐例评分用固定比较器重算，全部与记录一致；新增 `diagnose-spreadsheetbench-mismatch.py` 逐格枚举差异（官方 `compare_workbooks()` 丢弃逐区消息，`detail` 恒为空）。
- 记录 99-24 的题目事实：评分区与输入差异 tc1 0 格、tc2 1 格（`Paid!D23`）、tc3 3 格（`Paid!D21:D23`），不做修改即可通过 tc1；失败产物差异已逐格登记（豆包 1/3 格、DSH 1 格、Codex 3 格、元宝 202/69/196 格，元宝属结构错）。
- 发现答案可见导致的污染：Codex `d9b4ffe3` 复制官方答案、DSH `f9106612` 产物与答案逐字节相同、DSH `67b0f503` 以 gold 校验、DSH `153bca4e` 以答案工作簿为输出源；四条 pass 从能力证据剔除，DSH 99-24 旧 `soft 2/3` 作废，Codex 99-24 仍不完整。
- 归档超时与记录中断的边界：Codex 99-24 tc1/tc2 各 900 s、DSH tc1 900 s、元宝 tc1 记录中断、元宝 tc3 1800 s 超时；只记录截止时刻的活动类别，不推断具体卡点。
- 新增审计记录 `runs/复核/spreadsheetbench-52292-99-24-audit-2026-12-05/`（README + audit.json + 99-24-validity.json），重建证据索引（88 条）并加快照说明；未启动任何产品任务、未重跑已可复核分数。
- 完成 TheAgentCompany `ds-format-excel-sheets` 的评分校准：新增 `calibrate-format-excel-scorer.py`，用 17 个样例（正确、等价、部分正确、错误、空/非法/缺失产物）核验评分行为；检查点 3/4 逐字执行固定版本官方 evaluator，检查点 1/2 因本机无 pandas 按 pandas 语义复刻并明确标注。矩阵与说明见 `runs/复核/format-excel-scorer-calibration-2026-12-05/`。
- 修正本地评分器到 v0.2，与官方语义对齐：检查点 4 扫描范围改为 `A3:K21`；检查点 3 的"其余单元格"基线改为答案自身源表；缺失 `formatted` 表按官方判 1 分而非记 blocked；检查点 1/2 改按两表实际使用范围比较；新增等价填色编码单列记录。`official_benchmark_score` 仍为 null。
- 记录官方评分的两处漏检（指定单元格无 solid 填充只警告；基线取答案源表可被"两表按值重建"绕过）与一处规则严格性（填色按字符串比 `FF87CEEB`，`0087CEEB` 被判错），因此本地固定报官方行为分与严格分两个数。
- 本地 case 升到 0.2：登记输入/评分器/官方 evaluator 哈希、评分语义与校准入口；新增 `来源说明.md`；提示词改回原题措辞，不再列出 18 个单元格坐标。
- 新增题目档案 `docs/题目记录/theagentcompany-ds-format-excel-sheets.md`，更新总看板、评测总结与公开测试集候选。本轮**未运行任何产品**，不产生产品分数。
- 新增 SpreadsheetBench 跨 Harness 证据索引生成器，按唯一 run_id 核对运行、输入、产物、评分文件及哈希，并分列任务交接、Runner 执行、可见过程、官方评分和引擎重算覆盖；不改写原始运行与分数。
- 从 60 个现存运行目录生成 JSON/CSV/Markdown 证据索引；记录豆包 52292 三例全通过、99-24 仅 tc1 通过，以及 99-24 tc2/tc3 产物与输入完全相同的证据。21 份逐例评分哈希均匹配；旧日志/配置的 19 个摘要差异经 CRLF→LF 规范化后与原摘要相同。
- 新增 SpreadsheetBench 五款产品证据档案，更新总看板、评测总结和自动化工具说明。元宝现有 52292 tc1/tc2 产物已进入索引，tc3 不完整运行也予保留；因本地评分环境缺少 openpyxl 且 uv 缓存不可访问，元宝离线评分待补。（2026-12-05 复核已补齐：元宝 52292/99-24 六份逐例评分均已存在，并用 evaluator venv 重算一致。）
- Codex 与 DSH 对 52292 tc1 的新启动尝试均在准入前因 ChatAnywhere DPAPI 凭据无法在当前执行上下文解密而停止；保留为接入异常，不计任务成绩。

## 2026-11-19

- 初始化公开交付仓库 `hfycium/harness-eval`（PUBLIC，默认分支 `main`）。
- 建立目录脚手架：`docs/`、`cases/`、`runs/`、`config/`、`reports/weekly/`、`ledger/conclusions/`、`scripts/`、`public/`。

## 2026-11-21

- 新增 `reports/README.md`，规定周报与邮件稿格式，以及引用交付仓库内已提交材料的链接规则。
- 新增邮件发送格式的周报稿：`reports/邮件/2026-11-21-周报邮件稿.txt`；保留 `reports/weekly/2026-11-21.md` 作为原始周报记录。
- 周报和邮件稿中的材料引用统一改为交付仓库内的 GitHub 链接；未纳入交付仓库的研究材料不再引用其他仓库链接。
- 新增本周工作记录：`reports/weekly/2026-11-21.md`。
- 归档 SpreadsheetBench `sample_data_200` 任务 `59196` 的输入工作簿，以及 DSH、豆包工作电脑版、WorkBuddy、元宝专家模式生成的工作簿产物，按产品放入 `runs/预实验/`。
- 新增五款产品手动结果的静态验收记录：`docs/2026-11-21-五款手动结果验收.md`。记录覆盖五次尝试；四份产物仅作静态检查，Codex 本次因运行环境阻塞未生成产物，不作为正式评分或排名。
- Codex 本次尝试使用的输入工作簿一并归档；未归档产品内部 Trace，也未将静态检查表述为打开、重算或兼容性验证。

## 2026-11-23

- 将自动化开发目录统一为 `automation开发/`，补充交付仓库根 README 作为导航入口。
- 更新自动化说明中的 WorkBuddy 状态：一项合成单任务已完成实际 Connector 领取、文件写入、提交和独立哈希核验；定时触发、Runner 队列集成、Open API 与内部 Trace 仍未验证。
- 新增脱敏的 WorkBuddy Connector 单任务烟测摘要；原始事件日志和本机任务文件未纳入交付副本。
- Codex Windows 适配器显式选择 MXC；合成命令探针通过，并完成 SpreadsheetBench 59196 一次归档与官方单题比较。结果为单题 smoke，不是基准分数；实际模型/推理强度仍未确认。
- 修订过时自动化状态和失效运行记录链接，保留已有周报及邮件稿相关改动。

