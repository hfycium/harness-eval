## Why

The 52292 and 99-24 runs have official per-instance results, but their evidence is split across run folders and task-score JSON files. A direct comparison must preserve incomplete and conflicting runs, distinguish missing data from zero, and establish whether a result is admissible as capability evidence. The 99-24 audit found answer-file access and a tc1 whose input already equals the answer; raw comparator passes therefore cannot be treated as equivalent Harness outcomes.

## What Changes

- Define a cross-Harness comparison record for 52292 and 99-24, including per-instance results, task-level soft/hard scores where eligible, selected run IDs, and direct evidence links.
- Represent incomplete, conflicting, and unrun cases explicitly; do not aggregate partial sets or treat absent WorkBuddy data as a zero score.
- Keep official comparator outcome, evidence validity, and archive completeness as separate dimensions. Exclude answer-exposed completions from capability claims while retaining their official comparator result as historical evidence.
- Mark instances with no scored input-answer differences as non-discriminative; do not interpret their passes as demonstrated task completion.
- State task and scoring conditions alongside results: prompt/file-flow adaptations, pinned comparator revision, cached-value scoring, and lack of independent spreadsheet-engine recalculation.
- Produce the comparison in the existing SpreadsheetBench evidence record from archived score/run artifacts; do not create a separate report pile or rerun products for this change.

## Capabilities

### New Capabilities

- `spreadsheetbench-comparison`: eligibility, provenance, and interpretation rules for cross-Harness task comparison.

### Modified Capabilities

- None.

## Impact

This affects the SpreadsheetBench evidence record and report-generation path that reads existing per-instance score JSON, task aggregations, run metadata, and the 2026-12-05 validity audit. It does not change product adapters, source workbooks, prompts, the pinned official comparator, or historical scores.
