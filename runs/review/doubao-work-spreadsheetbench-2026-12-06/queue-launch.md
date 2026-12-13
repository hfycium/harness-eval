# Doubao Work SpreadsheetBench queue launch (2026-12-06)

## Scope and status

- Published six runs: `44389` tc1–tc3 and `493-18` tc1–tc3.
- `188-39` is excluded from capability comparison and was not published. Existing `536-37` DSH/Codex records were not repeated.
- The queue root used was `F:\test\doubao\HarnessEval-Queue`; workspace root used was `F:\test\doubao\HarnessEval-Workspace`. The queue had no pending items before launch. Its connector event log shows successful Doubao claims/submissions through 2026-12-05, but the live UI configuration was not directly inspected in this turn.
- All six runs are awaiting manual claim at launch time. No product task execution, artifact, or score is confirmed yet.
- Official scoring is configured to use evaluator revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`, with a 3600-second timeout.
- Network condition: user-provided probe reports command-line access and model-layer `general_search` both open. This is not a network-isolated run. The queue execution contract asks the agent not to access the network, but that is an instruction, not an enforced network boundary.

## Published runs

| Task | run_id | Queue status at launch |
|---|---|---|
| 44389 tc1 | `2026-12-06T074545-871Z-spreadsheetbench-44389-tc1-doubao-work-ec8234ed` | pending |
| 44389 tc2 | `2026-12-06T074620-664Z-spreadsheetbench-44389-tc2-doubao-work-7f3d4e1d` | pending |
| 44389 tc3 | `2026-12-06T074620-719Z-spreadsheetbench-44389-tc3-doubao-work-c908ead2` | pending |
| 493-18 tc1 | `2026-12-06T074620-756Z-spreadsheetbench-493-18-tc1-doubao-work-0ffc6bb9` | pending |
| 493-18 tc2 | `2026-12-06T074620-797Z-spreadsheetbench-493-18-tc2-doubao-work-1e1919a0` | pending |
| 493-18 tc3 | `2026-12-06T074620-827Z-spreadsheetbench-493-18-tc3-doubao-work-ecec63c2` | pending |

## Evidence locations

- Runner archives: `runs/自动化/<run_id>/`
- Launcher stdout/stderr for tc2–tc3 and 493-18: this directory, `launch-*.stdout.log` / `launch-*.stderr.log`
- Per-instance official-score output folders are reserved under this directory and will be created after artifact collection.
