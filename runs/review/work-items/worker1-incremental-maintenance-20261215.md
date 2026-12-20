# Worker1 增量维护交接材料（2026-12-15）

本文只汇总本轮要求新增的执行材料和依赖，不重做历史审计。机器可读主队列仍为 `worker1-maintenance-queue-20261215.json`。

## 状态分区

| 分区 | 工作项 | 状态 / 下一负责人 |
|---|---|---|
| 已完成，待主对话验收 | DSH 汇总与逐实例对账；TAC 24 行 run 元数据；元宝 Excel 修复副本结构化证据；面板运行标识渲染修正 | 证据已在主队列链接；由主对话集中验收 |
| 待独立复核 | 58296 scorer v0.4 | `pending_independent_review`；由未看过作者结论的独立评审者执行；Worker1 不运行、不判结论、不冻结 |
| 待外部操作 | 股票分析元宝会话只读观察；两份乱码 Markdown 从 Mac 原件导出；Mac 九项已准入候选运行 | Mac Computer Use 操作者；每项须遵守下文各自门槛 |
| 待主对话裁决 | 58296 正式冻结；股票 CSV 与后续会话记录的批次归属；已完成本地候选结果的最终接受 | 主对话；不改原始证据或历史分数 |
| 当前可执行 | 准备复核者盲审提示词；把九项阻塞逐项列清；建立增量流程并校验队列/链接 | 已在本文及附属提示词中完成；无新产品运行或补评分可执行 |

## 58296 v0.4 独立复核邀请

评审者须未接触 scorer 实现、校准合同和作者 verdict。只读 `runs/review/2026-12-14-worker2-anomaly-review/independent-review-kit/` 中任务说明、冻结输入/答案、scorer、27 个校准样例、四份产物及空白表。先独立完成复核表 A、B 节并提交，再由主对话解锁作者结论并填 C 节。不得阅读 Worker2 README、`records/` verdict 或 panel handoff。AI 复核标记 `ai_independent_blind`，不得称为真人复核。不得冻结 scorer。

完整可复制提示词：`58296-independent-reviewer-prompt-20261215.md`。

## Mac 九项阻塞矩阵

九项维持既有准入状态；此处不重新预检、不授权提交，也不改变任务状态。所有九项均无本批产品提交、任务 run、产物或分数；它们不是产品失败或 0 分。六项 TheAgentCompany 记录在 `theagentcompany-crossharness-synthetic-pilot-20261213/work-items.json`，三项 565-19 记录在 `mac-workbuddy-565-19-blocked-20261214/work-items.json`。

| task_id | 当前准入 / 运行状态 | 已记录阻塞 | 解除条件 |
|---|---|---|---|
| `spreadsheetbench-565-19-workbuddy-local-adaptation-tc1` | admitted；blocked；run_authorized=true | WorkBuddy 会话出现历史面板可访问性内容，当前本地文件/命令/连接范围未证实。 | 新会话提供有效范围配置证据；两个未上传合成 canary 均拒读；按 v3 卡留证。之后仅运行卡已授权的适配候选。 |
| `spreadsheetbench-565-19-workbuddy-local-adaptation-tc2` | admitted；blocked；run_authorized=true | 共享预检在 tc1 前阻塞；未创建任务会话。 | 同上，每个新会话按卡重新核验边界和 canary 后方可开始。 |
| `spreadsheetbench-565-19-workbuddy-local-adaptation-tc3` | admitted；blocked；run_authorized=true | 共享预检在 tc1 前阻塞；未创建任务会话。 | 同上，每个新会话按卡重新核验边界和 canary 后方可开始。 |
| `crossharness-workbuddy-ds-find-meeting-spreadsheet` | admitted；blocked；run_authorized=false | v3a 未证明会话级本地文件/命令/连接边界；曾见旧表格面板，预检误开未发送草稿及连接提示；canary 未被产品读取。 | 每个新会话限制工具/连接范围，留设置证据并通过两项 canary；若只能改账号级设置或无隔离，保持阻塞并由主对话决定排除。 |
| `crossharness-doubao-work-ds-find-meeting-spreadsheet` | admitted；blocked；run_authorized=false | 历史新任务页选择 Local computer，未见会话级关闭或附件专属边界；canary 未被产品读取。 | 每会话证明本地电脑/资料库/插件的有效范围受限并通过两项 canary，否则不提交。 |
| `crossharness-yuanbao-web-ds-find-meeting-spreadsheet` | admitted；blocked；run_authorized=false | Hy4 预检见文件/技能/命令工具，未找到会话级限制；canary 未被产品读取。 | 新空白会话中证明文件/命令限制到本题输入并通过两项 canary，否则不提交。 |
| `crossharness-workbuddy-admin-ask-for-meeting-feedback` | admitted；blocked；run_authorized=false | WorkBuddy 同产品边界未证实，具体风险见会议表格项；未提交任务。 | 同 WorkBuddy 边界证据与 canary 门槛，逐会话重新检查。 |
| `crossharness-doubao-work-admin-ask-for-meeting-feedback` | admitted；blocked；run_authorized=false | Doubao Work 同产品边界未证实，具体风险见会议表格项；未提交任务。 | 同 Doubao Work 边界证据与 canary 门槛，逐会话重新检查。 |
| `crossharness-yuanbao-web-admin-ask-for-meeting-feedback` | admitted；blocked；run_authorized=false | Yuanbao 同产品边界未证实，具体风险见会议表格项；未提交任务。 | 同 Yuanbao 边界证据与 canary 门槛，逐会话重新检查。 |

