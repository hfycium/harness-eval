# Design: SpreadsheetBench three-instance adaptation

## Data flow

1. An operator supplies an extracted, revision-pinned `sample_data_200` directory containing `dataset.json` and `spreadsheet/<id>/{1,2,3}_{id}_{input,answer}.xlsx`.
2. The generator validates the complete source first, then emits three separate case directories per task. Each case references one source input workbook and has a prompt derived from the task instruction plus the published answer position and output contract. Input workbooks remain shared in the pinned local data cache; Runner stages a fresh copy for each run.
3. The generator emits a separate evaluator-only index mapping each generated case to its answer workbook. The index is not staged by Runner and is not part of any product workspace.
4. Each run output is formula-recalculated using a recorded method, then scored by the existing wrapper around the pinned official `compare_workbooks()` function.
5. The aggregator consumes exactly three per-instance score records for one task and computes `soft_restriction = passed_count / 3` and `hard_restriction = 1` only when all three passed.

## Compatibility

Each generated case uses the existing singular `input_source`, `input_destination`, and one expected artifact. This means Codex, DSH, WorkBuddy, Doubao Work, and Yuanbao keep their existing delivery path for each run. Product admission and upload/return behavior must still be established per product; the generator itself does not establish runtime compatibility.

## Security and evidence

- Validate that input and answer paths resolve inside the supplied source directory.
- Do not put answer paths in `case.json`, prompt text, input staging, or product workspace. Only the evaluator-only index stores answer paths.
- Write generated cases to a dedicated output directory; refuse to overwrite non-empty destinations.
- Include source data hashes, official evaluator revision, instance index, and per-instance score references in task aggregation output.
- Keep recalculation as an explicit, separately recorded step because the official comparator reads cached values (`data_only=True`).

## Current repository limitation

The archive is stored in the ignored local cache at `.cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200.tar.gz` and has SHA-256 `d5f97936a348aa84bbd4db818fc261adee1aa0429e21080b3157f98737da50d4`. It contains 200 metadata rows; task 55457 has only a non-breaking space for its instruction. With that source defect explicitly recorded, the generator produced 199 tasks and 597 instances. No new product run or result was produced by case generation.
