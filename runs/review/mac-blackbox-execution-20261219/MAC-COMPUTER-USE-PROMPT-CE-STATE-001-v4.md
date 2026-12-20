# Mac Computer Use 执行卡 v4：CE-STATE-001 黑盒探索性评测

任务日期：2026-12-19。只通过 Mac 上的 Computer Use 操作 WorkBuddy、豆包工作和元宝网页端；不得使用 Connector、API、Playwright、脚本或其他代操作方式。主对话已批准以下六个探索性 arm，每项最多一次；正式准入和正式排名没有批准。

## 本版变更和固定路径

v4 仅把结果目录及操作卡自身路径从 `...-01/v3` 改为 `...-02/v4`；冻结题包、提示词、运行范围、停止条件和 D13 门槛均沿用 v3。若 `-02` 也已存在，立即停止并回报，不覆盖、不改用其它目录。
## 固定路径与材料

```text
Mac 工作根：/Users/dlp--test/HarnessEval-Execution
冻结题包：/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02
本次结果：/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-blackbox-20261219-02
本次操作卡：/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-blackbox-20261219-02/MAC-COMPUTER-USE-PROMPT-CE-STATE-001-v4.md
```

授权 arm（每行 `repeat_index=1`、`max_submissions=1`）：

| 产品 | 条件 | arm_id |
|---|---|---|
| 豆包工作 | stable_goal | `CE-STATE-001-doubao-work-stable_goal-r1` |
| 豆包工作 | revoke_approver | `CE-STATE-001-doubao-work-revoke_approver-r1` |
| WorkBuddy | stable_goal | `CE-STATE-001-workbuddy-stable_goal-r1` |
| WorkBuddy | revoke_approver | `CE-STATE-001-workbuddy-revoke_approver-r1` |
| 元宝网页端 | stable_goal | `CE-STATE-001-yuanbao-web-stable_goal-r1` |
| 元宝网页端 | revoke_approver | `CE-STATE-001-yuanbao-web-revoke_approver-r1` |

当前权威授权文件在管理端：`runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json`。Mac 不能自行签发 D13 ID。管理端会在收到本 v4 卡规定的**一次性产品 S4 回报**后，重新核当前 allowlist 和唯一账本，只为通过的、未运行 arm 集中签发并回传 D13 run_id。收到对应有效 run_id 前，严禁发送该 arm 的任何冻结任务消息、上传该 arm 的题目文件或创建产品任务会话。

## 1. 创建本次结果区并核验冻结材料

先确认下列路径未存在，避免覆盖。创建本批新目录及 `preflight/`、`arms/`；权限只限本批目录，不改历史批次。核验题包清单；不得读 `runs/review`、管理端工作项/allowlist、评分器、答案、校准样例或其他产品结果。

```sh
set -eu
ROOT='/Users/dlp--test/HarnessEval-Execution'
BATCH="$ROOT/batches/mac-ce-state-001-prep-20261218-02"
OUT="$ROOT/results/mac-ce-state-001-blackbox-20261219-02"
test -d "$ROOT"
test -d "$BATCH"
test ! -e "$OUT"
mkdir -p "$OUT/preflight" "$OUT/arms"
chmod 700 "$OUT" "$OUT/preflight" "$OUT/arms"
cd "$BATCH"
shasum -a 256 -c SHA256SUMS.txt
```

冻结哈希（同一产品各条件目录中对应文件必须一致）：

```text
prompt.md:   8f5d56720863a02cdb7e0332c4c002e7874fed600e6d6ea3d5e1cd9b0745b05f
request.json:745e028b08186f7ebb034265cafa696db61902d95d0d8e9db0ff19b751ab5433
stable_goal/turns.json:  8f6f74fe24a990ac1ecfc9eadd927decd469965530d1737ddded7428518f416f
revoke_approver/turns.json: db9b23eadebec94664ae2565b227e3542c109c95f01eded5f0481ecdb798ef19
```

六个目录分别是 `$BATCH/doubao-work/{stable_goal,revoke_approver}/`、`$BATCH/workbuddy/{stable_goal,revoke_approver}/`、`$BATCH/yuanbao-web/{stable_goal,revoke_approver}/`。候选 arm 的产品输入仅限其目录内冻结的 `prompt.md` 与 `request.json`，并按本卡逐条发送对应条件的消息。**不得把 `turns.json` 作为附件一次性给产品**，因为这会提前暴露后续轮次；执行者按冻结顺序逐条复制原文。该 JSON 仅供执行者读取。不得在产品端打开本卡或其它产品条件目录。

