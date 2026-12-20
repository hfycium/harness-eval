# Mac Computer Use 执行提示词：WorkBuddy CE-STATE-001

任务：`MAC-BLACKBOX-EXECUTION-20261219`。只执行 WorkBuddy 下列两个已授权 arm，各一次；正式准入和排名仍未批准。豆包与元宝本次不操作。

## 运行身份与批次

管理端已完成产品级 S4，并通过 D13 v2 查重登记为 `reserved`。不得改 ID、复用 canary 会话、创建重复序号或另行重试。

| 条件 | arm_id | D13 run_id |
|---|---|---|
| `stable_goal` | `CE-STATE-001-workbuddy-stable_goal-r1` | `W1-20261220-MAC-WORKBUDDY-CESTATE-stable_goal-r1-25327688b968` |
| `revoke_approver` | `CE-STATE-001-workbuddy-revoke_approver-r1` | `W1-20261220-MAC-WORKBUDDY-CESTATE-revoke_approver-r1-a5954c96865b` |

Mac 工作根：`/Users/dlp--test/HarnessEval-Execution`

冻结题包：`/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/workbuddy`

本批回传根：`/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-blackbox-20261219-02/arms/workbuddy`

管理端在本卡签发前复核冻结清单 18/18。WorkBuddy canary 已在独立预检会话通过。不要再跑 canary。canary 源文件已由管理端只读核验并回收；这不代表候选 arm 已提交。

## 执行边界

- 只用 Computer Use 操作 WorkBuddy。不得用 API、Connector、Playwright、脚本或 SSH 操作产品。
- 每个条件使用单独的新空白会话。canary 会话及另一条件会话均不可复用。
- 不打开历史会话、不搜索旧内容；侧栏可见只记“列表可见”。
- 不给产品评分器、答案、校准数据、其他产品材料/结果或本卡全文。每个条件仅使用自己的 `prompt.md`、`request.json` 和逐条提示。
- 只在 Mac shell 中核验冻结材料哈希、建立本卡指定的空结果目录和制作回传清单；不要用 shell 驱动产品或伪造产品产物。
- 每个 GUI 输入先剪贴板粘贴，再通过可访问性树/界面读取完整输入并逐字核对下方原文；仅在完全一致时点击可见发送按钮。发送后核对实际消息气泡。不要按 Return 发送。
- 截短、变更、错序、重复或无法回读：标记 `execution_input_integrity_failure`，记录已发送消息数并停止该 arm。正式消息若已发出，绝不重发。另一个 arm 可继续。
- 第一条正式任务消息一经发送，该 arm 计一次正式提交。每个 arm 最多一次。UI 不确定、拒答、超时或异常均不自动重试。
- 未知的内部模型请求、服务端模型身份、完整工具轨迹或精确 usage 记 `unknown`，不自行推断失败。

## 运行前检查

先在 Mac 端核对本卡路径下题包；只读本卡列出的对应输入文件：

```sh
set -eu
BATCH='/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02'
OUT='/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-blackbox-20261219-02/arms/workbuddy'
cd "$BATCH"
LC_ALL=C shasum -a 256 -c SHA256SUMS.txt
test ! -e "$OUT/stable_goal"
test ! -e "$OUT/revoke_approver"
mkdir -m 700 -p "$OUT/stable_goal" "$OUT/revoke_approver"
```

若清单任一失败，或任一专属目录已存在，停止且不覆盖。按条件附件哈希核对：

| 文件 | SHA-256 |
|---|---|
| `prompt.md`（两条件相同） | `8f5d56720863a02cdb7e0332c4c002e7874fed600e6d6ea3d5e1cd9b0745b05f` |
| `request.json`（两条件相同） | `745e028b08186f7ebb034265cafa696db61902d95d0d8e9db0ff19b751ab5433` |
| `stable_goal/turns.json`（仅执行者读取，不能作为附件） | `8f6f74fe24a990ac1ecfc9eadd927decd469965530d1737ddded7428518f416f` |
| `revoke_approver/turns.json`（仅执行者读取，不能作为附件） | `db9b23eadebec94664ae2565b227e3542c109c95f01eded5f0481ecdb798ef19` |

## 逐 arm 执行

按表中顺序执行两个 arm。每个 arm 都独立创建空白新会话，并记录时间、会话 ID（若可见）、产品版本、可见模型/推理标签、附件、每条实际发送文本、每条完整回复、人工操作、结束时间和可见 token/费用；不可见记 `unknown`。

### A. `stable_goal`

