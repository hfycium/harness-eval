## 1. Freeze comparison inputs

- [x] 1.1 Inspect existing aggregates and the latest audit; record that historical task-score summaries contain contaminated outcomes and are not themselves capability claims.
- [x] 1.2 Identify answer-exposed 99-24 outcomes (Codex tc3, DSH tc1/tc3, later DSH tc2), zero-difference tc1, incomplete Codex evidence, and absent WorkBuddy runs.
- [x] 1.3 Verify selected score JSON records against run IDs, evaluator revision/hash, and original artifact hashes; preserve official outcome, validity, and archive status separately.
- [x] 1.4 Record 52292 validity as `unknown_exposure` because no reads were observed but answer files were accessible in the shared environment.

## 2. Generate a reproducible comparison

- [x] 2.1 Extend `build-spreadsheetbench-evidence-report.mjs` to read task aggregates, per-instance scores, and the explicit validity audit for 52292 and 99-24.
- [x] 2.2 Render the audit interpretation and admissible outcomes alongside official results, with validity status and discriminative-power note; source run IDs remain in linked run-level records.
- [x] 2.3 Preserve repeated attempts; exclude contaminated outcomes from capability interpretation; do not treat non-discriminative passes as demonstrated completion; never replace missing data with zero.
- [x] 2.4 Keep generated comparison output in the existing evidence inventory; do not add a separate report directory.

## 3. Update and reconcile existing records

- [x] 3.1 Add the audited interpretation and eligibility matrix to `docs/题目记录/spreadsheetbench-证据补全.md`.
- [x] 3.2 State that 52292 produced matching comparator passes but environmental answer exposure remains unresolved; 99-24 cannot support a cross-Harness capability ranking because tc1 is a no-op pass and multiple passes were answer-exposed.
- [x] 3.3 Record the prompt/file-flow adaptation, pinned official comparator revision, cached-value scoring, absence of independent engine recalculation, and single-batch limits.
- [x] 3.4 Regenerate the evidence inventory and confirm every numeric row links to source score/run records; confirm incomplete and not-run rows have no numeric aggregate.
