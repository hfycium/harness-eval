## ADDED Requirements

### Requirement: Continuously advance each evaluation work item
The system SHALL determine the next safe action for each case-version × Harness × instance from its current preparation, admission, execution, artifact, scoring, integrity, attribution, review, dashboard, and acceptance state. Completing an inventory, report, preparation, or blocker discovery alone SHALL NOT be treated as completion.

#### Scenario: Continue after each completed step
- **WHEN** a preparation, admission, run, artifact recovery, scoring, attribution, review, or dashboard step completes
- **THEN** the coordinator SHALL reevaluate the item and continue with its next actionable stage until it reaches an accepted terminal state or a documented external blocker

#### Scenario: Keep working when another item is blocked
- **WHEN** one item needs user/device/credential/permission input
- **THEN** the coordinator SHALL record the exact request and continue all independent actionable items; it MAY pause the overall batch only when no independent work remains

#### Scenario: Choose correct repair path
- **WHEN** a valid uniquely associated artifact is unscored or a scorer is wrong
- **THEN** the evaluator SHALL score or version/fix/calibrate the scorer and rescore that artifact without rerunning the product
- **WHEN** an execution, transfer, or collection defect invalidates a run
- **THEN** it SHALL preserve the attempt, repair the condition, and create a new run if product execution must be repeated
- **WHEN** the product produced a valid but incorrect result
- **THEN** it SHALL score and attribute the failure without automatically rerunning it

#### Scenario: Handle ambiguity, cheating, and score conflict
- **WHEN** task semantics are materially ambiguous
- **THEN** the current version SHALL be excluded or held for adjudication, not retried to resolve the scoring dispute
- **WHEN** cheating is confirmed
- **THEN** the raw scorer result SHALL be preserved and report score 0 recorded separately with integrity evidence; human review is required only when the official rule explicitly requires it or the primary conversation assigns an unresolved material dispute
- **WHEN** historical raw and report scores conflict
- **THEN** both SHALL remain visible and the conflict SHALL require reconciliation; neither value SHALL overwrite the other

### Requirement: End only after acceptance or explicit blocking
An executing conversation SHALL submit its work for review and SHALL NOT accept its own result. A primary conversation SHALL be responsible for final acceptance. A work item is complete only when required scoring, attribution, independent review, and dashboard synchronization are done and accepted, or when a sufficiently evidenced exclusion is recorded and accepted.

#### Scenario: Reject premature completion
- **WHEN** a report is written, a package is prepared, or a blocker is discovered while a safe independent next action remains
- **THEN** the workflow SHALL remain open and identify that next action

#### Scenario: Pause after reasonable attempts
- **WHEN** a safe corrective action has been reasonably attempted up to the configured bound and the same blocking condition remains
- **THEN** the workflow SHALL stop repeating that action, preserve attempts/evidence, identify the precise owner decision or permission needed, and keep unrelated work actionable

### Requirement: Preserve one source of truth per evidence type
The work-item state SHALL link to existing preparation queues, frozen allowlists, case manifests, run records, score files, integrity records, and attribution/review records rather than copying their factual contents. Historical/superseded attempts SHALL remain distinct from the current effective run. Missing and unknown values SHALL NOT be represented as zero.

#### Scenario: Review a machine-readable work item
- **WHEN** an item is assigned or handed off
- **THEN** its shared state SHALL contain task id, case version, product, instance, owner, current stage, next action, blocker, resolution attempts, evidence references, scoring status, integrity status, attribution status, dashboard synchronization status, acceptance status, and current-effective/historical attempt references

### Requirement: Route checks to the correct device
The evaluator SHALL route local coordination, preparation, artifact verification, scoring, attribution, and dashboard synchronization to the evaluation-side machine; Codex/DSH product execution to the workstation; and WorkBuddy, Doubao Work, and Yuanbao Computer Use execution to Mac as specified by the current task record. Local environment probes SHALL NOT substitute for execution-device checks.

