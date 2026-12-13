# Design

The repository enforces the Thread gate inside the existing `BEGIN IMMEDIATE` dispatch claim transaction. It examines dispatch rows and bound task states on that exact Thread, so separate MCP processes cannot race through an in-memory-only lock. Unresolved dispatches and tasks in `in_progress`, `submitted`, or `changes_requested` block unrelated task IDs with a typed error containing the blocking task/dispatch and state.

The same task may start a continuation only after primary `requestChanges` and an explicit task transition from `changes_requested` to `in_progress`. The new dispatch is a fresh idempotent attempt with its own turn ID and a `continuationOfDispatchId` event reference. Result completion verifies exact task/thread/dispatch/turn/message association and only submits while the task is in progress. Duplicate identical completion is idempotent; conflicting or stale completion records an anomaly and never overwrites a submitted result.

Unknown dispatches remain blocking through restart. Cancellation requires state `unknown`, exact Thread status `idle`, an observation no more than 120 seconds old, an exact confirmation token, and a non-empty reason. It changes the dispatch to a terminal failed state with an `authorized_cancellation` event. It never sends or retries work. An associated blocked task may then be resumed as a linked continuation.

Acceptance and return update the associated dispatch history. If a process fails between the task event and dispatch event, the next same-Thread claim reconciles only when the task's accepted/returned submission contains the exact dispatch ID. No old task submission or event is deleted; the collaboration task event history preserves the earlier submission.

Legacy task Markdown is an immutable snapshot. `materializeTaskDocument` renders with the current scope-aware template and writes a versioned file when the legacy path differs. Host handoff must use the returned materialized path and SHA, not reconstruct the legacy path. The collaboration Skill documents this rule.
