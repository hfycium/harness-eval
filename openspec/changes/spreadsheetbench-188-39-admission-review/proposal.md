## Why

The official prompt for SpreadsheetBench task `188-39` asks for employee names and the literal `NA`. The result sheet header and official answer instead use designation names and `N/A`. More seriously, the tc3 input and official answer disagree on the scored cells for Ahmedabad: the input main sheet has no qualifying Ahmedabad employee, while the answer contains a Branch Manager entry and that employee's contact details. A prompt-only edit cannot make the three input/answer pairs consistent.

The original DSH and Codex runs were mechanically scored 0/3 by the pinned official comparator. Those raw results must remain in the archive, but this task is not admissible as capability evidence.

## What Changes

- Verify the prompt/header/answer conflict and the input-to-answer mismatch using the pinned official value-normalization rule.
- Preserve the original runs, outputs, raw official scores, and aggregates unchanged.
- Mark `188-39` as unsuitable for capability comparison; exclude its 0/3 aggregates from cross-product conclusions.
- Do not create a prompt-aligned rerun for this task because tc3's expected scored values are not derivable from its provided input.
- Record a separate task-level eligibility note so a mechanically valid comparator score is not confused with a valid task result.

## Non-Goals

- Editing the upstream prompt, input workbooks, official answers, or evaluator.
- Replacing the official comparator or inventing a corrected tc3 answer.
- Rerunning DSH or Codex on this task.

## Completion Criteria

- The conflict is recorded with exact source files, hashes, and affected scored cells.
- Original prompt-condition scores and run artifacts remain unchanged.
- The dashboard and summary label `188-39` inadmissible for capability interpretation.
- No new product run or result is attributed to a repaired version of `188-39`.
