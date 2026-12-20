## ADDED Requirements

### Requirement: Prefer the host-native channel for an explicitly selected existing Codex conversation
The system SHALL use the current Codex Host's native existing-thread communication capability as the preferred path for ordinary conversation handoffs when available. It SHALL NOT create a thread, broaden permissions, or require a separate account/profile. App Server dispatch SHALL remain an optional compatibility path and SHALL NOT send the same task concurrently with the native path.

#### Scenario: Select only a user-designated test conversation
- **WHEN** no user-provided thread identifier or unique locating clue exists
- **THEN** the system SHALL NOT enumerate conversations, read thread content, or send a message
- **WHEN** the user provides a locating clue or exact thread identifier for a harmless test
- **THEN** the system MAY inspect only the minimum thread metadata needed to confirm that exact target and its availability

#### Scenario: Send a short pointer to the full shared task
- **WHEN** a task is bound to a user-confirmed existing thread and is claimed once
- **THEN** the full task SHALL remain in shared SQLite and a versioned task Markdown file SHALL contain inputs, outputs, allowed and forbidden edit scope, acceptance conditions, blockers, and result format
- **AND** the native message SHALL carry only task id, the exact task-file path, a concise goal, and result-file path within the Host 1,000 UTF-8 byte limit
- **AND** the task document path and content hash SHALL be associated with the dispatch record
- **AND** the worker SHALL read only that task document and its listed materials, without retrieving unrelated thread history

#### Scenario: Return a compact pointer to a structured result
- **WHEN** the worker finishes the task
- **THEN** the worker SHALL save the structured result to the task's versioned result path and return only task id, status, a short summary, and result path in the conversation
- **AND** the primary caller SHALL read and validate that result before submitting it to shared SQLite and the board

#### Scenario: Associate response and preserve manual acceptance
- **WHEN** the host-native tool returns a target response
- **THEN** the service SHALL associate the response with the task, bound thread, and local dispatch attempt; it SHALL record a host turn/response id only when actually provided, preserve unavailable identifiers as unavailable, store a bounded structured submission, and require primary manual acceptance

#### Scenario: Fail closed on busy, duplicate, or uncertain sends
- **WHEN** a target is busy, the same dispatch attempt is repeated, the host result is uncertain, or service state is unknown
- **THEN** the system SHALL not send a second message or silently retry; it SHALL surface blocked/unknown state for manual reconciliation
- **AND** a successful Host `send_message_to_thread` call made while that Thread is active SHALL NOT be interpreted as a queued-turn acknowledgement
- **AND** the caller SHALL wait/read the active turn, then prepare and send the next task as a new explicit dispatch only after the Thread is idle and the prior result is reviewed

#### Scenario: Claim the native dispatch before sending
- **WHEN** the primary caller presents the exact bound thread id, a fresh observed `idle` state, and an idempotency key
- **THEN** the MCP service SHALL atomically create/claim one dispatch and return a sendable prompt only to the caller that wins the claim; duplicate, stale, busy, or unknown requests SHALL return no sendable prompt
- **AND** a newly claimed task SHALL move from `assigned` to `in_progress` so the shared board reflects execution
- **AND** a fresh busy/unknown observation for a still-assigned task SHALL move it to `blocked` without creating a dispatch

#### Scenario: Idempotent replay after task state changes
- **WHEN** the same task/thread/idempotency key is prepared again after its task record or state has changed
- **THEN** the service SHALL return the original dispatch ID and state with no prompt, without requiring a new idle observation or generating another task document version

#### Scenario: Persist a completed native response
- **WHEN** the primary caller submits a completed response with matching task id, thread id, dispatch id, and host-provided turn id
- **THEN** the service SHALL validate the structured result, persist the host identifiers and bounded result, transition the task to `submitted`, and leave acceptance to the primary caller

#### Scenario: Preserve uncertainty after send
- **WHEN** sending or waiting fails before a trustworthy terminal result is available
- **THEN** the caller SHALL record `unknown`/`interrupted` against the claimed dispatch and SHALL NOT automatically resend it

#### Scenario: Report observability and usage honestly
- **WHEN** native communication is tested
- **THEN** client visibility, manual intervention, completion latency, busy detection, context exposure, and token usage SHALL be reported only from observed evidence; unavailable metrics SHALL be marked unavailable rather than estimated

### Requirement: Persist and serialize per-Thread task queues
The system SHALL persist an explicit FIFO queue for assigned tasks bound to the same existing Thread. Enqueueing SHALL not send or interrupt a message. Only the queue head may be prepared after a fresh idle observation, and the queue SHALL advance only after primary acceptance. Busy, claimed, unknown, or interrupted head items SHALL prevent later tasks from overtaking them. Recovery SHALL preserve order and SHALL never resend an uncertain dispatch.

#### Scenario: Enqueue idempotently and preserve FIFO order
- **WHEN** an assigned task is explicitly bound to a Thread and enqueued more than once
- **THEN** it SHALL have one durable queue item and retain its original sequence
- **AND** later tasks on that Thread SHALL receive later sequence numbers

#### Scenario: Do not dispatch while the Thread is active or unknown
- **WHEN** the queue head is prepared with a fresh `active` or `unknown` observation
- **THEN** the service SHALL return no sendable prompt and SHALL leave the queue order intact

#### Scenario: Advance only after review
- **WHEN** the queue head has returned a result
- **THEN** it SHALL remain the claimed head until the primary caller accepts or returns that task
- **AND** the next queued task SHALL not be prepared before the prior result is reviewed and the Thread is freshly observed idle

#### Scenario: Recover a process interruption without duplicate send
- **WHEN** a dispatch exists for the deterministic queue attempt but the queue claim was not durably completed
- **THEN** recovery SHALL associate the existing dispatch with the head item, return no prompt, and require reconciliation
- **AND** restart SHALL not reorder the queue or retry an unknown dispatch
