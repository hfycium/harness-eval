# WorkBuddy SpreadsheetBench queue launch (2026-12-06)

## Scope and status

- Published six individual WorkBuddy queue runs: `44389` tc1–tc3 and `493-18` tc1–tc3.
- `188-39` is excluded from capability comparison and was not published.
- Existing DSH/Codex results for `536-37` remain unchanged; this batch does not repeat it.
- This is a **network-enabled observation**. WorkBuddy's latest probe was `egress_allowed`; do not combine these runs into a same-network-condition ranking with the network-restricted DSH/Codex runs.
- All six are pending manual WorkBuddy claim. No product has executed these tasks and no scores exist yet.
- Each runner uses the fixed official evaluator revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2` and 3600-second timeout.

## Published runs

| Task | run_id | Queue status |
|---|---|---|
| 44389 tc1 | `2026-12-06T073124-647Z-spreadsheetbench-44389-tc1-workbuddy-04f919db` | pending |
| 44389 tc2 | `2026-12-06T073232-917Z-spreadsheetbench-44389-tc2-workbuddy-2d1aab46` | pending |
| 44389 tc3 | `2026-12-06T073232-943Z-spreadsheetbench-44389-tc3-workbuddy-2df509e2` | pending |
| 493-18 tc1 | `2026-12-06T073232-980Z-spreadsheetbench-493-18-tc1-workbuddy-3af73e03` | pending |
| 493-18 tc2 | `2026-12-06T073233-015Z-spreadsheetbench-493-18-tc2-workbuddy-381097ad` | pending |
| 493-18 tc3 | `2026-12-06T073233-064Z-spreadsheetbench-493-18-tc3-workbuddy-8a61252c` | pending |

## Old pending tasks moved to expired

After confirming WorkBuddy had exited and both tasks were still pending and unclaimed, the guarded queue command moved these records to `queue/expired/`. It preserved the JSON records; it did not delete them.

- `2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3`
- `batch-2026-12-04T172504-862Z-fa989c5c-001` (`theagentcompany-sde-install-go-windows-local`)

## Corrected launch attempt

The first 44389 tc1 publication used a malformed evaluator revision argument. It remained unclaimed, was moved to expired, and its waiting Runner was interrupted. No product execution, artifact, or score resulted. The corrected tc1 run is the first row in the published-runs table above.

## Evidence locations

- WorkBuddy queue: `F:\test\workbuddy\HarnessEval-WorkBuddy-Smoke\实机预备\queue\queue\pending/`
- Runner archives: `runs/自动化/<run_id>/`
- Launcher stdout/stderr for tc2–tc3 and 493-18: this directory, `launch-*.stdout.log` / `launch-*.stderr.log`
- Official score output folders are reserved under this directory and will be created after each artifact is collected.

## First manual claim attempt

The user made one `claim_next_task` call and received `{"status":"empty"}`. No task was claimed, executed, or submitted. On recheck, all six SpreadsheetBench tasks remained in the expected `F:\test\workbuddy\HarnessEval-WorkBuddy-Smoke\实机预备\queue\queue\pending/` directory. That queue's `connector.jsonl` had no new claim event after 2026-12-04, so the active WorkBuddy Connector likely points at a different queue root or was not reconnected to this one; its active configuration has not been directly inspected. Do not retry claiming until the WorkBuddy Connector's `HARNESS_EVAL_WORKBUDDY_QUEUE_ROOT` is confirmed to equal `F:\test\workbuddy\HarnessEval-WorkBuddy-Smoke\实机预备\queue` and the Connector is reconnected. The six runs remain pending; no republish is needed.
