# Proposal: Collapse explicitly excluded tasks in evaluation history

Move tasks explicitly excluded from the current capability comparison to a final, initially collapsed history section on the evaluation records page. Keep their original runs, scores, evidence, and reasons visible after expansion. Preserve the current filter behavior and ordering of all non-excluded task groups.

## Scope

- Classify whole-task exclusion from explicit structured fields and exact legacy enum values only.
- Keep candidate, pending-review, ambiguous, and per-product/per-instance exclusions in their existing task groups.
- Render eligible excluded task groups after all other groups, inside a native collapsed disclosure section.
- Preserve current product, dataset, and text filters across both sections.

## Out of scope

- No edits to run records, scores, task data, runner, or evaluation results.
- No new exclusion decisions and no text/keyword inference from titles, notes, or free-form groups.
- No collapsing a whole task because one product or instance was excluded.