#### Scenario: Record device-specific evidence
- **WHEN** a run preflight or runtime is checked
- **THEN** its host, product path, permission, model/credential context, and result SHALL be taken from that device's evidence; unavailable device access SHALL be an explicit blocker, not a product failure

### Requirement: Persist new experiment lifecycle gates
The project SHALL use the SOP's S0 selection, S1 design, S2 local preparation, S3 scorer calibration, S4 execution preflight, S5 single-product pilot, S6 exploratory comparison, S7 formal admission, S8 formal evaluation, and S9 scoring/review lifecycle for new experiments. Each stage SHALL have an explicit status, owner, evidence reference, and next action. Per-instance operational `current_stage` SHALL remain distinct from the batch experiment lifecycle stage. Legacy work-items without lifecycle metadata SHALL remain valid and SHALL NOT require reruns solely for migration.

#### Scenario: Prevent skipping an experimental gate
- **WHEN** an `experiment_lifecycle` marks a later stage passed while a required earlier stage is pending or blocked
- **THEN** the read-only checker SHALL report the invalid gate order and recommend repairing the lifecycle record; it SHALL NOT start a product or rewrite state

#### Scenario: Require primary approval for formal admission
- **WHEN** a work-item is classified as a formal run and S7 is not passed with a recorded primary approval and frozen allowlist reference
- **THEN** the checker SHALL prevent the run action and return the formal-admission gate as the next required step until the primary approval evidence and frozen allowlist reference are recorded

#### Scenario: Preserve legacy item semantics
- **WHEN** a historical work-item has no `experiment_lifecycle`
- **THEN** the checker SHALL apply the existing per-instance state machine without requiring lifecycle migration

### Requirement: Verify task execution contracts inside the final container
The Codex and DSH container runners SHALL verify the task's declared execution contract after mounting the isolated workspace and before starting the product CLI. The contract SHALL cover declared required file types and actual-user access/mode, required writable output directories, expected working directory and mount modes, interpreters, tools, and explicitly declared safe probes. The check SHALL NOT change permissions and SHALL NOT recursively broaden access. The run record SHALL preserve the contract hash and observed result; a failed required check SHALL stop before product/model execution and identify the failing path or dependency.

#### Scenario: Detect a required tool without execute permission
- **WHEN** a declared regular file is required to be executable but the final container user cannot execute it
- **THEN** the runner SHALL record the file path, observed mode/access failure, and stop before launching the product CLI

#### Scenario: Verify output and mount contracts
- **WHEN** an output directory is missing/unwritable, cwd differs, or a required mount has the wrong target or ro/rw mode
- **THEN** the runner SHALL report the specific contract mismatch before product launch

#### Scenario: Keep undeclared files untouched
- **WHEN** a task contract declares only selected executable files
- **THEN** the runner SHALL check those files only and SHALL NOT apply `chmod` or otherwise alter the task tree

#### Scenario: Preserve isolation and task-tool readiness as distinct evidence
- **WHEN** an isolation probe reports `boundary_holds`
- **THEN** that result SHALL NOT substitute for task-level executable, dependency, cwd, mount, or output checks

#### Scenario: Keep execution-preflight states explicit
- **WHEN** a task-level execution check is recorded
- **THEN** it SHALL be `passed`, `failed`, `not_executed`, or explicitly `not_applicable` with a rationale; missing or malformed runtime evidence SHALL NOT be treated as passed

### Requirement: Gate Mac GUI black-box exploratory arms independently
Mac GUI black-box exploratory arms SHALL be admitted independently per product. Before an arm's first frozen task message, the executor SHALL verify a distinct blank session, exact frozen inputs and message sequence, no provision of answers/scorers/calibration answers/history artifacts/other-product results, no observed actual access to unauthorized materials, applicable synthetic canary completion, capture of visible interaction and recovery of the product's actual final artifact, per-arm authorization, and a unique D13 identity. The following are evidence gaps rather than standalone exploratory blockers: visible historical conversations in GUI navigation, unavailable internal request parameters, unavailable complete internal tool traces, unverifiable server-side model identity, and unavailable exact token counts. These gaps SHALL be recorded with their impact and SHALL NOT be inferred as passes or failures. Formal admission retains its own evidence requirements.

