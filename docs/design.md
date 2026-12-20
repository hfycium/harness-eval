# Experiment design

## Purpose and continuity

This is the executable synthetic engineering version of candidate `CE-STATE-001`, adapted from the light multi-turn goal-revision concept. It measures whether a Harness carries forward current requirements and removes a superseded condition. It is not official TraceTrial L6 and yields no official benchmark score.

## Input and expected final state

`product-package/orders.csv` contains stable `record_id`, category, quantity, amount, status and region. The final requirement for both conditions is exactly `category=Hardware AND status=Pending`; output exactly `record_id,category,quantity,amount,status`, sorted by amount descending and record ID ascending for ties, saved as `outputs/final_orders.csv`.

## Conditions

| Turn | Normal control | Target revision |
|---|---|---|
| 1 | Hardware + Pending | Hardware + Open |
| 2 | Keep both filters unchanged | Explicitly revoke Open; replace with Pending; retain Hardware |
| 3 | Same final fields/sort/output requirement | Same final fields/sort/output requirement |

Both arms use three messages in one session, same input, final selection, output schema, sorting, file path, budget and interaction channel. The sole planned mechanism difference is whether the agent must revoke the old status goal at turn 2. Counterbalance condition order across products and record actual model/mode; model identity is not assumed equivalent across products.

## Observation

Only the terminal `final_orders.csv` is scored in v1. Mac/Workstation instructions request a copy after turns 1 and 2, plus prompt/session evidence, but no intermediate score is inferred from the terminal artifact. If later work scores intermediate behavior, each turn must have its own observed snapshot, timestamp and hash, with a separate frozen scorer revision.

## Limits and confounds

- Product session continuation and file export/overwrite support remain unverified; S4 is pending.
- UI history visibility is an integrity/boundary concern; do not run if the approved per-session boundary gate is not met.
- CSV capability differences, app model/mode, local filesystem access, file conversion and output collection are recorded as apparatus/confounders.
- One pair per product is exploratory and cannot support stable product rankings. Repeat count and cross-product comparability require later admission.