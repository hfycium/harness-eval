# Proposal: 177-6 revised-prompt Codex pilot

## Why

The earlier Codex pilot for SpreadsheetBench task 177-6 received a prompt that said to write zero for months without numeric values. A prepared unified prompt instead says to leave months blank when they contain no numeric values. The new three-instance pilot exposed a deeper issue: the pinned official answers use both numeric zero and blank for cells whose source month contains only nonbreaking spaces. The prompt alone cannot resolve this reference-answer inconsistency.

## Scope

- Run only Codex on the three prepared 177-6 instances using the revised prompt and pinned input revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`.
- Preserve each run ID, prompt/input hash, runtime condition, artifact collection state, and independent official per-instance comparator result.
- Inspect any remaining differences as prompt/answer ambiguity, execution, artifact collection, or content differences; do not overwrite the old runs or scores.
- Update the existing dashboard’s 177-6 status to show the new pilot and the unresolved reference inconsistency.

## Non-goals

- No five-product or formal comparison, task-level benchmark score, stable ranking, prompt change by product, or historical score rewrite.
- No changes to the official dataset, answers, comparator, shared Runner, or product connectors.

## Acceptance criteria

- The same revised prompt and corresponding input are used for each of tc1–tc3; answer files remain evaluator-side and are not passed to Codex.
- A run is not counted as a scored result unless the intended output is collected and independently scored by the pinned official comparator.
- Missing credentials, blocked execution, score failure, or missing artifact are recorded as distinct states, never as a zero score for an unknown result.
- The official score remains 0/3 passed at the per-instance level; no task-level score is synthesized.
- The dashboard and evidence record link to the new pilot while preserving historical runs and clearly marking the result as Codex pilot-only and not interpretable as a product capability failure while the answer rule remains unresolved.
