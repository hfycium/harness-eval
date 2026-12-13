## Context

Source revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2` supplies three input/answer pairs for task `188-39`. The official comparator checks `result!B2:D12`, reads cached values, and normalizes numeric strings/numbers before comparison.

The original prompt asks for the employee **name** when designation is `Branch Manager` or `Branch Credit Manager`, and `NA` otherwise. In the input workbooks, the result sheet's column B header says `Branch Manager / Branch Credit Manager`; the official answers put the **designation** in B and use `N/A`. This already means an agent following the prompt can disagree with the official answer.

An evaluator-side check applied the header/answer rule to the input main sheet and compared expected values with the official answers using the pinned evaluator's `compare_cell_value()` normalization. Tc1 and tc2 agree under that rule. Tc3 does not: its input has no qualifying Ahmedabad employee, but its official answer has a qualifying designation and matching contact details in `result!B2:D2`. The exact mismatching scored cells are B2, C2, and D2. The missing locations in the tc3 source main sheet are visible in the input itself; no answer was provided to a product.

## Decisions

1. **Exclude task 188-39 from capability conclusions.** A text-only prompt fix cannot resolve the tc3 input/answer inconsistency. Do not use its current 0/3 aggregate to claim either product failed the task.
2. **Preserve mechanical score records.** Keep the official per-instance scores and aggregates as historical outputs of the pinned comparator. Add eligibility metadata/documentation separately; do not rewrite score JSON or run JSON.
3. **Do not rerun.** A rerun with the same tc3 input and answer would repeat the inconsistency. A corrected answer or alternate prompt would create a new custom task and require a new explicitly labeled dataset condition; that is outside this change.
4. **Keep the unrelated task result.** `536-37` remains a separate valid comparator observation: all six DSH/Codex instances differ from the official answer in three leading-space cells and match the other 501/504 scored cells. This is a result about exact output matching, not proof of broad capability.
5. **Choose replacement candidates independently.** Before replacing `188-39`, inspect that candidate's prompt, scored range, every input/answer pair, and official comparator behavior. Do not assume another shortlisted task is valid based only on a prior summary.

## Evidence Locations

- Input/answer consistency check: `runs/review/spreadsheetbench-first-two-task-batch-2026-12-06/188-39-admission.json`.
- Raw runs, scores, and diagnostics: `runs/review/2026-12-06-dsh-selected-first-two/` and `runs/review/2026-12-06-codex-selected-first-two/`.
- Batch-level interpretation: `runs/review/spreadsheetbench-first-two-task-batch-2026-12-06/README.md`.
