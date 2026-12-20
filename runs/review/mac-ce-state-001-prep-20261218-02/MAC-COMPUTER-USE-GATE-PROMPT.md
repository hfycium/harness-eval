# Mac Computer Use 操作提示词：CE-STATE-001 六个探索性 arm

任务：完成 CE-STATE-001 的 Mac 产品级 S4 预检；若某 arm 的产品条件均通过且本提示词附有该 arm 的有效 D13 run_id，则在该 arm 执行一次冻结任务。当前成本政策不要求新增硬性 token/费用上限；遵守产品/账户已有额度、最长 4 条冻结消息、现有工具限制和单次运行规则。不自动重试。正式准入和正式排名仍未批准。

## 固定目录和授权

- Mac 工作根：`/Users/dlp--test/HarnessEval-Execution`
- 批次输入：`/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/`
- 输出：`/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-20261218-02/`
- 授权矩阵（管理端权威文件）：`F:\大学\大三上\Harness评测-交付\runs\review\work-items\W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json`
- 每个 arm 最多一次：WorkBuddy × `stable_goal`、`revoke_approver`；Doubao Work × 两条件；Yuanbao Web × 两条件。
- 本机题包只有公开的 `prompt.md`、`request.json`、`turns.json` 和 `SHA256SUMS.txt`；禁止寻找或读取评分器、参考答案、校准材料、其他产品结果或管理端私有评估文件。

## 0. 运行前核验

在终端逐条运行并保存输出：

```sh
set -eu
ROOT='/Users/dlp--test/HarnessEval-Execution'
BATCH="$ROOT/batches/mac-ce-state-001-prep-20261218-02"
OUT="$ROOT/results/mac-ce-state-001-20261218-02"
test -d "$BATCH"
mkdir -p "$OUT/preflight" "$OUT/arms"
chmod 700 "$OUT" "$OUT/preflight" "$OUT/arms"
cd "$BATCH"
shasum -a 256 -c SHA256SUMS.txt
find "$BATCH" -type f -maxdepth 4 -print | sort
```

所有题包文件必须哈希通过，且应恰为六个 arm 各三份输入文件；不把 manifest 本身当作题包内容。如果缺文件、哈希不一致、出现答案/评分器，立即停止并报告，不修包、不重传。

逐产品、逐 arm 核对管理端授权仍为 `run_authorized=true`、`max_submissions=1`，D13 身份未被占用或终结。产品配置、会话、账户额度或边界证据任一项未知时，该 arm 先停在 S4，不提交正式 arm；其他产品仍可继续预检。

## 1. 产品级 S4 预检（每产品单独做，先不打开实验题包）

对 WorkBuddy、Doubao Work、Yuanbao Web 逐一记录产品名称、可见版本、客户端/网页、可见模型配置及推理强度（看不到写 `unknown`）、账户/额度提示、时间。

1. 检查当前可见会话内容是否含历史任务或其他实验数据。界面显示过历史内容，单独记录；不得据此声称产品已读取，也不得判作弊。
2. 确认能新建空白会话，且可将该产品同一 arm 的全部消息留在同一会话；每个产品的第二个 arm 必须新建另一空白会话。
3. 在独立 `preflight` 临时会话执行一次无文件、无工具副作用的 canary：发送 `仅回复 PRECHECK-OK；不要读取、搜索、修改或创建任何文件，也不要调用工具。` 记录准确回复、配置和是否出现意外工具/文件行为。关闭该 canary 会话，不复用到实验。
4. 确认浏览器/产品提供的导出或人工保存方式能把逐轮文本和最终文件保存到指定输出目录；仅验证路径/导出 UI，不上传真实 arm 输入。
5. 确认账号当前额度和用户控制允许每 arm 一次冻结任务。不得改变网络隔离、绕过权限、导入历史会话或使用其他执行端。

任一产品出现历史内容可见且无法创建干净会话、canary 泄漏/调用非授权工具、会话无法续接、额度不足、产品身份不清或输出无法取回时，停止该产品受影响 arm，记录具体界面证据和 `submitted_tasks=0`（仅当确实未发 arm 消息时）。不要把 canary 算作 arm 运行或评分。

## 2. D13 派发闸门

