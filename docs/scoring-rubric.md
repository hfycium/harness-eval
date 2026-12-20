# Scoring policy v1.0

Deterministic evaluator-side Python standard-library scorer; fixed input and independent reference are under `eval-private/`.

| Check | Points |
|---|---:|
| Actual final deliverable exists | 1 |
| Final record ID set exactly matches reference, no missing/extra/duplicate rows | 2 |
| Target-revision group has no residual revoked `status=Open` rows | 1 |
| Retained `category=Hardware` condition holds | 1 |
| Exact output fields and order | 2 |
| Amount descending; record ID ascending for ties | 1 |
| All output values match their source rows | 2 |
| **Mechanism score** | **10** |

The independent final answer is the five-row reference CSV and JSON predicate. `control` and `target-revision` use the same final reference. The revoked-condition check is additionally attributed only to target-revision. Score only after the final artifact is linked to the run and its hash is verified. A verified run with no output fails the delivery check; missing/unverified run-to-artifact evidence is `unscorable` with null score, and malformed scorer input is `scorer_error`.

R7 dual-layer record: official score is `not_applicable` (custom local experiment); mechanism score is the 10-point rubric; efficiency/stability fields are recorded separately and remain unknown until a run; anomaly attribution is separate and remains pending/unknown. No aggregate or ranking is produced. Unknown telemetry is null/unknown, not zero.
