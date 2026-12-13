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
- **THEN** the raw scorer result SHALL be preserved and report score 0 recorded separately with evidence and human review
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
