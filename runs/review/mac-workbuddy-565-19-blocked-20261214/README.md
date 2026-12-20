# SpreadsheetBench 565-19 × WorkBuddy 本地改编候选：预检阻塞回收记录

日期：2026-12-14。负责人：Worker1（评测执行与评分）。范围：仅回收并核验 Mac 端已产生的预检证据，确认是否已有产物、是否需要重跑。本记录不新增产品运行、不新增分数、不修改历史原始证据、不修改面板数据。

## 结论

Mac 操作者已在 2026-12-14 14:01–14:02 CST 对 tc1、tc2、tc3 做过一次 WorkBuddy 预检，三项状态均为 `blocked_boundary_unverified`：**没有上传任何附件、没有创建任务会话、没有产生工作簿产物、没有分数、没有重试**。因此本轮不需要、也不允许重跑同一题包；WorkBuddy 三例维持阻塞，不记为产品失败或 0 分。

- 题包完整性：Mac 端 `shasum -a 256 -c SHA256SUMS.txt` 7/7 `OK`（3 个输入、3 个提示、1 个运行卡）。
- 远端确无产物：`find` 该目录下仅 3 个 `inputs/tcN/input.xlsx`，无任何输出工作簿。
- 回传证据：5 个文件已回收到 `results/`，本机重算 SHA-256 与 Mac 端 `results/SHA256SUMS.txt` 全部一致（见 `sha256-verification.txt`）。

## 逐例状态

| 实例 | 状态 | 附件 | 会话/run | 产物 | 分数 | 输入 SHA-256 | 提示 SHA-256 |
|---|---|---|---|---|---|---|---|
| tc1 | `blocked_boundary_unverified` | 未上传 | 无 | 无 | 未评分 | `d51ebbcb…22e8e` | `7b295087…31aa` |
| tc2 | `blocked_boundary_unverified` | 未上传 | 无 | 无 | 未评分 | `37a99074…794f9` | `1ab99452…b593f` |
| tc3 | `blocked_boundary_unverified` | 未上传 | 无 | 无 | 未评分 | `8091cd12…2a8c` | `2f39210f…a624c` |

完整哈希见 `results/tc1|tc2|tc3/run-record.md`；与 `runs/review/mac-workbuddy-565-19-transfer-20261214/SHA256SUMS.txt` 的冻结值一致。

## 阻塞根因（操作者报告，原文保留）

- Computer Use 绑定 `getApp("WorkBuddy")` 时，返回的可访问性树中已包含一个历史会话的任务正文、回复和产物元数据；操作者在识别边界问题前看到了该内容，未点击历史项、未把内容抄入结果目录。
- 当前会话的本地文件/命令/工具与连接源范围无法从可见设置证明"已关闭"或"仅限本例输入"。
- 未创建 canary、未改任何设置，按 `MAC-RUN-CARD-v3.md` 第 5 条要求停在提交前。
- 界面可见 WorkBuddy 版本 `5.12.3`；磁盘上同时存在 `.WorkBuddy.app.installing.5.13.1.46203104` 目录，版本漂移需在后续运行前重新记录实际版本。

证据：`results/evidence/preflight.md`、`results/run-record.md`。

## 准入状态

- 该题固定版原题请求编写 VBA，官方答案却是 D2:E12 静态筛选表；本地改编合同（按 B 列含 `John` 的组把 A:B 原行复制到 D:E，保留 D1:E1 标题、从 D2 开始）已由用户说明并获准候选运行。
- 冻结官方单例比较器可用，`scorer_calibrated=true`；但本批**无产物可评**，`official_benchmark_score` 仍为 `null`。
- 旧提示 tc1 失败、Codex/豆包修订提示候选分、元宝 tc2 namespace 阻塞均保持原状，不混入本批。

## 本轮产出与工作项

- `work-items.json`：tc1–tc3 三个工作项，`advance-work-items.mjs` 校验 0 错误。脚本对三项给出 `repair_failure_then_create_new_run`，这是 schema 缺少"设备侧证据阻塞"分类导致的建议值，**不构成授权**：边界证据未成立前新建 run 只会重复同一条件，流程规则禁止；实际阶段保持 `blocked`。
- `case_version` 记 `null`：仓库未为 SpreadsheetBench 565-19 登记 case 版本（`benchmarks/catalog.json` 无 SpreadsheetBench 条目，`cases/` 下无该题包目录）；`calibration.json` 只有 `dataset_revision`/`evaluator_revision` = `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2` 与 `evaluator_sha256` = `772a743f…`，属数据集与评分器修订，不是 case 版本标识。原写的 `local-adaptation-stable-v1` 无仓库来源，已按无来源处理为 `null`，不推测取值。
- `MAC-CODEX-PROMPT-20261214-v1.md`：可整段交给 Mac Codex 的提示词，只做只读终态核对与三产品边界预检（含 canary 协议），明确要求 `submitted_tasks: 0`。已通过项目专用 SSH 配置传到 Mac `~/HarnessEval-Manual-Candidates-20261214/mac-followup-20261214/`，两端 SHA-256 均为 `4aeaa9449cacce4f583eefac2f8832be9ee8b291a8a893b176b16a04074a2d5c`。
- OpenSpec 变更 `mac-boundary-blocked-collection-20261214`，`openspec validate --strict` 通过。
- 协作通道侧：本任务 `e5b331c0-d291-41d6-a6c5-95d7487cede4` 在默认库仍为 `assigned`，`manual-relay-cli scan`/`scan --settled` 均返回 `count 0`（无派给本 Worker 的手动派发包）。已按任务文档要求写入结构化结果 `runs/collaboration/results/e5b331c0-d291-41d6-a6c5-95d7487cede4-8dcfefc52c3c.json`（`validateNativeThreadResult` 通过），并准备 RESULT 回填稿 `worker1-result.md`（`parseManualResultText` 解析为 `partial`、10 个修改文件、8 条验证、7 条证据、3 条阻塞、无 warning）。派发与验收仍归主对话。

