# Workstation execution contract — pending S4

Applies to Codex and DSH on `/home/cvm-204/HarnessEval-Execution`. No model call or product execution is authorized by this package. Worker2/Worker3 or primary must separately authorize any product run after S4.

## Per-run layout

Use unique paths:

```text
batches/common-agent-goal-revision-20261216-01/<codex|dsh>/<control|target-revision>/<run-id>/package/
workspaces/common-agent-goal-revision-20261216-01/<product>/<arm>/<run-id>/
results/common-agent-goal-revision-20261216-01/<product>/<arm>/<run-id>/
archive/common-agent-goal-revision-20261216-01/<product>/<arm>/<run-id>/
quarantine/common-agent-goal-revision-20261216-01/<product>/<arm>/<run-id>/
```

Transfer a single arm folder and verify its SHA list and manifest before creating a run record. Attach only `orders.csv`; keep scorer/reference/calibration off the workstation product-readable path. Enter three prompt files as separate messages in the same product session. Preserve turn snapshots where possible; score only the returned final CSV. Use the existing `automation开发/workflow/workspace-manifest.mjs` for manifests and project transfer scripts for transport. Record absolute input/output paths, SHA-256, product/CLI version, configured and actual model metadata, reasoning effort, tool calls/results, exit status, retry/timeouts, timestamps, token data when available, session/run/trace IDs, workspace side effects, network setting, and human intervention. Unknown remains explicit.

## Gate and recovery

At S4, verify the installed runner and adapter version/hash, fresh isolated workspace, same-session turn support, model/mode visibility, collection and round-trip. Do not substitute a non-interactive one-shot command if it changes the three-turn interaction. On interruption, retain the partial run and create a new attempt ID; resume only from a recorded state and never overwrite returned artifacts. Quarantine malformed or mismatched returns and preserve both manifests. Report a blocked endpoint separately from a scored product result.
