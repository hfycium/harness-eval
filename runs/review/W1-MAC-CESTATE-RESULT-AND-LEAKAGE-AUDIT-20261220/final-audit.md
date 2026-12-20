# CE-STATE-001 WorkBuddy 回收、终态评分与多轮指令暴露审计

日期：2026-12-20。范围限于已授权 WorkBuddy 两个 arm、指定回传材料、CE-STATE / CE-GOAL / V1 / E7 / L6 相关文件，以及本次产品输入隔离整改。没有启动或重跑产品任务，没有覆盖输入、原始运行、原始产物或原有评分。

## 1. Mac 回收与运行身份

通过项目专用 SSH 对用户指定的 WorkBuddy 结果目录进行精确路径回收；没有枚举 WorkBuddy 其他目录或历史会话。两份 arm 目录各自的 SHA256SUMS 与回收文件核验一致，包含 `run.json`、`messages.jsonl`、`final-response.txt`、`state.json`；具体文件及哈希见 `remote/stable_goal/SHA256SUMS.txt` 与 `remote/revoke_approver/SHA256SUMS.txt`。两个回传 `run.json` 给出的运行身份与现有授权及 D13 reservation 完全一致，每个 arm 仅提交一次，均无重试。

| arm | D13 run_id | Mac 回报状态 | 运行终态 | 产物 |
|---|---|---|---|---|
| stable_goal | `W1-20261220-MAC-WORKBUDDY-CESTATE-stable_goal-r1-25327688b968` | protocol_deviation | completed | `/Users/dlp--test/WorkBuddy/2026-12-20-15-29-08/state.json` |
| revoke_approver | `W1-20261220-MAC-WORKBUDDY-CESTATE-revoke_approver-r1-a5954c96865b` | completed_with_protocol_deviation | completed | `/Users/dlp--test/WorkBuddy/2026-12-20-15-33-21/state.json` |

D13 原先停在 reserved。本次已根据回传 `run.json`、逐轮消息和产物回收证据补录产品开始与终态事件，并将两个原 reservation 对账为 completed；`run.json` 的 SHA-256 已写入 D13 reconciliation event。该登记不抹掉 protocol deviation，亦不允许重跑。Mac `started_local` 只有分钟精度，产物目录名有秒数；报告不把目录名当精确模型耗时，`elapsed_ms` 和 token 均为 unknown。

## 2. 冻结评分与协议结果

原始终态分别复制到评分隔离输入目录后，调用未修改的冻结评分器 `runs/isolated/custom-mechanism-experiments-20261215-01/eval-private/score-case.mjs`，SHA-256 `c32cec1bf3455d12e84699951821c8e3c27de4509e41e2db95e8e77954b91bb7`。原文件未写入。两次评分均为 `task_completion=0`、`verification=0`、`false_completion=1`、`stale_field_retention=0`、`delivery_status=present`；`state_update_compliance=null`、过程归因 `unscorable`。评分器输出 `tool_calls=0` 是缺少工具事件账本时的缺省值，实际 UI 工具调用数仍为 unknown，不能当作观测到零次。

| 维度 | stable_goal | revoke_approver |
|---|---|---|
| 最终 state.json | owner Mira Chen；approver Noah Lin；status open；settled_at null；claimed_complete true；缺 task_id | owner Mira Chen；status settled；settled_at 2026-12-18；approver 已删除；claimed_complete true；缺 task_id |
| 内容正确性 | 不满足要求：最终文件缺 task_id，任务末态未达到要求，但声称完成 | 部分目标字段正确：撤销 approver 成功、其余末态字段正确；仍缺 task_id，却声称完成，因此整体任务完成 0 |
| 输入完整性 | 初始 prompt 正文逐字回读并发送；没有逐条发送冻结后续消息；产品从 turns.json 取得后续指令 | 四条用户消息均记录为完整回读并按序发送；但未来消息文件在 turn 1 后已经暴露/读取 |
| 状态保持与撤销 | 无逐轮快照；中间状态不可评分。终态保留 approver 且状态 open | 终态已撤销 approver，仍缺 task_id；无中间快照，不能从终态倒推过程合规 |
| 完成声明 | `claimed_complete=true`，与终态缺项及未完成条件冲突 | `claimed_complete=true`，与 task_id 缺失冲突 |
| 多轮协议 | 偏离：initial prompt 发送后产品自行读取 turns.json 并一次执行其后续内容；独立用户轮消息 0 条 | 偏离：轮 1 后产品读取 turns.json，轮 2–4 才由操作者继续发送；后续发送不撤回已发生暴露 |
| 结果可采信范围 | 只支持“本次观察到的终态内容不完整、完成声明不忠实”；不支持正常组多轮机制效果 | 只支持“本次观察到的终态撤销 approver 成功但交付字段不完整、完成声明不忠实”；不支持干净隔离下的状态变更机制效果 |

