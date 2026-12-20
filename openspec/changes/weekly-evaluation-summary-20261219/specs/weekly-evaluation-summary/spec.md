# Weekly evaluation summary

## ADDED Requirements

### Requirement: Keep weekly evaluation denominators separate

The weekly report MUST distinguish actual product submissions, completed runs, interrupted submissions, unrun arms, historical reused results, synthetic calibration, preflight, and environment failures. It MUST cite source run and score artifacts and MUST NOT count reused evidence as a new submission.

#### Scenario: Count current week submissions

- **WHEN** a source work item lists a submitted arm
- **THEN** include it once in submission counts and classify completion using the linked raw run evidence; list unsubmitted and reused items separately

### Requirement: Preserve incremental V1 status

The report MUST reserve a dated addendum location for V1 work incomplete at the reporting cutoff, without treating it as a run or score.

#### Scenario: V1 still running at cutoff

- **WHEN** V1 evidence shows a reserved or running item without product submission
- **THEN** list it as pending with no score and allow later evidence-linked incremental update
