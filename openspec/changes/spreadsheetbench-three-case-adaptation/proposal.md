# Proposal: SpreadsheetBench task-level case generation and scoring

## Why

The repository initially contained a one-instance smoke case for task 59196 and a wrapper around the pinned official workbook comparator. SpreadsheetBench evaluates each task with three input/answer workbook pairs; a single instance is not a task-level score. The pinned source archive has now been downloaded and inspected: it contains 200 metadata rows, but task 55457 has a blank instruction and cannot be run without inventing a task.

## Change

- Add a reproducible generator that reads the official `sample_data_200` layout and creates three ordinary single-input Runner cases per task, referencing shared local source workbooks instead of copying each input into 600 case folders.
- Keep answer workbooks in an evaluator-only index; never copy them into generated case folders or product workspaces.
- Reject invalid source tasks by default; an explicit exclusion option may skip them only while recording each task ID and reason in the evaluator-side index.
- Add task aggregation for the three per-instance results using the official soft and hard restriction formulas.
- Preserve one-input Runner and Harness adapter contracts. This avoids changing product input behavior: each of the three instances is a separate run with one workbook.
- Record the pinned official dataset/evaluator revision and hashes, and label missing source data as blocked rather than fabricating generated cases or results.

## Non-goals

- Automating source downloads, invoking any Harness, or claiming product compatibility from static case generation.
- Changing the upstream comparator or treating local adaptation scores as official leaderboard results.
- Comparing products until all three instances are run under the same task prompt, source inputs, recalculation procedure, and scoring revision.

## Completion criteria

- Generator validates task metadata and all three input/answer pairs before producing cases, with any explicitly excluded invalid source rows documented in counts and reasons.
- Generated Runner cases include only one input each and contain no answer file path or answer bytes.
- Aggregator rejects incomplete, duplicated, mixed-task, or non-official per-instance score records.
- Unit-level validation covers generated-case answer isolation and official soft/hard aggregation.
- Documentation distinguishes source task count, valid generated task count, excluded rows, and instance count.