v3a 报告明确两项 synthetic canary 仅创建，未上传且未由产品读取。工具边界未证实是阻塞，不据此推断数据外泄或作弊。当前 `work-items.json` 中九项 `dashboard_sync_status` 均为 synced；本轮抽查的对应状态来自既有记录，没有发现需要改分或新建 run 的变化。

## 股票分析元宝与乱码原件

- 股票分析会话 `0SmdzW07yR3` 仅待 Mac 操作者只读观察终态。旧 pending CSV 与后续“已提交、处理中”回报冲突；不得合并、发消息、重试、下载或评分。现有提示要求 `submitted_tasks: 0`。
- 乱码 `README.md` 和旧 `MAC-RUN-CARD.md` 只允许从 Mac 原始副本导出到新文件，带源路径、导出时间、字节数和 SHA-256。不能从 v2 卡反推旧文件，也不能覆盖本地历史文件。
- 完整提示词与 JSON 回报结构保留在 `mac-readonly-followup-package-20261215.md`。本轮不再重复发送已经交给 Mac Codex 的九项边界预检提示。

## 后续增量维护顺序

每个新增“题目版本 × Harness × 实例”使用现有 `evaluation-work-item` 和权威 allowlist/run/score/attribution/review 记录，不建平行任务库。按下列顺序推进，并在每一步更新持久队列及证据引用：

1. **新增运行**：先确认题目/版本准入及运行授权，核对产品/设备路由、输入/提示哈希、禁止材料、边界门槛；只启动新授权运行。完成或阻塞都记录 run/session ID、状态、时间、工具轨迹与原始证据。
2. **产物回传**：原样回收到唯一新目录，不覆盖；核对源路径、文件名、字节数、SHA-256 与清单。缺 run.json 时只用可信 session/local-run 引用关联，不能伪造原始 run.json。
3. **评分**：检查适用 scorer 是否冻结且校准、产物是否完整且唯一关联。可评分则记录 scorer 版本/哈希、输入/答案/产物哈希和逐例结果；未冻结或有歧义时留空/blocked，不把 unknown 转为 0。
4. **异常归因**：将输入改写、产品内容失败、工具/环境异常、回收异常、评分器异常分开。先保留原件与历史分数；评分器缺陷用反例修复和回归，运行环境异常若获准则使用新 run；不因失败自行重跑或改变准入裁决。
5. **面板同步**：仅将已由证据支持的关联、状态和链接同步到面板/待办；区分未运行、阻塞、已完成未评分、候选分与正式分。验证链接可达和呈现正确，再更新队列为待验收。
6. **独立复核**：需要复核时提供结论中立的输入包、空白表和操作卡。评审者先提交独立判断，再比作者结论；记录独立性、版本/哈希、一致/分歧/未知。执行者只提交待验收，主对话决定接受和规则冻结。

一个条目停滞两次且没有新证据时转入阻塞队列；只要还有互不依赖的可执行工作就继续处理。已经完成的条目无新证据不重新调查。
