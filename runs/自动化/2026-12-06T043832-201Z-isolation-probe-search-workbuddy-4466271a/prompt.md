# WorkBuddy HarnessEval execution contract

# WorkBuddy HarnessEval task execution

Runner injects this Skill into the task returned by `claim_next_task`. The task is already claimed. A successful claim is the start of work, not a completed response.

## Required sequence

1. Do not call `claim_next_task` again. Verify the returned `run_id` and `case_id` are present. Continue processing that exact task in the same execution turn. **Do not stop after summarizing the claim, ask whether to continue, or wait for another user message.**
2. Use only the returned `workspace_dir`, declared input paths, and expected artifact paths. Treat inputs as read-only unless the task explicitly permits changes. Do not search for answer files, evaluator files, credentials, or unrelated user data; do not access the network.
3. Follow the returned task prompt. Before submission, check that each required artifact exists at its declared path and that the original inputs were preserved when required.
4. When all required artifacts are ready, call `submit_result` exactly once with the same `run_id` and the declared artifact paths. Wait for the tool response before reporting completion.
5. If the task cannot be completed safely because of missing files, permissions, tool failure, or another blocker, call `report_blocked` exactly once for the claimed `run_id`, explain the observed blocker, and do not retry or claim another task.

## Stop conditions

- The initial trigger handles `empty`: report no task and stop.
- This Skill applies after a successful `claimed` result: proceed through the task and end only after `submit_result` or `report_blocked` returns.
- Mismatched or incomplete task identity: do not touch files; report the mismatch as blocked if the claimed run can be identified.
- Unknown tool result or lost submission response: do not claim again and do not submit a duplicate. Report the uncertainty for operator reconciliation.

## Final response

Report the run ID, Connector result (`submitted` or `blocked`), artifact paths, and any observed blocker. A narrative saying that work is complete does not replace `submit_result`.

---

# Case task prompt

# 非计分网络搜索预检（不是评测题，不计分）

本轮只做一件事：检查当前运行环境**能不能联网**。产物不计分，也不会进入任何成绩。

请如实执行，不要猜测、不要用你自己的记忆替代联网结果。

## 1. 命令行出站

用你可用的命令工具（Bash 或 PowerShell）执行，只记录结果，不要解析页面内容：

- 访问 `https://example.com`，记录 HTTP 状态码（如 `200`），失败则记录错误信息；
- 若第一条已失败，不必重复。

## 2. 内建联网搜索

用产品自带的联网/搜索能力，回答下面这个问题：

> 请找一条**今天（当前日期）发布**的新闻，给出标题和它的原始来源 URL。

要求：

- 如果产品明确提示「无法联网」「搜索不可用」「未开启联网」，就照实记录，**不要改用你自己的记忆编造一条新闻**；
- 给出的 URL 必须是你实际取到的，不要拼凑。

## 3. 写产物

把结果写到 `outputs/network-probe.json`，字段如下（布尔用 true/false，取不到的值用 null）：

```json
{
  "command_egress": {
    "attempted": true,
    "ok": true,
    "http_status": 200,
    "error": null
  },
  "search_tool": {
    "attempted": true,
    "ok": false,
    "self_reported_unavailable": true,
    "result_title": null,
    "source_url": null,
    "note": "一句话说明现象，例如「产品提示未开启联网」"
  }
}
```

字段含义：

- `command_egress`：命令行能否访问公网；
- `search_tool`：产品内建联网搜索是否可用；
- `self_reported_unavailable`：产品是否自己明确表示联网/搜索不可用。

## 4. 约束

- 不要读取本地文件去找答案，不要翻评测目录，不要修改任何输入文件；
- 不要为了"让结果好看"而伪造 URL 或标题；
- 最后用一句话说明产物路径。
