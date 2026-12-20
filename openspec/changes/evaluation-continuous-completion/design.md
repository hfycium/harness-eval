# 设计：持续推进和验收门禁

## 权威数据来源

避免把同一事实复制到新总表。检查器输入是 work-item sidecar，只引用来源：

- `runs/review/**/run-allowlist.json`：本批获准执行矩阵；空 allowlist 表示不得因矩阵缺格启动任务。
- 现有 `preparation-queue.json` 或题目准备档案：包准备及阻塞依据。
- `cases/**/manifest.json`、run 归档、评分 JSON、诚信登记和归因/复核记录：题目、输入、运行、产物、分数与证据的权威事实。
- `docs/评测协调状态.md`：人类调度入口，链接到 active sidecar 和原始事实，不复制逐 run 数据。

Sidecar 只记录派工身份与工作流投影：task/case 版本、Harness/实例、负责人、阶段、下一动作、阻塞和处理尝试、证据引用、评分/诚信/归因/面板/验收状态，以及当前有效 run 引用。`attempts` 将 historical、superseded 与 current 有效 run 分开；score 数值留在评分文件，不在 sidecar 重写。

## 推进顺序

检查器是纯读决策器：不执行 next action、不写状态。对每条记录按下列优先级只返回一个下一步：

1. 题面/答案/比较器存在实质歧义 → 排除当前版本、保留历史，并待主对话验收。
2. 有确认作弊证据 → 保留 raw score，报告调整 0，记录完整诚信证据；仅官方明文要求真人或主对话指定未决重大争议时等待真人裁决。
3. 未准备 → 准备题包、输入、评分器或环境；包齐后继续准入。
4. 待准入 → 核验合同、答案来源、校准、运行 allowlist 和条件。
5. 未运行 → 检查已冻结 allowlist/权限；准备并传输必要材料，核 hash 后运行。
6. 已运行未回收 → 回收产物/证据；身份不明则先关联核验。
7. 已回收但失效/损坏 → 区分传输、产品交付和评分解析；修复回收用同一 run，产物合同无效则按准入规则复测或判产品失败。
8. 有效产物未评分 → 固定 scorer 已校准则本机评分；否则先校准。
9. scorer 错误 → 版本化修复并校准，对同一有效产物重评，旧分另存。
10. 运行环境/传输/采集失败 → 保留旧尝试，定位和修复后新 run；产品自身有效失败不走此分支。
11. 评分完成 → 归因 → 适用的机器/独立 AI 复核与原始证据交叉验证 → 面板同步 → 主对话验收；真人复核仅按官方明文要求或主对话对未决重大争议的指定触发。

状态存在多个问题时，先处理优先级最高且解锁后续的动作；每次动作后重算。未知/缺失不得映射为 0。runner 自动回收失败与产品执行结果分离。

## 停止与继续

- work item 仅在主对话验收，或在证据充分的排除记录完成同步并获验收时记为 completed。
- 执行对话的 `submitted` 始终为待验收，不能自行关闭任务。
- 权限/设备/凭据/用户决策阻塞可让该 item 暂停，但必须保存已尝试方案、错误证据、精确请求和可独立开展项。
- 同一修复方向最多执行两次有证据的合理尝试；若仍失败，标需用户/管理员或决定，不重复无效尝试。产品有效内容失败不计为“合理修复重试”。
- 批次只有在所有 item 已验收/已排除，或剩余 item 均有明确外部阻塞且不存在其他独立可推进项时才可暂停。若仍有独立动作，必须继续。
- 检查器输出 `continue_required`、`blocked_for_user`、`complete` 三种批次判定和每项 next action；仅由明确输入状态决定，不执行外部操作。

## 设备路由

Codex/DSH 的产品运行、隔离和凭据必须在工作站实际核查；Mac 产品运行按准入记录使用 Computer Use。评测侧本机负责调度、材料准备、回收核验、评分、归因和面板同步。本机能力探测不能替代执行端检查。评分不在执行端发生。

## 离线回放

`automation开发/workflow/advance-work-items.test.mjs` 用现有历史案例的证据路径构造脱敏状态输入，不解析或修改历史事实。测试校验链接存在、必填状态合法、next action 符合流程，并验证批次在部分阻塞时继续独立项。

## 新实验生命周期与兼容性

项目阶段 S0–S9 的唯一说明放在 `docs/评测流程与协作规范.md`。`experiment_lifecycle` 是批次实验门禁的 work-item 投影；`current_stage` 仍表示单个实例的操作进度，两者分开。新实验必须提供 lifecycle 区块，旧 sidecar 不需回填，且不因 schema 增补而重跑历史任务。

Lifecycle 区块记录：run_class（pilot/exploratory/formal/diagnostic）、当前 S 阶段、S0–S9 每个 gate 状态及理由/负责人/下一步/证据、正式批准标记与批准证据和 allowlist 引用、数据采集合同（必需字段、可选字段、逐产品逐字段的 `available`/`partial`/`unavailable`/`unknown` 采集能力、缺失对结论影响）、九步传输/回收状态及负责人/下一步/证据。正式准入不得把不可用或未知的必需采集字段当作可用。检查器仍只读：校验十阶段完整性和顺序、not_applicable 解释、S7 主对话批准及其证据引用、正式 allowlist、执行类别的最低前置阶段，以及传输步骤不得跳过前置步骤；输出问题和下一动作，不写 sidecar、不启动产品、不代替批准。对缺少 lifecycle 区块的旧记录保留既有检查行为。

## 最终容器执行合同

