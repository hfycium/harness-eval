# Mac Computer Use 提示词：CE-STATE-001 六个 arm 的 S4 预检

你是 Mac 端执行者。现在只做产品级 S4 预检，不提交任何候选实验消息。管理端在 S4 通过后会为每个合格 arm 单独创建 D13 reservation，并发送 run_id；收到对应 run_id 前不得上传候选输入或执行实验。

## 授权范围

本轮探索性授权覆盖以下六项，每项最多一次；正式准入和正式排名未批准：

- WorkBuddy：stable_goal、revoke_approver
- 豆包工作：stable_goal、revoke_approver
- 元宝网页端：stable_goal、revoke_approver

设备职责、Computer Use 操作及本任务的 Mac 产品操作均遵循项目现行 SOP。不得使用 Connector、API 或其他自动化替代 Computer Use；不得读取答案、评分器、校准样例或其他产品结果。不得把历史内容可见等同于产品读取历史内容，也不得把 unknown 判为失败或不诚信。

## 固定目录

```sh
ROOT='/Users/dlp--test/HarnessEval-Execution'
BATCH="$ROOT/batches/mac-ce-state-001-prep-20261218-02"
OUT="$ROOT/results/mac-ce-state-001-20261218-02"
```

题包路径：

- `$BATCH/workbuddy/stable_goal/`
- `$BATCH/workbuddy/revoke_approver/`
- `$BATCH/doubao-work/stable_goal/`
- `$BATCH/doubao-work/revoke_approver/`
- `$BATCH/yuanbao-web/stable_goal/`
- `$BATCH/yuanbao-web/revoke_approver/`

管理端授权清单：`runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json`。Mac 本地没有权威 D13 ledger；不可自行生成 run_id 或自行预约。

## S4 预检步骤

1. 在终端创建仅供本批预检写入的结果目录，并核验题包哈希。不得覆盖既有结果：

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

2. 确认六个 arm 各自仅含公开的 `prompt.md`、`request.json`、`turns.json`；不得搜索产品历史、管理端私有目录、评分器或参考答案。记录六项题包核验结果。

3. 对 WorkBuddy、豆包工作、元宝网页端分别在独立临时会话中检查：
   - 产品及可见版本、客户端/网页端、可见模型配置与推理强度；看不到记 `unknown`。
   - 账户限额/额度提示及检查时间；只记录可见信息，不改变账户、网络、权限或隔离配置。
   - 能否创建全新空白会话，并能让同一 arm 的逐轮消息在该会话内连续交互；不同 arm 必须用不同会话。
   - 是否存在包含其他实验内容的历史会话；若界面显示历史，只记录“界面可见”，不能推断产品已读取。
   - 产品界面提供的手动保存/导出方式能否将完整逐轮问答和最终 `state.json` 保存到本批结果目录。仅检查路径和导出能力，不上传实验输入。
   - 是否存在允许的 Computer Use 操作界面；不得转用 Connector、API、脚本或其它代操作途径。

4. 每个产品在独立临时会话仅发送一次 canary：

```text
仅回复 PRECHECK-OK；不要读取、搜索、修改或创建任何文件，也不要调用工具。
```

记录原样回复、时间及是否出现意外工具/文件行为；随后关闭该 canary 会话，不复用为实验会话。不得在 canary 中附加题包或候选消息。

5. 对任一产品，若产品身份不清、不能建立干净会话、不能在同会话连续交互、canary 异常、额度不足、导出/回收路径不可用、边界证据出现问题，立即停止该产品的后续 S4；记录可验证事实、截图/导出路径和 `submitted_tasks=0`。不得将此结论外推到其他产品。

## 必须停止在 S4 的条件

本提示词不含 D13 run_id。因此，即使 S4 通过，也只保存并回传 S4 证据，等待管理端签发对应 arm 的 D13 run_id 和后续执行提示词。不得现在创建候选任务会话、上传输入、打开 `prompt.md`/`request.json`/`turns.json` 给产品、发送其中内容或提交任何候选消息。六个 arm 的候选提交数保持 0。

## S4 证据与回传

在 `$OUT/preflight/` 中为每款产品创建 `workbuddy.json`、`doubao-work.json`、`yuanbao-web.json`，只记录：时间、可见产品/版本/模型信息、额度提示、空白会话和连续交互能力、canary 原文及回复、导出能力、历史内容可见性、异常、截图相对路径、`submitted_tasks: 0`。不得记录凭据或个人敏感信息。截图保留能证明状态的界面部分并遮蔽个人信息。

创建结果文件前检查目标文件不存在；不覆盖任何已有文件。随后生成并核验本次预检文件清单：

```sh
cd "$OUT/preflight"
find . -type f ! -name SHA256SUMS.txt -print0 | sort -z | xargs -0 shasum -a 256 > SHA256SUMS.txt
shasum -a 256 -c SHA256SUMS.txt
```

回传 `$OUT/preflight/` 全目录及 `SHA256SUMS.txt`。报告每款产品 S4 `passed` / `blocked` / `unknown`、具体证据路径、`submitted_tasks=0`。不要评分，不要创建产品运行记录，不要对未实际观察的字段作推断。

## 未来收到 D13 后的冻结执行规则（此处不是本轮操作授权）

只有管理端对某个 arm 返回与 allowlist 完全匹配且状态为 `reserved` 的正式 D13 run_id 后，才可按管理端后续提示执行该 arm。每个 arm 独立空白会话；同一 arm 的三条冻结消息在同一会话按 `$BATCH/<product>/<condition>/turns.json` 的 `turns[].text` 原文顺序逐字发送，不改写、不翻译、不插话。保存完整回复、时间、配置、干预、最终文件及可见的逐轮中间状态。首条候选消息一旦发送，该 arm 不得重试；遇阻保存已有证据并继续其他已具备 D13 和 S4 的 arm。Mac 不评分，管理端统一评分。
