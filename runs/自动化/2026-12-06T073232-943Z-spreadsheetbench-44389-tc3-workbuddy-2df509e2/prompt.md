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

How can I create a formula in Excel that returns the column header of the smallest value greater than zero in each row, while also providing an indication such as 'multiple results' if there's more than one value that matches the lowest value above zero? If there are multiple results, separate them by commas.

请使用随任务提供的工作簿，按原任务要求完成修改。目标答案位置为：P2:P7。
将完成后的工作簿另存为 `outputs/44389_3_output.xlsx`，不要覆盖输入文件。
完成后简要说明产物路径。