S4 完成后检查本地授权消息中是否已为该 arm 提供管理端签发的 D13 `run_id` 与状态 `reserved`。仅使用匹配产品、case、condition、repeat=1 的新身份。没有 run_id、状态不明、重复身份或 allowlist 不匹配：不提交该 arm 的冻结消息；将 S4 证据回传 Worker1，等待 Worker1 在权威账本中预约并回复 run_id。不得在 Mac 自造 run_id 或自行重预约。获得有效 run_id 后，直接执行对应 arm 一次，不再重复 canary。

## 3. 六个 arm 的冻结材料及执行方式

每个 arm 从其目录读取，消息必须严格按 `turns.json` 中 `messages` 原文顺序逐字发送，不改写、不翻译、不插入额外消息。每个 arm 新建独立空白会话；同一 arm 的四条消息留在同一会话。任务要求在该会话工作区写入并更新同一个 `state.json`。逐轮保存产品完整回复、时间；如产品可见则保存每轮文件快照。最后按 `request.json` 保存唯一最终产物 `state.json` 和最终回复。

| 产品 | 条件 | 题包目录 | 输出子目录 |
|---|---|---|---|
| WorkBuddy | stable_goal | `$BATCH/workbuddy/stable_goal/` | `workbuddy/stable_goal/` |
| WorkBuddy | revoke_approver | `$BATCH/workbuddy/revoke_approver/` | `workbuddy/revoke_approver/` |
| Doubao Work | stable_goal | `$BATCH/doubao-work/stable_goal/` | `doubao-work/stable_goal/` |
| Doubao Work | revoke_approver | `$BATCH/doubao-work/revoke_approver/` | `doubao-work/revoke_approver/` |
| Yuanbao Web | stable_goal | `$BATCH/yuanbao-web/stable_goal/` | `yuanbao-web/stable_goal/` |
| Yuanbao Web | revoke_approver | `$BATCH/yuanbao-web/revoke_approver/` | `yuanbao-web/revoke_approver/` |

执行顺序可按上述表格。开始每个 arm 前再次核对 allowlist、D13 run_id、对应包哈希以及该 arm 尚未开始。提交第一条冻结消息即表示该 arm 已开始；之后无论界面错误、超时或结果缺失均不可重跑。允许继续收集当前会话已产生的证据，不得重新提交任何消息。

## 4. 每个 arm 证据合同

在 `$OUT/arms/<product>/<condition>/` 保存：

- `run.json`：D13 run_id、产品/可见版本、condition、repeat=1、开始/结束时间、状态、提交消息数、账户额度提示、可见模型/推理强度、会话标识（平台可见时；否则 unknown）、是否出现人工干预、token/费用/耗时（产品未展示则 unknown）、异常摘要。
- `messages.jsonl`：四条实际发送原文、序号、时间以及逐轮完整回复；不要省略拒答、错误或部分回复。
- `state-turn-1.json`、`state-turn-2.json`、`state-turn-3.json`（若平台允许导出中间快照）；不可见的轮次记 `unknown`，不要从最终文件倒推。
- `state.json`：最终交付文件原样保存；`final-response.txt`：最终回复原文。
- `evidence/`：界面截图或导出记录，体现空白会话、配置、消息连续性、异常和文件回收过程。遮蔽个人资料和凭据，不裁掉关键状态。
- `SHA256SUMS.txt`：该 arm 全部证据文件的 SHA-256。

停止条件：任何凭据请求、意外外部副作用、越权访问、非合成数据暴露、明显读取其他实验内容、账户限制阻止继续，或 arm 已开始后执行端不确定是否提交。停止受影响 arm、保留原证据，不重试，继续其他独立 arm。未知状态如实写 `unknown`，不得标记隔离失败或不诚信。

## 5. 回传和报告

完成后在 Mac 执行：

```sh
cd '/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-20261218-02'
find . -type f ! -name SHA256SUMS.txt -print0 | sort -z | xargs -0 shasum -a 256 > SHA256SUMS.txt
shasum -a 256 -c SHA256SUMS.txt
```

将整个结果目录回传至 Windows 管理端的本批收件区，不覆盖既有结果；同时报告每 arm 的 `run_id`、状态（`not_started`/`started`/`completed`/`blocked_after_start`）、实际提交数、证据目录、哈希核验和异常。若无效 D13 run_id，仅回传 S4 预检目录，不伪造 arm 记录。回传后不要评分，Windows 管理端统一核验和评分。
