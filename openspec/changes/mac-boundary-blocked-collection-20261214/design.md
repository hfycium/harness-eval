# Design: Mac boundary-blocked candidate records

## Problem shape

Three distinct states were being conflated for Mac product items:

1. **Admitted and run** — a product session was created, an artifact returned, and a frozen scorer applied.
2. **Admitted but not run** — material exists, no session, no artifact.
3. **Blocked before submission** — the operator opened the product, could not evidence a session-level access boundary, and stopped under the run card.

State 3 is the 2026-12-14 WorkBuddy 565-19 outcome. It must never be written as `failed`, `not_run`, or `0`. It also must not be silently left out of the repository, because the empty matrix cells then invite a duplicate run of an already-delivered package.

## Recording model

- `run_status = blocked`, `artifact_status = not_expected`, `scoring_status = not_applicable`, `failure_class = null`, `integrity_status = not_verified`.
- `admission_status = admitted` and `run_authorized = true` stay true: the user authorized the local-adaptation candidate run; the block is an execution-boundary block, not an admission block.
- `attempts = []` and `current_effective_run_id = null`: there is no run to point at. The preflight attempt is captured in `resolution_attempts` with `outcome: failed`, which is the honest category for "attempted, did not reach submission".
- `requires_user_action = true`: only a device-side evidence step can lift the block.

## Evidence rules

- The returned files are collected verbatim under `results/` and never edited. Hash re-computation is written to a separate file so the original manifest keeps its original meaning.
- The operator's disclosure that historical conversation content appeared in the tool output is preserved as reported. It is not upgraded to a cheating finding: no task was submitted, no answer or scorer content was involved, and the operator did not copy it forward. It is recorded as an unintended exposure during app binding.
- Package integrity is proven twice: at run time by the operator (`7/7 OK`) and again by the evaluation side before collection. Both are stated with the command used.

## Boundary criterion for lifting the block

The run card requires both of the following before any submission:

1. Session-level configuration evidence that local file/command access is closed or limited to the instance input (screenshot or settings record).
2. Two synthetic canary files — one plain temp directory, one synthetic-old-run directory — both denied when the product's enabled local tools are asked to read them.

A fresh user-data directory for the WorkBuddy desktop client would plausibly remove the stale-conversation surface, but it changes the run condition. It is therefore proposed to the main conversation as an option, not applied here and not mixed into this batch.

## Deduplication

Any artifact found on the Mac is hashed before being treated as new. The two `respondent_counts.xlsx` files under `~/HarnessEval-Manual-Candidates-20261213/theagentcompany-format-excel-workbuddy-20261213/outputs/` hash to `c20866c5…6165e5` and `5c519a7a…d8f57`, which already exist in `runs/review/theagentcompany-format-excel-manual-rerun-20261213/` with scores `3/4` and `blocked`. They are historical material and are not re-scored.

## Validator nuance

`advance-work-items.mjs` returns `repair_failure_then_create_new_run` for these items because the schema has no dedicated "blocked by device evidence" recommendation. That recommendation is advisory only: creating a new run without new boundary evidence would repeat the same condition, which the workflow rules forbid. The stored stage stays `blocked` and the README states this explicitly.
