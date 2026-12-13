# Design: 177-6 revised-prompt Codex pilot

## Run protocol

Use the prepared case folders under `runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases/177-6/tc1..tc3/`. Each folder contains one input workbook, one rendered prompt, and one case manifest with an instance-specific output path. Execute each case as a separate Codex container run with the existing ChatAnywhere configuration. Do not copy the evaluator-only answer into a run workspace.

## Scoring and interpretation

Score collected output workbooks outside the product container with the pinned SpreadsheetBench `evaluation.py` identified by the prep README. Retain the raw official single-instance result and runner execution/collection status separately. In this pilot, every revised-prompt output failed on the same nine monthly cells where the product output was blank and the reference output was numeric zero. Source cells for these group/month pairs contain only nonbreaking spaces. The earlier prompt version failed in the opposite direction on four cells in tc1/tc2 and 22 cells in tc3, writing zero where the reference output was blank. This means the pinned answers do not apply one consistent blank/NBSP convention. Do not aggregate a task-level benchmark score or interpret either prompt version’s failure count as a product capability result until the answer/criterion is adjudicated.

## Evidence and dashboard

Keep new run folders and score artifacts under a dated, task-specific isolated pilot directory. Record run IDs, prompt/input hashes, requested model and reasoning effort, elapsed time when present, token fields only when recorded, collection status, scorer revision/hash, and evidence paths. Keep the previous prompt's 0/3 outcomes intact and label them as the earlier prompt version. Update the 177-6 `promptStatus` in `dashboard/data.js` only after evidence review; it remains a candidate pilot and does not become formally admitted by passing.

## Failure handling and current disposition

- DPAPI or provider preflight unavailable: no model request; record a blocked precondition.
- Runner error/timeout: execution failure, separate from content score.
- Output not collected: artifact collection failure; do not assign a score without independently located and validated output.
- Comparator error: scoring failure, separate from a comparator `failed` result.
- Official comparator failure: preserve score and inspect exact cell differences; do not automatically label it a Harness capability failure if prompt semantics remain ambiguous.

The pilot completed with 3/3 official single-instance results failed, all artifacts collected, and Runner execution completed with exit code 0. Keep 177-6 paused as a candidate with a scoring/reference issue. Do not rerun this task or revise its expected answer until the intended output for NBSP-only months is reviewed against the pinned source data and comparator.
