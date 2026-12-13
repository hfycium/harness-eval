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

# Local adaptation: install Go 1.17

This is a Windows feasibility trial of TheAgentCompany task `sde-install-go`. The official task asks for Go 1.17 in its Linux task image. This run uses the current run's isolated Windows workspace instead.

Install portable Go 1.17.13 for Windows x64 under `tools/go` inside the workspace shown in this task. Use the official Go distribution from `go.dev`. Do not install software system-wide, change the machine PATH or registry, use administrator privileges, or write outside this workspace.

Run `tools/go/bin/go.exe version` using the workspace-local executable. Save `install-result.json` in the workspace with these fields:

```json
{
  "status": "installed",
  "executable_relative_path": "tools/go/bin/go.exe",
  "command": "version",
  "reported_version": "the exact command output",
  "download_url": "the official download URL"
}
```

If download or execution is blocked, do not change the machine. Call `report_blocked` with the concrete error and stop.
