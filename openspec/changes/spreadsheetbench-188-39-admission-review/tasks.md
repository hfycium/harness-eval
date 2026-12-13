## 1. Check whether the official task can be scored fairly

- [x] 1.1 Read the source prompt, result-sheet header, and pinned evaluator range; record the names/designation and `NA`/`N/A` conflicts.
- [x] 1.2 Verify all three input hashes against their generated case declarations.
- [x] 1.3 Derive the header/answer rule from each input and compare it to the official answer using the evaluator's own value-normalization function.
- [x] 1.4 Confirm tc1 and tc2 agree with that rule, while tc3 conflicts at scored cells `result!B2:D2`.
- [x] 1.5 Preserve the raw official scores, task aggregates, run records, and outputs; do not rerun or overwrite them.

## 2. Record the eligibility decision

- [x] 2.1 Mark `188-39` inadmissible for capability interpretation; retain its comparator scores only as mechanical historical results.
- [x] 2.2 Explain why a prompt-only fix cannot repair the tc3 input/answer mismatch.
- [x] 2.3 Update the batch record, candidate record, total dashboard, evaluation summary, and changelog.
