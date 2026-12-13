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

### Requirement: Keep real evaluation dispatch gated
The system SHALL keep real evaluation tasks blocked until the App Server protocol has been verified against a user-selected dedicated test Thread and strict file access/egress isolation canaries have passed. A mocked protocol test SHALL NOT be reported as a real App Server or model end-to-end pass.

#### Scenario: Mocked dispatch without safety gates
- **WHEN** mock App Server tests pass but the dedicated Thread or isolation canary is absent
- **THEN** mock functionality may be used for development, while real evaluation dispatch remains disabled and is reported as blocked
