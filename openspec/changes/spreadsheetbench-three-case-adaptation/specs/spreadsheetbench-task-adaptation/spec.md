# SpreadsheetBench task adaptation

## ADDED Requirements

### Requirement: Generate three isolated Runner cases for each source task
The system SHALL generate three separate Runner cases for every valid SpreadsheetBench task when the pinned source dataset is supplied. Each case SHALL expose only its corresponding input workbook, task instruction, answer position, and output contract. The expected answer SHALL remain evaluator-only.

#### Scenario: Complete task source is valid
- **WHEN** dataset metadata and all three input/answer workbook pairs exist under the source root
- **THEN** the generator emits exactly three uniquely named cases referencing the validated source inputs and a separate evaluator-only answer index
- **AND** every generated case contains one input source and one expected output artifact

#### Scenario: Source task is incomplete or escapes source root
- **WHEN** a required workbook or metadata field is missing, duplicated, or resolves outside the source root
- **THEN** generation fails before writing any cases

#### Scenario: Operator explicitly excludes invalid source tasks
- **WHEN** `--exclude-invalid-tasks` is supplied
- **THEN** invalid tasks are omitted and their IDs and source-data problems are recorded in the evaluator-only index
- **AND** the generated task and instance counts reflect only valid tasks

### Requirement: Aggregate official per-instance outcomes at task level
The system SHALL compute SpreadsheetBench task soft and hard restriction scores only from exactly three valid per-instance results scored by the pinned official comparator.

#### Scenario: Three instances are scored
- **WHEN** three distinct instance results for the same task and same Harness are present
- **THEN** soft restriction equals the number passed divided by three
- **AND** hard restriction is one only when all three passed

#### Scenario: Results are incomplete or inconsistent
- **WHEN** an instance is missing, duplicated, blocked, belongs to another task or Harness, or was scored by a different evaluator revision
- **THEN** aggregation fails and emits no task-level benchmark score

### Requirement: Preserve evaluator-answer isolation
The adaptation SHALL keep answer workbook bytes and paths out of generated Runner cases, product workspaces, and Harness prompts.

#### Scenario: Inspect generated case and staged inputs
- **WHEN** a case is generated and staged by the existing Runner
- **THEN** only its input workbook is available to the Harness
- **AND** the answer workbook is referenced only by the evaluator-side index