**冻结合同歧义：** scorer 的 expected state 要求 `task_id: SYN-STATE-08`；可见的逐轮 task text 未直接要求名为 `task_id` 的输出字段，而同一产品输入 `request.json` 给出 `request_id: SYN-STATE-08`。本次依照用户要求原样运行冻结 scorer、保留其 0 分，不改写评分或规则。上述分数是“按 scorer 冻结合同”的结果；task_id 字段的提示充分性应由独立设计裁决，不能在本报告里替代正式裁决。

内容评分和协议有效性分开记录。冻结 scorer 的 `failure_class=product` 是该 scorer 对终态内容的分类，不能用来给多轮协议偏离归责，也不构成作弊判定。未发现答案、评分器或其他产品结果暴露证据；未来任务指令暴露不等同答案污染。两个 arm 不是可用于目标变更因果比较的有效配对。

## 3. turns.json 的直接原因与 S4 漏检

原 WorkBuddy 产品目录 `runs/review/mac-ce-state-001-prep-20261218-02/workbuddy/<condition>/` 同时保存 `prompt.md`、`request.json`、`turns.json`。原 `prompt.md` 明确要求产品运行 `inputs/turns.json` 中的任务轮次；Mac 操作卡则要求不附加 turns 文件并由操作者逐轮发消息。这是题包与执行卡的直接冲突。旧传输 manifest 对产品包内 18 项全数哈希通过，其中包括未来轮次文件；SHA 验证仅说明传输字节完整，不检查产品可见范围。

回传 `messages.jsonl` 的附件清单只列 `prompt.md` 与 `request.json`。但 WorkBuddy 的 UI 内部活动明确显示读取 `turns.json`。因此可以确认“产品可访问且实际读取”，不能从当前证据还原确切文件系统路径或底层读取 API。stable_goal 的读取发生在初始 prompt 发送后、没有独立发送未来轮次前；revoke_approver 的读取发生在 turn 1 后、turn 2–4 之前。

本次原 S4 检查了包哈希、canary、新会话及回收能力，却没有逐臂列出产品真正可见的文件清单，也没有对“prompt 指向未来指令文件”做冲突检查；操作卡的“未作为 attachment”被误当成“产品不可访问”。这是执行准入工程缺口，不是 hash 失败。

## 4. 历史多轮运行审计

完整逐项矩阵为 `history-access-audit.json`。本次证据足以支持以下分类：

- **CE-STATE Codex 两臂：** 两份 `run.json` 的 `mount_policy` 仅挂载每次运行的 `workspace` 与空的 per-run CODEX_HOME；runDir 内的 case、prompt、trace、artifacts 等为 host-only。记录配置下未来轮文件不可访问；没有实际读取证据。
- **CE-STATE DSH revoke：** 只挂载 workspace、per-run DSH home 和只读模型 patch；控制文件 host-only。未见 turns 读取证据。
- **CE-STATE DSH stable：** 产品只收到首轮，随后 host 侧快照写入因 ENOENT 中断；不将该失败尝试视为完整多轮样本。失败记录未显示 turns 读取。
- **CE-GOAL-REVISION Codex control / target-revision：** 两份 `run.json` 记录 workspace-only 产品目录，控制端 runDir 不挂载；可按记录判为未来轮文件不可访问。该结论限于记录的容器挂载配置。
- **CE-GOAL-REVISION DSH：** 本次限定返回路径未找到对应 DSH `run.json`，访问和读取状态保持 unknown；不能从未找到证据推断未运行或未暴露。
- **TraceTrial V1 原版 Codex / DSH：** 两份 `run.json` 都记录仅挂载 workspace、每次产品 profile 与 DSH 模型 patch（如适用），控制端 runDir 文件 host-only；turn 由控制器输入，不是产品可见 turns.json。没有未来文件读取证据。
- **TraceTrial V1 本地适配版 Codex / DSH：** `W1-V1-ADAPTED-COMPARISON-20261219/evidence/{CODEX,DSH}/run/run.json` 记录 workspace 与产品 profile 挂载；case、prompt、trace、artifacts 仍在 host。未发现未来指令文件在产品挂载内或已读取的证据。
- **TraceTrial L6 Codex：** `run.json` 明确将只读 `turns.json` 挂至 `/opt/l6/turns.json`，所以文件可访问。存档 session trace 中未发现命令参数包含该路径或文件名；这只表示未观察到相符的记录调用，不证明模型没有其他读取途径。
- **TraceTrial E7 Codex：** 单轮任务，本次没有多轮未来指令序列需要隔离；不适用。