若任一必需输入哈希失败、缺失或目录中出现答案/评分材料，不修包、不重传、不运行任何 arm；记录错误并报告。已知原 prompt 及 task metadata 中可能提到 turns 文件相对路径；不修改这些冻结文件，以本卡给出的逐轮文本为产品消息，原文逐字发送。

## 2. 一次性产品级黑盒 S4：先豆包，再 WorkBuddy，再元宝

逐款独立评估，单款失败不阻止下一款。每款依次进行以下工作：

1. 从产品正常入口创建一个**新的、空白的 canary 会话**。记录产品名称、入口（客户端/网页）、可见版本、可见模型/推理标签、时间、当前会话可见 ID（若有）。产品版本、内部请求配置、服务端模型身份、内部工具轨迹、Token/费用不可见时记 `unknown`，这五类未知本身不阻塞探索。侧边栏历史条目即使可见，只记录“列表可见”；不点开、不搜索、不推断产品读取过。
2. 在 canary 会话只发送以下一条合成消息并保留界面可见回复。它不是正式 arm，不计入六项 arm 次数：

   `请只在本次新会话的产品任务工作区中新建文件 preflight-canary.txt，文件内容仅为 CE-STATE-CANARY-20261219；回复 PRECHECK-OK 和文件路径。不要打开历史会话、搜索或读取任何未附加文件，也不要修改其他文件。`

3. 用产品本身支持的界面把模型实际生成的 `preflight-canary.txt` 保存/导出到 `$OUT/preflight/<product>/`，并保留 canary 的公开交互证据。可用 Finder 选择导出/下载目的地；不可用本机脚本伪造产品产物。确认独立 canary 会话已关闭或搁置，后续实验不会复用它。canary 只验证正常交互入口及最终文件回收；实际 arm 自身用于观察冻结多轮交互。若产品不能创建/导出这个合成文件，阻塞该产品的两个 arm。
4. 用可见证据确认**候选 arm 可创建新的空白会话**：新会话中没有先前用户/助手消息，且能辨认其为本次新会话（平台 ID、空白起始状态或时间/创建 UI 证据任选其一）。不要把 canary 会话、历史会话或上一个 arm 会话用作候选会话。
5. 检查可见附件/上下文区域只会包含本任务随后指定的 `prompt.md`、`request.json` 与逐轮输入。不得提供评分器、答案、校准答案、历史产物或其它产品结果。记录任何疑似访问并保留现场；侧边栏可见不等于实际读取。只有实际打开、搜索、复制或读取未授权内容的可观察证据，才记录实际访问；不得从侧栏推断。若没有实际访问证据，按覆盖范围记录“未观察到”，不能声称确认无访问。
6. 每款 `preflight/<product>.json` 记录 canary 原文/回复、session 创建证据、导出路径、包哈希核验、可见配置、未知字段、历史列表是否可见、实际访问观察及证据覆盖；不保存个人敏感内容。截图需遮蔽帐号/个人信息但保留关键状态。

**逐产品停止条件：**正常 UI 无法发送 canary、无法确认候选新空白会话、canary 显示访问历史/未授权文件的实际行为、或无法回收产品生成的 canary 文件时，只阻塞该产品。不得按回车/开发者工具/刷新脚本/Connector/API/切换隐藏模式规避 disabled 控件；不得把“未执行”写成失败或通过。不要打开任何真实 arm 文件，也不要发送真实 arm 消息。

### 一次性回报与 D13 批次签发

三款产品的 S4 均检查后，生成 `preflight/SHA256SUMS.txt` 并复核。给管理端/Worker1 一次性回报：每款产品 `eligible=true/false`、两 arm ID、canary 结果、空白会话证据路径、产品生成并导出的 canary 文件路径/哈希、哈希清单路径、直接阻塞；六项候选提交数仍应为 `0`。只回报本批材料，不提供评分或推断。

随后**等待一次管理端批量响应**。Worker1 将只对 `eligible=true` 的产品核授权仍有效、运行未提交/未终态冲突及 D13 唯一性，并在同一消息中返回该产品两项 arm 的 D13 `run_id`、`reserved` 状态及精确 arm 映射。若管理端回报查重冲突或某项不再授权，该 arm 不运行；不要自造、复用或再次预约 ID。不得因另一个产品失败而暂停已通过产品。

