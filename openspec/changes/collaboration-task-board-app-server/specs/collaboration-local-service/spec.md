## ADDED Requirements

### Requirement: Isolated local collaboration service
The system SHALL provide a local SQLite-backed collaboration service with versioned HTTP and MCP interfaces independent of evaluation records and evaluation execution modules. The service SHALL bind only to loopback, authenticate local HTTP mutations, validate origin/host and request size, and SHALL NOT expose filesystem, shell, or generic proxy operations.

#### Scenario: Persist task lifecycle independently
- **WHEN** an authorized caller creates or updates a collaboration task
- **THEN** task projection, monotonic revision, and append-only event are committed atomically in SQLite without reading or writing evaluation records or evidence

#### Scenario: Reject unauthorized or conflicting mutation
- **WHEN** a request lacks the current service-process cookie, has a forbidden origin, oversized body, invalid transition, or stale revision
- **THEN** the service rejects it without changing task state or event history

#### Scenario: Serve MCP and HTTP consistently
- **WHEN** an MCP tool or HTTP endpoint changes a task
- **THEN** both interfaces use the same validated service layer and return the committed revision and event identifier

### Requirement: Bind and dispatch only user-selected existing Threads
The Dispatcher SHALL operate on a Thread ID explicitly selected and supplied by the user. It SHALL use the current local Codex profile App Server, validate the exact thread with `thread/read`, restore it with `thread/resume`, send a turn with `turn/start`, and associate terminal notification with the persisted task, thread, dispatch attempt, and turn identifiers. It SHALL NOT enumerate private threads or create a Thread unless the user explicitly requests creation.

#### Scenario: Dispatch to a verified existing Thread
- **WHEN** a ready task has an explicit Thread binding, App Server contract is compatible, the target is idle, and all dispatch gates pass
- **THEN** the Dispatcher records an idempotent dispatch attempt, resumes that Thread, starts one turn, and records the matching turn ID and terminal notification

#### Scenario: Block an absent or invalid Thread selection
- **WHEN** there is no user-selected Thread ID, the Thread is not in the current profile, protocol compatibility is unknown, or the target has an active turn
- **THEN** dispatch is rejected or remains blocked/unknown and no new Thread is created

#### Scenario: Preserve primary acceptance
- **WHEN** an App Server turn completes and returns a parseable result
- **THEN** the service stores a structured submission and leaves the task `submitted` until a primary actor accepts or requests changes

### Requirement: Protect against duplicate dispatch and uncertain recovery
Each dispatch attempt SHALL have a unique idempotency key and persist state before external send. A `dispatching` attempt without a proven turn ID, missing completion event, process crash, timeout, or unrecognized notification SHALL become `unknown` or `interrupted` and SHALL NOT be automatically retried.

#### Scenario: Prevent duplicate turn starts
- **WHEN** the same idempotency key is submitted again or an attempt is already running/unknown
- **THEN** the existing attempt is returned and no second `turn/start` is sent

#### Scenario: Recover after uncertain failure
- **WHEN** service or App Server exits after dispatch begins but before a terminal event is persisted
- **THEN** the attempt is surfaced for manual reconciliation and the system does not silently resend or create a replacement Thread

### Requirement: Keep evaluation execution isolated while using native Host communication
Ordinary collaboration messages SHALL use the Host's native send/wait/read tools with the existing Codex account, permissions, and approval flow; they SHALL NOT require a separate MXC sandbox canary. The App Server direct-dispatch MCP operation SHALL NOT be advertised as the ordinary collaboration path. Evaluation product execution SHALL remain behind the existing Runner isolation and dispatch ledger controls. A mocked protocol test SHALL NOT be reported as a real App Server or model end-to-end pass.

#### Scenario: Ordinary collaboration uses the native Host path
- **WHEN** a user-selected existing Thread is idle and the task has passed the SQLite claim checks
- **THEN** the primary Host sends the prepared prompt through native TUI tools, collects the exact response, and records it for primary review without an MXC sandbox prerequisite

#### Scenario: Evaluation product isolation remains enforced
- **WHEN** an evaluation product run is requested
- **THEN** the Runner's evaluation identity, isolation, authorization, and duplicate-dispatch controls remain mandatory regardless of the collaboration communication path
