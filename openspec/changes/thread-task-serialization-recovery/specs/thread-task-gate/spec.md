# Thread task serialization and recovery

## ADDED Requirements

### Requirement: Serialize task work on one Thread
The collaboration service SHALL prevent an unrelated task from dispatching to a Thread while an associated task is active, unknown, awaiting result review, submitted for primary acceptance, or returned for revision.

#### Scenario: Another task is pending acceptance
- GIVEN a task on a Thread is submitted and awaits primary acceptance
- WHEN another task attempts dispatch to that Thread
- THEN dispatch SHALL be rejected with the blocking task, dispatch, and state visible, without creating a sendable prompt.

#### Scenario: Original returned task resumes
- GIVEN the primary returned a task and the same task was explicitly resumed
- WHEN a new dispatch is claimed on its bound Thread
- THEN the dispatch SHALL be associated with the same task and prior dispatch while receiving a new dispatch ID and turn ID.

#### Scenario: Unrelated task waits after return
- GIVEN a task on a Thread is `changes_requested`
- WHEN another task attempts dispatch to that Thread
- THEN the other task SHALL remain unsent and show the returned task as the blocker.

#### Scenario: Reconcile a legacy returned dispatch
- GIVEN a legacy dispatch remains `result_pending_review` although a primary return event was recorded
- WHEN the primary supplies that exact task, dispatch, and return event
- THEN the service SHALL verify the linked submission's thread, turn, and response-message IDs, append an audit event, and close only the stale dispatch while preserving task state and history.
- AND a missing or mismatched return link SHALL leave the dispatch unchanged.

### Requirement: Preserve result association and history
Completion SHALL require matching task, Thread, dispatch, and continuation turn IDs. A prior task submission SHALL not be overwritten by an unrelated or conflicting completion.

#### Scenario: Returned continuation completes
- GIVEN a resumed task has a fresh dispatch and turn
- WHEN the result matches those exact identifiers
- THEN it SHALL be appended as a new submitted event and require primary acceptance.

#### Scenario: Duplicate or mismatched completion
- GIVEN a completion has already been recorded or its identifiers do not match
- WHEN a duplicate or conflicting completion arrives
- THEN identical completion SHALL be idempotent; conflicting completion SHALL record an anomaly and leave the submitted task unchanged.

### Requirement: Reconcile unknown dispatch only with explicit authorization
An unknown dispatch SHALL continue to block the Thread until a primary explicitly confirms cancellation after a fresh idle observation.

#### Scenario: Unknown dispatch cancellation
- GIVEN an unknown attempt and a fresh `idle` observation for the same Thread
- WHEN the exact cancellation confirmation and reason are provided
- THEN the service SHALL append an authorized cancellation event and release the dispatch gate without sending or retrying a message.

#### Scenario: Stale observation or missing confirmation
- GIVEN an unknown attempt
- WHEN the observation is stale, the Thread is not idle, or confirmation is missing
- THEN cancellation SHALL be rejected and the Thread SHALL remain blocked.
