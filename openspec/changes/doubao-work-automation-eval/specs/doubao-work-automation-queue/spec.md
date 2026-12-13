## ADDED Requirements

### Requirement: Doubao Work automation must be independently observable

The integration MUST use a trigger supported by the current Doubao Work product UI or a verified official interface. Each one-shot execution MUST be correlated with its product automation run/session identifier, Runner run_id, and Connector receipts. The integration MUST NOT infer an independent context from a task definition or a new conversation alone.

#### Scenario: One-shot automation has a distinct run record

- **WHEN** the current product exposes a verified one-shot automation trigger and run history
- **THEN** the adapter starts exactly one execution without enabling a periodic schedule
- **AND** records the product automation/run identifier separately from Runner run_id and MCP request IDs
- **AND** can associate the run record with the matching queue claim and terminal receipt

#### Scenario: Current UI or run identifier cannot be verified

- **WHEN** the current product controls are not observable or an execution cannot be tied to one run record
- **THEN** the adapter MUST NOT guess selectors, call an undocumented endpoint, or label a manual chat as automation
- **AND** the run MUST remain not_started, unknown, or blocked with its evidence boundary stated

### Requirement: One automation execution handles at most one actual queue task

Each product automation execution MUST call `claim_next_task` at most once. If a task is claimed, it MUST use the actual returned run_id, case_id, prompt, input paths, and artifact contract, then call exactly one terminal `submit_result` or `report_blocked` for that same run_id. It MUST end after that terminal receipt.

#### Scenario: Queue returns one task

- **WHEN** the automation receives a claimed task
- **THEN** it processes only that task using its returned run_id
- **AND** submits the declared artifact once or reports a real safety/completion blocker once
- **AND** Runner records the matching Connector receipt and product run reference

#### Scenario: Queue is empty or order differs from an expected task

- **WHEN** `claim_next_task` returns empty or a different valid queued run_id
- **THEN** the automation ends normally for empty, or completes the task actually claimed
- **AND** MUST NOT report blocked solely because queue order differs from an expected task
- **AND** MUST NOT claim a second item

### Requirement: Score only the recovered artifact on the host

The integration MUST invoke the fixed official scorer only after the product has submitted and Runner has collected the declared artifact into the run archive with a SHA-256. Answer files and evaluator files MUST remain outside all product-readable workspaces. Score records MUST link the Runner run_id, evaluator revision and hash, archived artifact hash, raw official result, and available per-cell diagnostics.

#### Scenario: Collected artifact is eligible for scoring

- **WHEN** a submitted run has a matching terminal Connector receipt and a collected archive artifact with verified SHA-256
- **THEN** the host invokes the fixed scorer on the archived artifact after collection
- **AND** writes score output to a new host-side directory linked to the same run_id
- **AND** preserves raw scorer output and diagnostics without changing the product artifact

#### Scenario: Artifact is not collected or receipt does not match

- **WHEN** collection is missing, hash is unavailable, or the terminal Connector receipt refers to another run
- **THEN** no score is emitted
- **AND** the result records the exact missing or mismatched evidence

### Requirement: Automation execution does not imply filesystem isolation

The integration MUST distinguish product run identity from file-access isolation and internal model trace. It MUST leave answer visibility, other-run visibility, and internal trace as unknown unless each is directly evidenced by a separate check.

#### Scenario: Run identity is known but filesystem boundary is not

- **WHEN** a product automation run is uniquely identified but no boundary probe has tested answers and other run files
- **THEN** the record may assert the automation identity and queue/artifact chain
- **AND** MUST mark filesystem isolation and blind-test status unknown
