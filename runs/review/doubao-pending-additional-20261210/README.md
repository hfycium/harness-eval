# Additional Doubao exploratory package (2026-12-10)

This transfer package contains only task prompts, task input files, and this file-integrity manifest. It contains no reference answers, scorer code, calibration workbooks, run outputs, or credentials.

Use one new Doubao conversation per instance. Attach only that instance's prompt and input. Label all results non-scoring exploration. Keep product artifacts separate per task/instance and return them to the evaluator side for scoring/review.

## SpreadsheetBench

- `160-6/tc1..tc3`: same task instructions; only the output filename was fixed to each case's declared name (`160-6_1_output.xlsx`, etc.). This corrects the prior literal `${i}` filename issue. Treat as a prepared pilot prompt variant, not a historical prompt or formal run.
- `269-43/tc1..tc3`, `469-9/tc1..tc3`: candidate pilot packages, not formal comparison results.

## TheAgentCompany local adaptations

- `ds-sql-exercise`: local database file task; not a run in the official service environment.
- `ds-format-excel-sheets`: local attachment adaptation; not the original OwnCloud task.
- `ds-stock-analysis-slides-local`: local file adaptation; structural checks do not establish chart semantics or visual/business quality. Those require evaluator-side human review.

Hash-check every prompt and input against `SHA256SUMS.txt` before attaching. Do not infer scores from assistant self-reports. If an attachment card is absent, stop before submission. Do not retry an interrupted generation in the same conversation; record it and use a fresh conversation only for an explicitly authorized new attempt.
