# manual-relay-transport Specification

## ADDED Requirements

### Requirement: Manual transport reuses the collaboration gates

The manual channel MUST reuse the existing SQLite dispatch claim, per-Thread task gate, FIFO head check, and idempotency key rules. It MUST NOT create a second dispatch path that bypasses `THREAD_TASK_PENDING`, queue ordering, or revision checks.

#### Scenario: Queue head only

- **WHEN** a task is enqueued and is not the FIFO head, or its queue item is already claimed
- **THEN** the manual handoff request is rejected with the existing queue or thread gate code
- **AND** no dispatch record and no relay package are created for the rejected task

#### Scenario: Duplicate handoff

- **WHEN** the caller repeats a manual handoff with the same idempotency key
- **THEN** the previous dispatch is returned with `sendAllowed=false` and `IDEMPOTENCY_KEY_ALREADY_CLAIMED`
- **AND** no second package, attempt increment, or message is produced

### Requirement: Manual transport must not fabricate Host evidence

A manual dispatch MUST NOT record Host turn IDs, response message IDs, or a verified Thread binding. The dispatch row MUST carry `transport=manual`, and the submitted result note MUST record `host_verification` as `none` together with the executed Worker label and the reply content SHA-256.

#### Scenario: Handoff prepared

- **WHEN** a manual handoff is prepared for an explicitly bound Worker
- **THEN** the thread binding state remains `selected_unverified`
- **AND** the dispatch is marked `transport=manual` and the relay package path and SHA-256 are appended to dispatch events

### Requirement: Manual fill-back stays pending primary review

A manual reply MUST be parsed into the standard result envelope and submitted as `submitted` only. The channel MUST reject empty replies, unfilled templates, unknown status values, oversized replies, and conflicting second submissions for the same task.

#### Scenario: Structured RESULT block

- **WHEN** the Worker returns the unified RESULT block or a JSON envelope with a supported execution status
- **THEN** the task moves to `submitted`, `requiresPrimaryAcceptance` is true, and no acceptance is recorded

#### Scenario: Repeated identical fill-back

- **WHEN** the identical reply is submitted again for the same dispatch
- **THEN** the call is idempotent and returns the existing submission
- **AND** a different reply for the same task is rejected with `TASK_RESULT_CONFLICT`

### Requirement: Manual state survives restart without resend

Manual dispatch state, relay artefacts, queue position, and pending review MUST survive a service restart. Restart recovery MUST NOT resend, auto-complete, or auto-accept a manual dispatch, and a task with an unknown manual dispatch MUST NOT be redispatched until the primary reconciles it.

#### Scenario: Restart with pending manual result

- **WHEN** the service restarts while a manual dispatch awaits a reply
- **THEN** the dispatch remains in its pre-restart state, the queue item stays claimed, and the relay scan still reports the pending item

### Requirement: Relay files are a bounded, read-only signal

Relay package and result files MUST be size-bounded. Scanning the relay inbox MUST be read-only and MUST NOT submit results, change dispatch state, or increment attempts.

#### Scenario: Result file present but not submitted

- **WHEN** a result file exists and parses correctly
- **THEN** the scan reports `exists=true`, `parseable=true`, and the preview, while the dispatch state and task status stay unchanged