## 会议表格/会议反馈六项现状（本轮只核材料，不运行）

远端合成题包 `MAC-SHA256SUMS.txt` 12/12 `OK`；`mac-followup-20261214/` 在 23:00 前只有 v1/v2 两张操作卡、无 `results/`；本轮又在该目录新增本次只读预检提示词 `MAC-CODEX-PROMPT-20261214-v1.md`（不含答案、评分器或产物）。六项维持 `blocked_boundary_unverified`，与 12-13 work-items 一致，本记录不重复建项。

## 269-43 元宝说明：已由 Worker3 复核、主对话裁定（本记录不改面板）

此前的判断（`records-rows-full.json` 只取阻塞行、导致 269-43 元宝被投影为未运行）**经主对话复核不成立，已撤回**。主对话 2026-12-14 复核（`runs/review/2026-12-14-primary-takeover/worker1-handoff-verification-20261214.md` 第 4 条）确认：

- `records-rows-full.json` 对 `269-43 × 元宝专家模式` 同时保留三类行——历史预检阻塞、官方单例通过、Mac 批次未尝试；记录页按"有分 → 未评分 → 未运行 → 历史预检"排序并同时渲染。
- 269-43 元宝 tc1–tc3 三条官方单例通过已恢复显示；主对话已裁定 9 组跨批冲突。
- 真实问题不是"投影只取阻塞行"，而是同一格并列多行时消费者可能误读，以及 `dashboard/workflow-data.js` 的 269-43 文案（"元宝三例因断连未尝试、未评分"）与 `dashboard/data.js`、`runs/review/mac-yuanbao-269-43-return-20261211.md` 冲突；283-7 同类文案亦早于 12-13 审计未更新。

该展示与文案核对归 Worker3，不改原始分数、不据投影发起重跑；本记录只引用该复核与裁定，不再要求 Worker3 处理同一问题。

## 本轮盘点核对（不替代主对话 12-13 逐题清单）

按"已回收且评分器可用则直接评分"的口径，对本轮可见材料做了两项核对，结论是**没有新增可直接评分的产物**：

1. **Mac 侧残留文件去重**：`~/HarnessEval-Manual-Candidates-20261213/theagentcompany-format-excel-workbuddy-20261213/outputs/` 下两份 `respondent_counts.xlsx`（`c20866c5…6165e5`、`5c519a7a…d8f57`）经哈希比对，即 2026-12-13 已回收并已评分的 WorkBuddy 3/4 与元宝 `blocked` 原件，属历史材料，不重复评分。
2. **产物-评分配对扫描**：以运行根目录为单位的扫描命中多为 `runs/自动化/<run_id>` 与同级 `runs/review/<run_id>-official-score/` 的目录布局差异造成的假阳性；可确认的未评分项仍是已知阻塞项（SpreadsheetBench 58296 四份产物待评分合同、元宝 Excel 原件 XML 异常、565-19 元宝 tc2 原件 blocked、本批 WorkBuddy 三例无产物）。

## 未做事项

未启动任何产品任务；未创建会话；未改设置；未重跑；未评分；未写面板数据；未修改其他对话的运行记录或共享 Runner。

## 补正记录（W1-20261214-02）

按主对话退回意见（`runs/review/2026-12-14-primary-takeover/worker1-handoff-verification-20261214.md`「退回补正」）修正，未改原始证据、未改面板、未动其他 Worker 文件：

1. `work-items.json` 三项 `case_version` 由无来源的 `local-adaptation-stable-v1` 改为 `null`，并在每项 `notes` 与上节写明来源核查过程；不改 `blocked` 状态。
2. 撤回"`records-rows-full.json` 只取阻塞行"的判断，改为引用主对话复核结论与 9 组冲突裁定；269-43 展示与文案核对归 Worker3，本记录不再重复要求。
3. 结果 JSON 的 `suggested_next_step` 与 RESULT 的"建议下一动作"改为"主对话决定是否在默认库派发/回填"，注明当前继续人工提示词流程、协作服务非必需步骤。

补正后复验：`validateNativeThreadResult` 通过（partial，16 文件/8 验证/9 证据/1 阻塞）；`parseManualResultText` 通过（result-block，10 文件/8 验证/7 证据/3 阻塞，无 warning）；`advance-work-items` errors 0（三项 stored=blocked、recommended=blocked、`requires_user_action=true`）；`openspec validate --strict` valid。默认库任务 `e5b331c0` 仍为 `assigned`、manual dispatch 数 0，未派发、未回填、未验收。

## 下一步

1. WorkBuddy 边界问题属产品侧、需设备侧证据，不由评测侧宣布解除；在拿到"会话级配置证据 + 两个合成 canary 拒读证据"前保持 `blocked_boundary_unverified`。
2. 若要继续推进 565-19 WorkBuddy，需主对话决定是否接受一次带全新用户数据目录（隔离 profile）的候选条件；该条件会改变运行环境，须单独记录，不能与本批混为同一条件。
3. 元宝股票会话 `0SmdzW07yR3` 的终态只能由 Mac 桌面只读查看，需操作者单独回报，不在本批重试范围。
