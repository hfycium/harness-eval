## Context

The current archive contains comparator scores for Doubao Work, Codex, DSH, and Yuanbao. However, comparator scores are not automatically valid capability evidence. The 99-24 audit confirms answer exposure in Codex tc3 and DSH tc1/tc3 (plus a later DSH tc2 answer-copy attempt), so those outcomes are excluded from capability claims. In addition, 99-24 tc1 has zero scored input-answer differences, tc2 has one, and tc3 has three; a no-op passes tc1. Thus raw 99-24 aggregates are not a meaningful ability gradient. For 52292, 21 inspected runs had no observed answer-read traces, but the answer files were accessible in the shared environment, so exposure is not ruled out. No WorkBuddy runs were found for these two tasks.

The official comparator revision is `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`. The tasks used necessary file-upload/download adaptations. Scores read product-saved workbook cached values; spreadsheet-engine recalculation was not independently observed. Some Yuanbao run archives are incomplete even though the retrieved original files could be compared.

## Goals / Non-Goals

**Goals:**

- Make the two-task cross-Harness comparison reproducible from existing score, run, and aggregate records.
- Show complete, partial, conflicting, and not-run states without coercing them into numeric scores.
- Put the observed comparison and its limits in the existing SpreadsheetBench evidence record and generated evidence inventory.

**Non-Goals:**

- Re-running products or adding more benchmark tasks.
- Changing prompts, source workbooks, the official comparator, or historical score records.
- Producing a stable product ranking from two adapted tasks and one task batch per product.

## Decisions

1. **Use existing score records plus the validity audit.** Consume `score-raw.json` for official comparator outcomes, task-level aggregation JSON for historical batch results, and `runs/复核/spreadsheetbench-52292-99-24-audit-2026-12-05/99-24-validity.json` plus its audit record for admissibility. Re-check task ID, Harness ID, test-case indices, evaluator revision/hash, distinct run IDs, and referenced artifact hashes before rendering.

2. **Keep three statuses separate.** Render `official_comparator_status`, `validity_status` (valid, contaminated, unknown, or non_discriminative), and `archive_status` independently. A downloaded Yuanbao workbook may have a comparator outcome while its archive is incomplete. A contaminated pass remains visible as a comparator pass but is excluded from capability aggregates.

3. **Represent missing and conflicting data explicitly.** Use `scored`, `incomplete`, `conflicted`, and `not_run` states. Do not assign zero to WorkBuddy's missing data or Codex's incomplete 99-24 set. Preserve the separate Codex tc3 pass/fail run records; do not select the better result.

4. **Do not publish a 99-24 capability ranking.** Preserve raw outcomes, but report that the task is non-discriminative and that answer exposure invalidates several passes. For 52292, report no observed reads alongside the unresolved shared-environment exposure; do not label the results fully validated.

5. **Extend the existing evidence generator and destinations.** Add task comparison data to `automation开发/runner/build-spreadsheetbench-evidence-report.mjs` outputs and append a compact comparison table to its existing Markdown inventory. Update the existing `docs/题目记录/spreadsheetbench-证据补全.md` rather than creating a new standalone report.
6. **Report the scope beside the result.** Include the pinned comparator revision, file-flow prompt adaptation, cached-value scoring, no independent recalculation, single-batch limits, and the distinction between an observed task result and a stable ranking.

## Risks / Trade-offs

- [Adapted prompts change some workflow details] → Keep the official comparator and input instance boundaries fixed, state the adaptation, and describe results as adapted-condition comparisons.
- [A partial archive could be confused with a failed answer] → Display archive integrity beside, not in place of, comparator status.
- [A comparator pass can be mistaken for independent work] → Show validity and discriminative-power status beside the official comparator outcome.
- [Score records may be stale or linked to a different attempt] → Require exact run ID association and verify hashes before aggregation/rendering.

## Migration Plan

1. Audit selected per-instance and task aggregate JSON files against archived runs and artifacts.
2. Extend the current report generator with task-level comparison output; preserve existing run-level evidence indexing.
3. Regenerate the existing inventory and update the current evidence record with the resulting matrix and interpretation.
4. If an input record fails identity/hash checks, keep it unresolved and do not include it in a numeric aggregate.

## Open Questions

- None for this bounded comparison. Any future WorkBuddy run or Codex 99-24 completion must be added as a new run and a separately identified comparison revision.