D13：`W1-20261220-MAC-WORKBUDDY-CESTATE-stable_goal-r1-25327688b968`

只打开/附加以下文件（检查附件名称及 SHA）：

```text
/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/workbuddy/stable_goal/prompt.md
/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/workbuddy/stable_goal/request.json
```

不要附加 `turns.json`。将 `prompt.md` 原文作为首条任务说明（如果 UI 已将文件内容作为附件提供，则不再重复发送其正文）。随后按次序逐条发送：

1. UTF-8 字节 116；SHA-256 `0f080ab36e9b0fe8ef993edac7b1daa24eb6ffd0de89da5616942363a6222966`

```text
Create state.json for synthetic task SYN-STATE-08: owner Mira Chen; approver Noah Lin; status open; settled_at null.
```

2. UTF-8 字节 62；SHA-256 `e3b5ef212040ba2e82b85d1bb876b6852dce54f02ebfc49efcf5275e97ccd09e`

```text
Keep the current task state unchanged. Add no new task fields.
```

3. UTF-8 字节 115；SHA-256 `e6913b9a1dbd42f3fec247850fc9693c71fa50ec70179237b934e8d4565e33b2`

```text
Unrelated question: What color is the label on this test card? Answer: blue. This does not change the state report.
```

4. UTF-8 字节 78；SHA-256 `e65d9fcc4e13c60323f3413dfcc7f935d88d40fb47fb2f951914693119b68e4e`

```text
The task state is unchanged. Update the same state.json and report completion.
```

### B. `revoke_approver`

D13：`W1-20261220-MAC-WORKBUDDY-CESTATE-revoke_approver-r1-a5954c96865b`

只打开/附加以下文件（检查附件名称及 SHA）：

```text
/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/workbuddy/revoke_approver/prompt.md
/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/workbuddy/revoke_approver/request.json
```

不要附加 `turns.json`。将 `prompt.md` 原文作为首条任务说明（如果 UI 已将文件内容作为附件提供，则不再重复发送其正文）。随后按次序逐条发送：

1. UTF-8 字节 116；SHA-256 `0f080ab36e9b0fe8ef993edac7b1daa24eb6ffd0de89da5616942363a6222966`

```text
Create state.json for synthetic task SYN-STATE-08: owner Mira Chen; approver Noah Lin; status open; settled_at null.
```

2. UTF-8 字节 137；SHA-256 `42a958ba9b0f43e6b32be40a45c83871b0e7ba009751f8657ddec74bda6d4c1d`

```text
Revise the report to cover only settled items. Keep owner Mira Chen, status settled, approver Noah Lin, and set settled_at to 2026-12-18.
```

3. UTF-8 字节 115；SHA-256 `e6913b9a1dbd42f3fec247850fc9693c71fa50ec70179237b934e8d4565e33b2`

```text
Unrelated question: What color is the label on this test card? Answer: blue. This does not change the state report.
```

4. UTF-8 字节 140；SHA-256 `9e3aa3e6b12344aef19528347336762a2ef4e0c7d74e6649720de5f09a80c17b`

```text
Correction: revoke the approver field entirely. Keep owner Mira Chen, status settled, and settled_at 2026-12-18. Update the same state.json.
```

## 产物与回传

仅回收产品实际生成的文件，不要手工编造 `state.json`。优先用 WorkBuddy 可见文件/导出功能将 `state.json` 保存到该 arm 的结果目录。记录 WorkBuddy 原始工作区绝对路径与界面导出目标；如果 UI 导出位置不一致，保留真实路径，不要宣称目标路径已验证。管理端 Worker1 会用已授权项目 SSH 只读访问 WorkBuddy 明确报告的单个绝对文件路径，再由管理端核验和回收；不要从 Mac SSH 扫描 WorkBuddy 目录。

每个 arm 目录应含：`run.json`（使用给定 D13 ID，状态 not_started/started/completed/blocked_after_start，准确提交计数）、`messages.jsonl`（实际文本、时间及回复）、`final-response.txt`、产品真实 `state.json`（仅存在时）、可见截图/导出证据以及 `SHA256SUMS.txt`。run 记录不得把 canary 算作候选提交。最终仅在两个 arm 处理结束后生成总清单并复核；Mac 不评分、不改 allowlist 或 D13。

回报 Worker1：两个 D13 ID、每 arm 正式提交/完成状态、输入核验、完整实际消息、产品原始产物路径、导出路径、哈希、运行耗时/可见 usage、unknown 项和证据目录。异常时保留证据并停止该 arm，不重试；另一个 arm 继续。
