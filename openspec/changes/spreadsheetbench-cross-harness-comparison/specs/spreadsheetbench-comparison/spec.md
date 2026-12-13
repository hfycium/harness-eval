## ADDED Requirements

### Requirement: Cross-Harness comparison MUST preserve score eligibility

The comparison output MUST show one row per task and Harness, with the three instance outcomes, task-level soft/hard scores when a valid three-instance aggregation exists, the aggregation status, and the source run IDs. A task-level score MUST only be shown when all three official instance records belong to the same task, Harness, evaluator revision, and distinct completed runs. Missing or incomplete results MUST NOT be converted to zero.

#### Scenario: Complete three-instance result
- **WHEN** a Harness has valid official score records for test cases 1, 2, and 3 under one task and evaluator revision
- **THEN** the comparison shows all three instance outcomes and the corresponding soft/hard aggregate
- **AND** the source run IDs are available from the result row or its linked record

#### Scenario: Product has no run for a task
- **WHEN** the archive contains no task run for a Harness
- **THEN** the comparison marks the result as `not_run` or `unknown`
- **AND** it does not show a zero score

#### Scenario: Task result is incomplete
- **WHEN** one or more instances lack an eligible score record
- **THEN** the comparison shows the available instance evidence and marks the task aggregation incomplete
- **AND** it leaves soft/hard scores unset

### Requirement: Repeated and conflicting runs MUST remain distinguishable

The comparison MUST retain separate run IDs for retries and MUST NOT select the best attempt or combine instance scores from different attempts unless an explicit, documented run-selection rule allows it. Conflicting completed outcomes MUST be reported as conflicting evidence and MUST prevent an unqualified task aggregate.

#### Scenario: Repeated run has a different outcome
- **WHEN** two completed runs for the same Harness and task produce different outcomes for an instance
- **THEN** both outcomes and run IDs remain visible
- **AND** the comparison does not silently choose one outcome for the task score

#### Scenario: Retry repeats the same result
- **WHEN** a later run repeats an earlier outcome
- **THEN** the comparison preserves the earlier task batch and records the repeat separately
- **AND** it does not describe the repeated observation as a stable ranking

### Requirement: Comparison claims MUST include evaluation conditions and limits

Every cross-Harness comparison MUST identify the pinned task/dataset and comparator revision, describe any prompt or file-flow adaptation, state whether scoring used product-saved cached values or an independently observed spreadsheet-engine recalculation, and limit interpretation to the observed task runs. It MUST distinguish product-output correctness from archive integrity and process coverage.

#### Scenario: Adapted file-flow prompt is compared
- **WHEN** product input/output requirements required adapting the prompt for attachments or downloadable files
- **THEN** the comparison records the adaptation and keeps the official comparator unchanged
- **AND** it describes the result as an adapted-condition comparison

#### Scenario: Cached workbook values are scored
- **WHEN** the official comparator reads cached workbook values and no independent engine recalculation was observed
- **THEN** the comparison states that limitation
- **AND** it does not claim formulas were independently recalculated

#### Scenario: Output can be scored while run archive is incomplete
- **WHEN** an original output file is available for official comparison but the Runner archive is incomplete
- **THEN** output score and archive-integrity status are reported separately
- **AND** neither status is used to replace the other

### Requirement: Comparison MUST distinguish comparator outcome from evidence validity

The comparison MUST report official comparator outcome, evidence validity, and archive completeness independently. A completion with confirmed answer-file exposure or answer-assisted generation MUST remain visible as an official comparator result but MUST be excluded from capability aggregates. Instances whose scored input is identical to the answer MUST be marked non-discriminative and MUST NOT count as demonstrated task completion. Unknown exposure MUST remain unknown and MUST NOT be described as verified clean.

#### Scenario: Answer file was accessible to the product process
- **WHEN** the audit confirms that a run read, copied, or used an official answer file
- **THEN** its official comparator outcome remains recorded
- **AND** its validity is `contaminated` and it is excluded from capability claims

#### Scenario: Instance is passed without any scored changes
- **WHEN** the input workbook and answer workbook are identical in the scored region
- **THEN** the instance is marked `non_discriminative`
- **AND** a passing result is not described as evidence that the Harness completed the task

#### Scenario: No answer read was observed but files were accessible
- **WHEN** archived logs show no answer access but the run environment could read the official answer files
- **THEN** validity is marked `unknown_exposure`
- **AND** the comparison states that absence of observed access does not prove isolation

#### Scenario: Contaminated or non-discriminative outcomes affect an aggregate
- **WHEN** a historical three-instance aggregate includes contaminated or non-discriminative instances
- **THEN** the raw official aggregate is kept as historical comparator data
- **AND** no capability aggregate is published from those instances