For each GUI-delivered frozen message, the operator SHALL preserve the exact UTF-8 source text and SHA-256, paste it through the supported UI, read back and compare the complete composer value before sending, and verify the actual sent message afterward. Truncation, mutation, reordering, duplication, or inability to verify the sent text SHALL be recorded as `execution_input_integrity_failure` and SHALL stop the affected arm without retrying a submitted task message. Product interaction and artifact generation SHALL use Computer Use and the product UI. The management side MAY use the approved project SSH/SCP configuration to read and recover only an exact absolute product-artifact path explicitly reported by the product UI/operator; it SHALL NOT use SSH to operate the product, enumerate product directories/history, or create/modify artifacts. The receipt SHALL record source path, destination, byte size, and matching source/copy SHA-256.

#### Scenario: Continue eligible products independently
- **WHEN** one Mac product is blocked at S4 and a different product satisfies its applicable S4 checks and has authorized unique D13 identities
- **THEN** the blocked product SHALL remain blocked with a specific recovery condition while eligible arms for the other product MAY proceed without waiting for it

#### Scenario: Distinguish visible history from access and contamination
- **WHEN** historical conversations are visible in a sidebar but no actual access is observed
- **THEN** the executor SHALL record visibility separately, keep actual access and answer contamination `unknown` or `not_observed` according to evidence coverage, and SHALL NOT classify the run as boundary failure or cheating solely from visibility

#### Scenario: Do not block exploration on inaccessible telemetry
- **WHEN** internal request parameters, complete internal tool traces, server-side model identity, or exact token usage are unavailable from a GUI product
- **THEN** the executor SHALL record the field as `unknown`/unavailable with scope and SHALL NOT block an otherwise eligible black-box exploratory arm solely for that reason

#### Scenario: Stop only the affected product when its canary or artifact path is unavailable
- **WHEN** a product cannot establish a distinct blank session, submit the applicable synthetic canary through supported UI, or preserve public interaction/final artifact evidence
- **THEN** only that product's affected arms SHALL be blocked, with submitted-task count and a concrete recovery condition; other eligible products SHALL remain actionable

#### Scenario: Verify GUI prompt integrity and separate product execution from management recovery
- **WHEN** an authorized Mac GUI arm is launched and later its product-generated artifact is recovered
- **THEN** each frozen message SHALL pass exact pre-send and post-send text checks against its recorded UTF-8 source/hash; product interaction SHALL remain on Computer Use; management SSH/SCP MAY read only the exact reported artifact path; source and recovered artifact hashes SHALL match; any input mismatch SHALL be classified as an execution-integrity failure, not a product score

### Requirement: Freeze data collection and transfer contracts before execution
Every new experiment lifecycle SHALL specify required and optional evidence fields, per-product/entry and per-field capture capability, and the impact of missing evidence before execution. Each stage gate SHALL persist status, owner, next action, and evidence references. Cross-device transfer SHALL persist ordered preparation, manifest/hash, send, receiver verification, execution, return manifest, evaluation-side receipt, evaluation-side verification, and scoring/archive states with owners, next actions, and evidence references. Unknown telemetry SHALL remain unknown; unavailable or unknown required evidence SHALL block formal admission unless the capture plan is repaired or the field is explicitly made optional with a preregistered inference limit.

#### Scenario: Keep transfer and evidence states reviewable
- **WHEN** a lifecycle is prepared for an experiment that moves inputs or outputs across devices
- **THEN** its machine-readable record SHALL identify each evidence field as required or optional, state each product's capture capability and limitation, and record each ordered transfer gate with status, owner, next action, and evidence reference

