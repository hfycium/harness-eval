## ADDED Requirements

### Requirement: Manual collaboration task management
The dashboard SHALL provide an isolated collaboration task page for manually coordinating a primary conversation and delegated Codex conversations. It SHALL store task owner, executor thread identifier, input/output references, deliverables, acceptance criteria, dependencies, structured submission, and lifecycle state. It SHALL NOT create or send Codex threads automatically.

#### Scenario: Create and edit a task
- **WHEN** a user creates or edits a task with valid fields
- **THEN** the task is saved and an immutable creation or edit event is appended

#### Scenario: Preserve task history
- **WHEN** a task is edited, assigned, blocked, submitted, accepted, returned, or canceled
- **THEN** the task state is updated and a new event records actor, timestamp, task ID, and changes without modifying prior events

### Requirement: Validated task lifecycle and dependency rules
The system SHALL validate lifecycle transitions for `draft`, `ready`, `assigned`, `in_progress`, `submitted`, `accepted`, `blocked`, `changes_requested`, and `canceled`. Only the primary role SHALL accept, return, or cancel a task. A delegated result submission SHALL enter `submitted` and SHALL NOT directly accept the task. A task SHALL NOT enter `ready` or `assigned` while any dependency is not accepted. Self-dependencies, missing dependencies, and dependency cycles SHALL be rejected.

#### Scenario: Reject an invalid transition or unauthorized acceptance
- **WHEN** a caller requests a transition that is not allowed from the current state, or a non-primary actor accepts a result
- **THEN** the operation is rejected and no task or event is written

#### Scenario: Require accepted dependencies
- **WHEN** a task with a pending dependency is moved to `ready` or `assigned`
- **THEN** the operation is rejected and the pending dependencies are reported

#### Scenario: Require structured submission before acceptance
- **WHEN** an executor submits a result
- **THEN** the task enters `submitted`; it can enter `accepted` only after a primary actor accepts the submitted result

### Requirement: Isolated, conflict-safe persistence and data exchange
The collaboration page SHALL access persistence only through a storage interface using the `harnessEval.collaboration.tasks.v1` namespace. The persisted envelope SHALL include a schema version, monotonic revision, tasks, and append-only events. Writes SHALL use a single-writer lock and expected-revision check; unsupported locks or revision conflicts SHALL fail without overwriting. Other tabs SHALL observe storage changes and notify the user. JSON imports SHALL validate schema/version and references, preview conflicts before confirmation, and never overwrite same-ID records. JSON exports SHALL be importable by the same schema version.

#### Scenario: Preserve data across reloads and export/import
- **WHEN** a user saves tasks and exports the JSON envelope, then imports it into a separate empty store
- **THEN** the task data and history are restored and the import action is recorded

#### Scenario: Reject concurrent stale writes
- **WHEN** a tab attempts to write using an outdated revision or no exclusive lock is available
- **THEN** the write is rejected and existing data remains unchanged

#### Scenario: Preview import conflicts
- **WHEN** an import contains IDs already present in the local store
- **THEN** the user sees the conflicts before confirmation and existing records are not overwritten

### Requirement: Preserve evaluation records boundary
The collaboration task page SHALL use independent markup, scripts, styles, and storage. It SHALL NOT load or modify evaluation-record page code, shared evaluation styles/data, Runner/Adapter/Connector modules, evaluation scoring, or evaluation evidence. The overview page MAY add only a navigation link to the collaboration page.

#### Scenario: Open collaboration page
- **WHEN** a user navigates from the overview to collaboration tasks
- **THEN** the collaboration page loads its own assets and the evaluation-record page remains unchanged
