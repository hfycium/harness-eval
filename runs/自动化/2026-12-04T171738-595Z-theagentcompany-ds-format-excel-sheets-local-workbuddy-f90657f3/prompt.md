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

# 任务：整理并格式化工作簿

请打开输入文件 `inputs/respondent_counts.xlsx`。以 `unformatted` 工作表为来源，创建名为 `formatted` 的工作表，复制全部单元格内容和原有格式。

只修改 `formatted` 工作表：

1. 将原题指定的表头单元格 `A3, B3, B5, C3, C4, D4, D5, E5, F3, F4, G4, G5, H5, I3, I4, J4, J5, K5` 填充为 sky blue（`#87CEEB`）。
2. 将 `formatted` 工作表 `A3:K21` 中所有非空单元格水平居中。
3. 保持 `unformatted` 工作表不变，并保留目标表其他单元格的原填充。

将完成后的工作簿保存为 `outputs/respondent_counts.xlsx`，不要覆盖输入文件。完成后说明产物路径。
