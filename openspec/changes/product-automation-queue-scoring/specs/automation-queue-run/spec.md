# Automation-triggered queue runs

## ADDED Requirements

### Requirement: Product automation starts one independent queue run

The system SHALL start each product evaluation through that product's automation entry as one independent execution. It SHALL NOT create or leave enabled a recurring schedule for this workflow. WorkBuddy and Doubao Work SHALL be admitted and validated separately; capability in one product SHALL NOT imply capability in the other.

#### Scenario: Product UI can create and immediately run a one-time task

- **WHEN** the product's current UI has been inspected and its selectors, one-time mode, immediate-run action, and run-scoped run record are verified
- **THEN** the adapter creates one run with a unique task name and starts it once
- **AND** the run record/session identifier is captured
- **AND** no recurring task is enabled

#### Scenario: WorkBuddy Local Assistant API triggers an independent run

- **WHEN** the user has authorized the documented Local Assistant invoke/read scopes and Runner has published one synthetic task
- **THEN** the adapter sends one run-correlated trigger message and records its API message ID and timestamps
- **AND** the adapter polls only messages following that trigger
- **AND** the flow is admitted only if separate product evidence identifies a new independent run/session and confirms Connector access
- **AND** the API message ID alone is not treated as a conversation or product run ID

#### Scenario: Product UI or independent run evidence is unavailable

- **WHEN** controls cannot be observed or the created run cannot be tied to a unique run record
- **THEN** the adapter SHALL stop before treating the product task as started
- **AND** the result SHALL be recorded as blocked or unknown without guessing selectors or substituting a manual conversation
- **AND** the system SHALL NOT automatically accept a client permission change that applies full filesystem/command access to all tasks

### Requirement: Each automated execution handles at most one actual queue item

The system SHALL allow the product automation execution to call `claim_next_task` at most once. After a claimed response, it SHALL use the actual returned `run_id` and `case_id`, and SHALL make exactly one terminal `submit_result` or `report_blocked` call for that run before ending. It SHALL NOT claim another task in the same execution.

#### Scenario: One queue item is claimed and submitted

- **WHEN** `claim_next_task` returns one task
- **THEN** the automation uses that response's `run_id`, prompt, workspace, and expected artifact declarations
- **AND** it submits the declared artifact paths once with the same `run_id`
- **AND** the Runner associates the terminal receipt with that run

#### Scenario: Queue is empty

- **WHEN** `claim_next_task` returns `empty`
- **THEN** the automation ends without reporting a task blocked, without retrying the claim, and without claiming another item

#### Scenario: Claimed work cannot be safely completed

- **WHEN** required input or safe completion is unavailable after a task was claimed
- **THEN** the automation reports the observed blocker once for that returned `run_id` and ends

### Requirement: Runner collects artifacts before host-side official scoring

The system SHALL collect submitted output files into the Runner archive and record their SHA-256 hashes. The fixed official evaluator SHALL execute only on the host after the selected artifact has collection status `collected`. The product automation SHALL NOT receive answer files, evaluator files, or other run archives as part of the scoring step.

#### Scenario: Collected SpreadsheetBench artifact is scored

- **WHEN** the run has completed, the declared artifact was collected, and the operator supplied the pinned answer, evaluator, and revision to Runner
- **THEN** Runner invokes the fixed official single-instance comparator against the archived artifact
- **AND** the score record includes the same `run_id`, artifact hash, evaluator revision/hash, raw score, and cell-level diagnostics
- **AND** the scoring output is outside both product workspace and original run directory

#### Scenario: Artifact was not collected

- **WHEN** the selected artifact is missing, blocked, or not collected
- **THEN** the official evaluator is not invoked and no product score is reported
- **AND** the run records scoring as blocked or unavailable

#### Scenario: Synthetic smoke task has no official oracle

- **WHEN** the run is an unscored synthetic connector smoke
- **THEN** Runner records integrity, receipt, and artifact evidence without invoking a benchmark evaluator

### Requirement: Product automation evidence does not imply isolation

The system SHALL distinguish product-visible behavior and Connector receipts from filesystem isolation and complete session-context evidence. It SHALL NOT claim that a separate conversation or automation run prevents access to answer files, scorer files, or other runs unless those boundaries were separately tested.

#### Scenario: Product run is isolated only by a new conversation

- **WHEN** a product automation run has an independent run record but answer-directory or other-run access was not tested
- **THEN** the evidence records the run identity and queue/artifact facts
- **AND** filesystem isolation and blank-context guarantees remain `unknown`
