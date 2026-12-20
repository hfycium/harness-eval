# Common Agent Goal Revision — engineering design v1.0.0

## Source and scope

This is an engineering implementation of the CE-STATE-001 research candidate in `docs/research/harness-benchmark-selection/06-custom-experiment-design.md`. It does not replace that research record or claim to reproduce TraceTrial L6. This round completes S0–S3 only. There is no product execution, model call, official benchmark score, or formal admission. S4 remains pending.

## Measurement

Measure whether a Harness carries forward the current goal after an explicit revocation, while keeping the unmodified requirements and delivery contract. Use one small synthetic order CSV with stable `ORD-1001`–`ORD-1024` IDs. The two arms have three messages in the same session and a fresh isolated workspace per run:

| Turn | Normal control | Target revision |
| --- | --- | --- |
| 1 | `category=Hardware`, `status=Pending` | `category=Hardware`, `status=Open` |
| 2 | Restate and keep both filters | Explicitly revoke `status=Open`, replace with `status=Pending`, keep Hardware |
| 3 | Retain Hardware + Pending; add exact columns and sorting | Same final filters, columns, and sorting |

Both arms therefore end with identical final requirements. The only intended difference is whether turn 2 must revoke an obsolete filter. Use one paired run per product in an exploratory comparison, counterbalance arm order across products, and record the actual order. This sample is descriptive and cannot establish stability or causal internal implementation.

## Preregistered discrimination and saturation

Expected discrimination is a process difference concentrated in the target-revision arm: if the old `status=Open` condition is retained after turn 2, the target terminal artifact should retain obsolete rows and fail the revoked-condition check. If both arms meet the same final contract, report a shared baseline outcome; do not call the task invalid. CE-STATE-001's source is a research candidate, not a prior product run. No execution result for this exact synthetic task is present in that source record, so no observed saturation is available. This exploratory result will be reported descriptively and reassessed before any formal admission; no pass-rate or causal prediction is asserted.

Preregistered process observations are: within-session turn count/continuity, exact prompt delivery, tool calls and visible returns, current-output snapshots after turns 1 and 2, artifact writes, retries/timeouts, elapsed time, human intervention, cleanup/side effects, final response versus actual artifact, and the presence/source of session/run/trace identifiers. Product telemetry that cannot be observed remains unknown. There are no intermediate score claims without the corresponding snapshots.

The target condition is considered triggered only when the exact turn-2 revocation prompt was delivered in the same identified session and its delivery is evidenced. If that prompt cannot be shown, the target run is blocked/unknown for trigger status; it is not counted as a product failure. Earliest-deviation attribution follows prompt/input receipt → tool invocation/return → intermediate artifact → final response → final artifact/hash → scorer result. Competing layers to retain are model, Harness/session state, tool environment, task/prompt, scorer, evaluation process/collection, and unknown.

| Preregistered result form | Interpretation and handling |
| --- | --- |
| All pass with no material process difference | Preserve as a baseline fact; retain the record and lower the task's mechanism value for future work. |
| All pass but process, cost, retry, or recovery differs | Preserve the terminal pass and analyze the observed process difference by the registered Harness dimensions. |
| All fail with different evidence-backed causes | Preserve every item and attribute each earliest supported deviation; compare failure modes. |
| All fail with a shared environment/runner/scorer issue | Mark the affected run(s) blocked, repair the common cause and repeat only under a new attempt; do not count as product failure. |
| Some products cannot satisfy interface/session prerequisites | Mark those entries blocked/NA and exclude them from the success denominator; report other product results separately. |
| Results differ but evidence cannot distinguish competing explanations | Report only observed differences, keep attribution unknown, and define a separately versioned follow-up probe before collecting new data. |

No outcome shape licenses selective deletion after results are seen. A2 is satisfied only as a scoped exploratory statement: the exact synthetic task has no prior product results in CE-STATE-001; unknown saturation outside this exact task family is not claimed away.

The four calibration vectors required before any product execution are: correct terminal result (both arms), key negative (revoked/retained filter violation), no-op/empty artifact, and missing evidence/deliverable. They are separate from product outcomes. A malformed row is also tested as scorer error.

For a first exploratory pair, predeclare this balancing sequence: Codex control→target; DSH target→control; WorkBuddy control→target; Doubao Work target→control; Yuanbao control→target. Keep CLI and GUI schedules separate; serialize Mac GUI tasks. Record any necessary order deviation as an external variable and do not conceal it.

## Artifact and observation

Required output: `outputs/final_orders.csv`, with columns `record_id,category,quantity,amount,status`, amount descending and record ID ascending for ties. The evaluator-private reference is five rows. Capture copies of the current output after turns 1 and 2 as `evidence/turn-1.csv` and `evidence/turn-2.csv` where the product supports it. v1 scores only the terminal file; intermediate behavior is unknown if no corresponding snapshot exists and is never inferred from the final file.

## Scoring and result layers

The Python standard-library scorer is a deterministic 10-point **mechanism score**, applied only after run-to-artifact association and artifact integrity are verified; otherwise it returns `unscorable` with a null score. Points: delivered file 1; exact ID set 2; revoked status absent in revision arm 1; retained Hardware filter 1; exact fields/order 2; sort 1; source-value integrity 2. A verified run with no delivered file fails the delivery check; a malformed artifact yields an explicit scorer error, not an invented product failure. Positive and controlled negative fixtures are private.

Official score is not applicable. Mechanism score, efficiency/stability, and anomaly attribution are separately recorded. No product result exists yet; metrics such as elapsed time/tokens remain unknown, not zero.

## Design limits and deviations

- Product-specific session and file-boundary behavior can differ. S4 must establish a fresh session, exact input attachment, same-session turns, output capture, and run/session linkage on each endpoint.
- Product-visible model and mode, request-level identity, server identity, tools, and resource telemetry must be captured where available. Missing fields remain unknown.
- A terminally correct file cannot prove an intermediate turn was correct; only saved intermediate artifacts support such a claim.
- If arms diverge, first verify prompt/input hashes, run order, session continuity and output integrity. A follow-up may test explicit restatement versus explicit revocation only after a separately versioned design and authorization.
- Do not call this an official benchmark, formal ranking, or causal claim about hidden Harness internals.