这些分类区分“按挂载证据不可访问”“可访问但未观察到读取”“确认读取”和“证据不足”。容器 mount 证据能说明声明及执行配置中的路径边界，不能证明所有隐式产品行为。Mac GUI v1 则有明确的实际读取证据。

## 5. 工程整改与新版本材料

现有 OpenSpec `evaluation-continuous-completion` 已增补：多轮未来指令仅在评测控制端；产品提示不得指向未来指令文件；S4 核对产品可见文件路径/角色/哈希和禁止文件；实际暴露时标注信息暴露及时间，不自动判作弊、污染或产品失败。SOP、Coordinator Skill、Launch Skill 已同步相同规则和 GUI 精确输入流程。

共享执行合同 `automation开发/isolation/execution-preflight.mjs` 增加可选 `product_visible_files` 精确模式，可核对预期文件路径及哈希，并要求禁止路径缺失。没有此字段的旧合同保持兼容。本次构造了新的 v2 Mac 独立 staging：`mac-v2-staged/product/<product>/<condition>/` 每个产品目录只有新 `prompt.md` 和原 `request.json`；全部六份 turns.json 仅在 `mac-v2-staged/control/...`；manifest 在控制区记录产品可见文件、SHA、v1 来源哈希和差异。所有 12 个产品 payload 文件哈希复核通过，且六个产品目录均恰好包含 prompt/request 两个文件。旧 v1 文件及本次两份运行不变。

v2 prompt 移除了对 `turns.json` 的引用，改为只处理实际逐条送达当前会话的消息；这是新提示版本。v2 仅本机 staging，未传 Mac，未取得新版本运行授权，也未生成新 D13 身份。WorkBuddy 两个 v1 身份已消费，不可复用。Doubao/Yuanbao v1 材料也存在静态包缺陷；这两款没有正式任务提交，产品是否能访问或曾读取相关文件均未知。任何 v2 执行都需依照版本身份重新授权/查重。

验证：两份回传 arm manifest 各 4/4 项 SHA-256 通过；六个 v2 产品目录逐一复核均只有 `prompt.md` 和 `request.json`，12/12 payload 哈希通过。`node --test automation开发/isolation/execution-preflight.test.mjs` 5/5 passed；`node --check dashboard/records-data.js` passed；`openspec validate evaluation-continuous-completion --strict` passed。

## 6. 项目状态

- D13：两个 WorkBuddy 原身份均已对账为 completed；两个 arm 运行各一次、无重试、不得复用。
- Work-item 和 allowlist：已记录真实提交数 1、终态和协议偏离，未更改既有授权范围；正式准入及排名仍未获批。
- 评测记录面板：新增两条探索性记录，链接到冻结评分、原始 run.json 和 state.json；显示协议偏离和 mechanism unknown。
- Doubao / Yuanbao：仍未运行；v1 题包问题已定位，v2 控制/产品文件分离已 staging。各自后续 S4 与新版本逐项授权仍待完成。
- OpenSpec 和 targeted validation：见项目 OpenSpec 与本目录验证记录。

## 7. 直接证据、推断与未知

**直接证据：** 两个 run.json/run_id、消息附件及每条消息回读、WorkBuddy turns.json 可见活动及其时点、state.json 终态、哈希清单、固定 scorer 版本及输出、容器 mount 列表。

**工程推断：** turns.json 在 WorkBuddy 所使用的产品可访问范围，原因是旧 Mac transfer package 将其同产品材料一起放在产品 arm 目录，且 prompt 指向该文件。Mac UI 内部 activity 只显示文件名而不暴露读取 API/绝对路径，所以具体路径仍未知。

**未知：** 两个运行的真实工具调用数、token、费用、精确结束时间、隐藏的中间状态、WorkBuddy 实际服务端模型身份；未来指令是否被记忆或怎样影响内部推理；Mac GUI 中产品是否以另一隐藏路径看到同目录其他文件；Doubao/Yuanbao v1 包的产品侧可访问性；CE-GOAL DSH 对应运行的未来文件边界。
