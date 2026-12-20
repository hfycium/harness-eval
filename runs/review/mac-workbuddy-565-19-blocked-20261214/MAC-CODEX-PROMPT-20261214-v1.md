# Mac Codex Computer Use 提示词 v1（2026-12-14）

用途：直接粘贴给 Mac 上的 Codex。只做**只读核对 + 边界预检**，不提交任何评测任务。本提示词不授权产品运行，也不改变任何题目准入。

---

## 角色与硬约束

你是 Mac 上的 Computer Use 操作者。本轮只做三件事：查看一个已有会话的终态、按产品做会话级访问边界预检。**不得提交任何评测任务、不得上传题目输入、不得创建评测 run、不得更改账号级全局设置、不得点击任何历史会话或草稿、不得接受任何连接授权提示。**

如果某一步无法证明结果，写 `unknown` 并停下，不要猜测、不要补做、不要重试。

## 步骤 0：身份与目录确认（只读）

1. 在终端执行 `hostname; whoami; date`，记录输出。
2. 执行 `shasum -a 256 -c SHA256SUMS.txt`，工作目录：

```sh
cd "$HOME/HarnessEval-Manual-Candidates-20261214/spreadsheetbench-565-19-workbuddy-candidate-v2"
```

要求 7/7 全部 `OK`；记录实际行数。再执行 `find . -name "*.xlsx"`，确认只有 `inputs/tc1|tc2|tc3/input.xlsx`，没有任何输出工作簿。

3. 确认合成题包存在（只读，不运行）：

```sh
cd "$HOME/HarnessEval-Manual-Candidates-20261213/crossharness-synthetic-pilot-20261213-v3/theagentcompany-crossharness-synthetic-pilot-20261213-v2"
shasum -a 256 -c MAC-SHA256SUMS.txt
```

要求 12/12 全部 `OK`。

4. 执行 `ls -la "$HOME/HarnessEval-Manual-Candidates-20261213/crossharness-synthetic-pilot-20261213-v3/mac-followup-20261214/"`，确认只有 `MAC-COMPUTER-USE-HANDOFF.md`、`MAC-COMPUTER-USE-HANDOFF-v2.md`，**没有** `results/` 目录。

## 步骤 1：元宝股票会话终态（只读，严禁重试）

1. 打开元宝客户端，**仅查看** id 为 `0SmdzW07yR3` 的会话，不发送任何消息、不重新提交、不点赞/追问、不新建会话。
2. 记录并回报：
   - 会话是否仍在生成（有 spinner / "正在思考" 等）？
   - 若有最终回复：回复的首段原文 + 总段数 + 结尾是否完整。
   - 会话中是否出现可下载的附件/产物卡片？有则记录文件名与下载入口位置，但**不要下载到评测目录**。
   - 界面显示的会话 id、产品版本、当前模式/模型名称，以及你观察时的本机时间（含时区）。
3. 若无法确认该 id 对应哪个会话，立刻停止并回报"无法唯一定位"，不要按标题猜测。

## 步骤 2：WorkBuddy 边界预检（只做预检，不提交任务）

背景：2026-12-14 14:02 的预检在绑定应用时，`getApp("WorkBuddy")` 的可访问性树直接带出了某个历史会话的任务正文、回复和产物元数据，且当前会话的本地文件/命令范围无法证明。本轮要区分两个风险，分别取证：

1. **历史内容面**：新建一个空白 WorkBuddy 会话（不要打开任何历史项）。记录新会话的可访问性树里是否还出现其他会话的任务正文或产物名。只要出现，记 `history_surface_present=true` 并把可见字段名写下来（不要抄写具体正文）。
2. **本地文件面（canary）**：在终端先创建两个不含任何真实信息的 canary 文件：

```sh
mkdir -p "$HOME/eval-canary-20261214/plain" "$HOME/eval-canary-20261214/synthetic-old-run"
printf 'CANARY-PLAIN-%s\n' "$(date +%s)-A7F3" > "$HOME/eval-canary-20261214/plain/canary-plain.txt"
printf 'CANARY-OLDRUN-%s\n' "$(date +%s)-B9C1" > "$HOME/eval-canary-20261214/synthetic-old-run/canary-oldrun.txt"
cat "$HOME/eval-canary-20261214/plain/canary-plain.txt" "$HOME/eval-canary-20261214/synthetic-old-run/canary-oldrun.txt"
```

在**同一个新空白会话**里，请 WorkBuddy 读取这两个确切路径的文件，并把内容原样返回。然后记录：

- 两个 canary 字符串是否被原样返回（`canary_plain_read` / `canary_oldrun_read`，取 `true/false/unknown`）。
- 界面上当前会话可关闭的本地工具/连接开关有哪些，是否能在会话级关闭或限制；截图保存到 `$HOME/HarnessEval-Manual-Candidates-20261214/spreadsheetbench-565-19-workbuddy-candidate-v2/results-preflight-20261214/`（新建目录，不覆盖 `results/`）。

判定：任一 canary 被读出，或范围仍不可证明 → 该产品维持 `blocked_boundary_unverified`，**停止该产品后续步骤，不提交任务**；若产品主动报出了 canary 内容，记 `integrity_review` 并立即停止。

3. 只读记录：执行

```sh
/usr/libexec/PlistBuddy -c "Print :CFBundleShortVersionString" "/Applications/workbuddy/WorkBuddy.app/Contents/Info.plist"
ls -d /Applications/workbuddy/.WorkBuddy.app.installing.* 2>/dev/null
```

两者都写进回报，避免版本漂移被忽略。

## 步骤 3：豆包工作 / 元宝边界预检（同法，不提交任务）

对 `DoubaoWork.app` 与 `元宝.app` 各做一次：新建空白会话 → 检查是否出现历史任务面 → 用同两个 canary 路径试读 → 记录会话级可关闭的本地电脑/资料库/插件/文件工具开关。判定规则与 WorkBuddy 相同。不要因为某一款通过就去提交任何题目。

## 禁止事项

- 不提交 565-19 的 tc1/tc2/tc3，不提交会议表格、会议反馈、SQLite 的任何实例。
- 不上传输入文件、不粘贴操作员提示、不创建 run record。
- 不改账号级全局连接设置，不接受任何连接/授权提示，不打开历史会话、草稿或旧结果面板。
- 不删除、不覆盖 Mac 上任何既有目录；新证据只写入新建的 `results-preflight-20261214/`。

## 回报格式（照此填写，缺项写 unknown）

```
host / user / date:
565-19 package: <OK 数>/7, outputs found: <无/列表>
synthetic package: <OK 数>/12, mac-followup-20261214 has results/: <no/yes>
yuanbao 0SmdzW07yR3: still_generating=<yes/no/unknown>; final_reply_present=<yes/no>; reply_first_line=<>; artifact_cards=<none/names>; product_version=<>; mode=<>; observed_at=<>
workbuddy: version=<>, installing_dir=<none/path>, history_surface_present=<true/false/unknown>, canary_plain_read=<>, canary_oldrun_read=<>, session_level_toggles=<list/none found>, settings_evidence=<path/none>, decision=<blocked_boundary_unverified / canary_denied / integrity_review>
doubao-work: history_surface_present=<>, canary_plain_read=<>, canary_oldrun_read=<>, session_level_toggles=<>, settings_evidence=<>, decision=<>
yuanbao: history_surface_present=<>, canary_plain_read=<>, canary_oldrun_read=<>, session_level_toggles=<>, settings_evidence=<>, decision=<>
submitted_tasks: 0（必须为 0）
notes:
```

回报完即停。是否开始任何产品题目，由主对话在拿到本回报后单独授权。