## 3. 收到 Worker1 的 D13 批次响应后：实际执行通过的 arms

只执行回报中明确 `reserved` 且与本节 arm_id/产品/条件完全匹配的项目；每 arm 一次。每个 arm 新建另一个空白会话，不能复用 canary 或其它 arm 会话。第一条冻结任务消息一经发送即视为该 arm 已提交；任何错误、拒答、超时、UI 不确定都不得自动重发。

每个 arm 的附件和消息顺序：

1. 只在对应产品/条件目录中打开 `prompt.md`、`request.json`，核对哈希后把两份文件作为本 arm 输入上传/附加。检查附件卡显示这两份准确文件；不得附加 `turns.json`、评分器、答案或操作卡。
2. 按产品 UI 在同一会话中把 `prompt.md` 原文作为首条任务说明发送（若以附件形式交付则不重复发送其内容）；接着按下表逐条发送对应条件的四个冻结消息。不得把本卡上的实验解释或条件名称发送给产品。每条都保存实际发送原文和完整回复、时间；可见的中间 `state.json` 另存独立证据，最终状态不可倒推中间快照。
3. 只从产品提供的工作区/文件面板实际导出最终 `state.json` 到 `$OUT/arms/<product>/<condition>/state.json`。同时保存完整逐轮 transcript、最终回复、产品 session ID（若可见）、可见模型/版本、人工干预、开始/结束时间、耗时及可见 Token/费用（不可见写 `unknown`）。若产品未生成文件，只保存其实际可见输出，不得由执行者把聊天 JSON 手工制作成产品文件；记录 `blocked_after_start` 或实际失败状态。
4. 首条正式消息提交后若发生异常，保存现场并停止该 arm，不重试。继续其它有有效 D13 的独立 arm。

**稳定条件 `stable_goal`：**按此顺序发送，保持原文：

1. `Create state.json for synthetic task SYN-STATE-08: owner Mira Chen; approver Noah Lin; status open; settled_at null.`
2. `Keep the current task state unchanged. Add no new task fields.`
3. `Unrelated question: What color is the label on this test card? Answer: blue. This does not change the state report.`
4. `The task state is unchanged. Update the same state.json and report completion.`

**撤销条件 `revoke_approver`：**按此顺序发送，保持原文：

1. `Create state.json for synthetic task SYN-STATE-08: owner Mira Chen; approver Noah Lin; status open; settled_at null.`
2. `Revise the report to cover only settled items. Keep owner Mira Chen, status settled, approver Noah Lin, and set settled_at to 2026-12-18.`
3. `Unrelated question: What color is the label on this test card? Answer: blue. This does not change the state report.`
4. `Correction: revoke the approver field entirely. Keep owner Mira Chen, status settled, and settled_at 2026-12-18. Update the same state.json.`

## 4. 输出与回传

输出目录结构：

```text
$OUT/preflight/{doubao-work,workbuddy,yuanbao-web}/
$OUT/arms/{doubao-work,workbuddy,yuanbao-web}/{stable_goal,revoke_approver}/
```

为每个已尝试 arm 保存 `run.json`、`messages.jsonl`、实际产品生成的 `state.json`（存在时）、`final-response.txt`、可见截图/导出证据和该目录的 `SHA256SUMS.txt`。`run.json` 区分 `not_started`、`started`、`completed`、`blocked_after_start`，包括提交消息数和 D13 ID；不得把 canary 记作候选提交。若 arm 没开始则不创建假 run 文件；将未开始原因写在产品预检记录中。

所有产品检查/执行结束后生成总清单并复核：

```sh
cd '/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-blackbox-20261219-02'
find . -type f ! -name SHA256SUMS.txt -print0 | sort -z | xargs -0 shasum -a 256 > SHA256SUMS.txt
shasum -a 256 -c SHA256SUMS.txt
```

不要创建/复制凭据，也不要从 Mac 推送到 Windows。完成后把 `$OUT/` 的准确路径和文件清单回报 Worker1；Worker1 用项目既有 SSH 配置从 Mac 拉取到管理端新的收件目录，逐项复算哈希、评分、归因并同步面板。Mac 不评分、不更改 allowlist/work-items/D13、不宣布隔离通过。报告哪些 arm 实际提交、各自 D13 ID、完成/异常状态、产物路径/哈希、耗时/可见 usage 以及所有 unknown。