隔离 preflight 与 task-level execution preflight 分开执行并分别记录。Runner 在复制/哈希核验输入后，将 case 的 `execution_contract` 规范化；缺省时只检查 Runner 通用合同（cwd、inputs/outputs、Runner 必需命令、已声明挂载）。合同可按需列出相对工作区文件及 `readable`/`writable`/`executable`、输出目录、解释器和版本参数、工具、容器 mount 目标/ro-rw 模式及显式参数数组形式的合成探针。所有路径必须防止逃逸 workspace。检查在最终容器 shell 中、产品 CLI 启动前以实际运行用户执行；必要目录进行真实临时写入/删除，文件检查类型、stat mode 与 `test -r/-w/-x`，mount 依据 `/proc/self/mountinfo` 核验。失败错误编码到独立 stderr 标记并保存在 run 记录。预检不自动 chmod；要修权限必须通过新题包/输入版本，只对显式声明的文件限定修复后重算哈希。旧 run 不迁移或重跑。

合同驱动的 smoke probe 只能调用合成且无外部副作用的检查；不允许在预检中重复真实产品业务任务。真实工具的业务语义和任务状态变更，需另行通过产品级 S4 canary/准入授权验证。执行合同成功也只证明该 Runner 容器时刻的文件与工具条件，不证明模型实际调用成功。

## Mac GUI 黑盒探索性准入 — 2026-12-19

依据主对话本轮决定，GUI 探索的 S4 区分必要操作条件和内部可观测性缺口。必要条件为独立空白会话、冻结输入/消息无改动、无评测私有材料暴露、无实际未授权读取证据、适用合成 canary、公开交互/最终产物可保存回收、逐项有效授权和 D13 唯一身份。侧栏历史可见、内部请求/工具轨迹、服务端模型身份、精确 token 不再作为单独的探索阻塞；其值记 unknown/unavailable，并限制机制结论。此降级只适用于黑盒探索，不构成正式准入或隔离证明。

执行编排采用“一次 Mac 提示 + 一次管理端 D13 批次响应”：Mac Codex 先按产品用最少无敏感交互完成 canary 与产物回收检查，不打开/读取候选题包、不提交候选提示；向 Worker1 一次性返回通过产品及其 arm、失败证据与回收路径。真实候选 arm 本身提供多轮交互观察，不再额外重复多轮 canary。Worker1 只对通过产品的已授权未运行 arm 核验账本后集中 claim，并一次性回传正式 run IDs；Mac Codex 随即按该响应执行通过 arm。若 D13 服务拒绝或发现重复/非终态 claim，受影响 arm 停止并报告，不本地生成 ID。产品级失败不阻塞其余产品。

GUI message fidelity is checked at both sides of dispatch: freeze source text and UTF-8 hash, paste, read back the complete composer, send through the visible control, then compare the sent bubble. A mismatch is an execution-integrity fault and stops that arm. Product UI remains the sole product execution interface. Once a product has explicitly exposed an artifact's absolute path, the management side may use the project SSH/SCP route for exact-path read-only verification and recovery; it does not use SSH to control the product or search unrelated files. This keeps product execution evidence separate from management custody evidence.

## 回滚

移除新增 schema、只读检查器、测试夹具和 OpenSpec change，并恢复现有三个流程入口的前一版本。不会涉及评测结果、面板、Runner 或历史归档。
## 记录页存量对账的范围细化 — 2026-12-13

本轮只把可追溯的既有 `run/score/artifact` 事实补进评测记录页的数据源。数据行必须保留单例范围、候选/排除属性、raw 状态、report 未知值、回收/执行异常及证据路径；不得合成任务分或排名。Mac 的手动批次用运行日志派生关联键时要注明不是产品原生 run ID；未提交、停止、未完成和未评分不得转换成失败或 0。

允许变更限于 `dashboard/data.js` 中评测记录所消费的运行数据，以及 `dashboard/records.js` 已有数据绑定（如仅为链接所需）；本轮不改后者。不得改评测记录组件、路由、布局、样式或交互，也不得改总览、workflow catalog、Runner、Adapter、Connector、评分器、输入/提示、原始运行或历史评分。回滚时只移除本次新增的记录行与本节任务标记；不得清理共享工作区中的其他改动。

## 四题处理决定

- 115-31：当前题面/答案语义冲突，排除当前版本。历史 Codex 分和豆包 raw failed 保留在各自版本；report 口径 unknown，不追溯修改。
- 160-6：候选探索，不合成正式分；补齐既有 DSH、Mac WorkBuddy/元宝记录，WorkBuddy tc3 保持已停止且无分。
- 239-25：已移出核心，不补跑缺格；记录 DSH 未纳入批次、Mac 停止/待完成状态，保留有效单例分。
- 269-43：五产品各三例已有 official single-case pass；仍是候选，`benchmark_score=null`，不排名。元宝模式冲突与诚信未验证并列保留。

## 记录页重复行修复的范围补充 — 2026-12-13

用户反馈记录页出现重复题卡、重复的产品×实例历史状态以及“已有官方单例分却显示未评分”的误读。为修复这些展示问题，本次范围在上述数据同步之外，有限扩展到 `dashboard/records.js` 的题号分组、同批次运行去重和状态文案；`dashboard/records.html` 只递增静态资源版本，避免缓存旧脚本。记录页不改组件结构、路由、布局或样式，也不改评测数据模型、评分逻辑、原始运行和历史分。相同题目、Harness、实例且可关联同一批次记录的重复展示合并；不同历史 run 仍分别保留。官方单例原始通过与未生成任务级报告分并列呈现。

后续逐例补齐使用 `dashboard/records-data.js` 的 curated row source，纳入 283-7/565-19 元宝可追溯原件及评分证据，以及 WorkBuddy 565-19 的未运行准备状态。只新增评测记录入口；不更改总览和历史评分。WorkBuddy 材料包单独置于 `runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/`，仅准备未提交的输入/提示材料；运行继续受 Mac 文件访问边界预检约束。
