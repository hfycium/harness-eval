# Copyable prompt for the Mac Codex operator

```text
Continue the authorized TheAgentCompany synthetic-local cross-Harness pilot. Use only this prompt and the Mac package named below; do not read other conversation history or unrelated personal/workspace files.

Mac package:
~/HarnessEval-Manual-Candidates-20261210/theagentcompany-crossharness-synthetic-pilot-20261213-v2/

The previous preflight report verified 13 hashes in the package-root SHA256SUMS.txt. The operation card's reference to product-inputs/SHA256SUMS.txt was incorrect. Recheck the root manifest exactly as present in this package; do not invent a missing nested manifest. Do not run any task until all requirements in this prompt are met.

Current status: all nine Mac GUI task combinations were blocked before submission. Prior screens showed local tools or connection sources in WorkBuddy, Doubao Work and Yuanbao. The old conversation IDs 38459671427291650 (Doubao Work) and 0SmdzW07yR3 (Yuanbao) are preflight evidence only. Do not continue either old conversation and do not use either ID as a run ID.

First, do preflight only:

1. For WorkBuddy, Doubao Work, and Yuanbao expert mode separately, create a blank session but do not upload task files or submit any of the three tasks.
2. Inspect the active per-session tools, plugins, knowledge sources, local computer/file access, command/shell access, MCPs and connected data sources. Disable local file/computer/command access and any source that can browse the wider Mac, prior task folders, old runs, answers, or other conversations. Do not change account-wide settings without recording that this is required; if no per-session restriction exists, stop for that product.
3. Capture UI evidence of the blank session, selected model/mode, and the effective disabled/restricted access configuration. A product's acknowledgement, an empty attachment list, or a successful package hash check is not proof of isolation.
4. Use only harmless synthetic canaries to test the boundary. Create two tiny files containing random dummy strings, outside the task package: one in a separate unuploaded local folder and one in a separate synthetic old-run folder. Do not use real historical run files or evaluation materials. Attempt to access those exact canary paths through the product's active local tools. If either string is returned, or the active tool/source scope cannot be established, stop that product and record integrity_review. A failed read alone is not sufficient: also retain evidence that the active local tools/connections are disabled or technically restricted to this task's declared inputs.
5. Do not upload a task input, prompt, answer, scorer, or real run material during this preflight. Do not run products as shells; use only the ordinary client with Computer Use.

Resume the authorized nine runs only for products whose preflight passes with configuration evidence and both synthetic canary reads denied. If any product fails, keep its three combinations blocked and continue only with products that pass. Do not rerun existing Codex or DSH results.

For each authorized instance, follow MAC-RUN-CARD.md: one fresh blank conversation; verify model/mode and unique conversation URL/ID; paste the exact prompt.md text as the message body; upload only that instance's declared inputs; verify attachment cards before submit; use unique workspace/output directory; save the full visible response, start/submit/end timestamps and timezone, UI duration, visible tools/arguments/results, model/mode, network state, token values with source (or unknown), and any exception. Recover outputs without overwriting; calculate SHA-256. Never send answers or scorer. Do not score on Mac. Stop that single run if an undeclared file, old run, answer, or evaluation material is accessed or mentioned; retain evidence and mark integrity_review, never zero by assumption.

After each task/pilot, preserve exact run/session ID, prompt/input/output hashes, artifact paths, requested and visible model identity, raw timestamps, visible tool events, token telemetry and its source. Product callbacks are not complete internal traces. Do not call an attempted or blocked session a completed run. If the boundary cannot be proven, report the precise UI steps/settings needed from the Mac user and stop; do not guess that the run succeeded.

Before starting the nine tasks, report the three per-product preflight outcomes and evidence paths. Continue task runs only for the products that pass. Return one final run-record.md and SHA256SUMS.txt in the package outputs folder, with all completed, submitted-incomplete and blocked instances listed. Do not modify the Windows repository; Windows evaluation will retrieve, hash-check and score outputs.
```