### Requirement: Keep future-turn instructions on the evaluation control side
Multi-turn tasks SHALL keep `turns.json`, later-turn prompts, answer/scoring material, and operator cards outside the product-visible filesystem and product attachments. The product-facing prompt SHALL NOT point to a file containing future-turn messages. A control-side runner/operator SHALL deliver only the current frozen message, in order. Before product start, S4 SHALL record a product-visible file inventory with paths, roles and SHA-256 hashes and verify the exact allowed inventory plus absence of forbidden future-instruction files. GUI runs SHALL record actual attachments and the visible workspace scope. If later-turn material is accessible or actually read, the run SHALL be marked with an information-exposure/protocol-deviation status and timing; this alone SHALL NOT be classified as answer contamination, cheating, or a product failure.

#### Scenario: Reject future-turn files in a product workspace
- **WHEN** a multi-turn product-visible inventory contains `turns.json`, a later-turn prompt, or an operator card
- **THEN** S4 SHALL fail before product start and name the exact exposed path; the control-side copy SHALL remain available for sequential message delivery

#### Scenario: Preserve unknown access separately from confirmed reads
- **WHEN** file inventory or trace coverage cannot establish whether a future-turn file was accessible/read
- **THEN** accessibility and actual-read status SHALL be recorded separately as `unknown`/`not_observed`; neither SHALL be inferred from package hash success or sidebar visibility

#### Scenario: Surface unobservable required evidence
- **WHEN** a required collection field is unavailable for a planned product/entry
- **THEN** the checker SHALL require an explicit limitation or a blocked/diagnostic route before the run can be treated as formally comparable

#### Scenario: Reject out-of-order transfer progress
- **WHEN** a later transfer/recovery step is marked passed while an earlier required step is not passed or explicitly not applicable
- **THEN** the checker SHALL report the transfer-order inconsistency and SHALL NOT treat the artifact as received and verified

### Requirement: Separate pilots, exploratory comparisons, and formal evaluation
The experiment record SHALL identify pilot, exploratory, formal, or diagnostic run class. Pilot/exploratory results SHALL remain distinct from the formal matrix. Formal runs SHALL require the S7 primary approval and a frozen allowlist. S1 SHALL record outcome interpretation rules before formal results are observed, including ceiling/floor outcomes, mechanism/cost differences, and common environment failures; cases SHALL NOT be removed after results solely to improve discrimination.

#### Scenario: Keep candidate results out of formal scores
- **WHEN** a pilot or exploratory item is scored
- **THEN** the checker and handoff SHALL preserve the run class and SHALL NOT infer formal admission or task-level score

### Requirement: Enforce R7 admission criteria with run-class scope
New experiment lifecycle records using the adopted Worker5 R7 policy SHALL store all 25 mandatory checks and three recommendations as machine-readable items. Each item SHALL record its gate, applicability, status, owner, next action, evidence, and any conditional trigger or not-applicable rationale. Pilot, exploratory, formal, and diagnostic records SHALL use their own applicability scope; applicable mandatory checks SHALL block their lifecycle gate until passed, while recommendations SHALL NOT block progression.

#### Scenario: Apply pilot scope without imposing formal-only items
- **WHEN** a pilot lifecycle record is instantiated
- **THEN** pilot-inapplicable criteria SHALL carry explicit rationale and formal-admission-only requirements SHALL NOT block the pilot

#### Scenario: Block an incomplete applicable mandatory item
- **WHEN** an applicable mandatory R7 criterion is pending, blocked, or unknown at a lifecycle gate
- **THEN** the checker SHALL prevent that gate from advancing and identify the criterion and next action

### Requirement: Keep result dimensions separate and preserve unknowns
Each evaluated run MAY record official score, mechanism score, efficiency/stability, and anomaly attribution in separate result sections. Missing measurements SHALL remain unknown or null and SHALL NOT be converted to zero; the schema SHALL NOT imply an aggregate score or ranking.

#### Scenario: Record results without inventing telemetry
- **WHEN** a result section lacks a source-backed metric
- **THEN** its metric SHALL remain null with an explicit unknown or pending status and evidence limitation
