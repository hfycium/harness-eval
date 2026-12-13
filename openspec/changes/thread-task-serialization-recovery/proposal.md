# Proposal: Serialize work on a shared Thread and recover returned tasks

Enforce a durable per-Thread work gate across task IDs. A dispatched task that is active, unknown, awaiting result submission, submitted for primary acceptance, or returned for revision reserves the Thread. Only its own returned task may resume; unrelated tasks wait until the original task is accepted, canceled, or explicitly reconciled. Returned work creates a new dispatch/turn linked to the original task and prior dispatch, then submits the new result for primary acceptance without discarding earlier task or dispatch events.

## Scope

- Collaboration SQLite repository, MCP flow, collaboration board/Skill guidance, tests, and this OpenSpec change.
- Explicit, audited cancellation of an unknown dispatch after a fresh idle observation and primary confirmation.
- No evaluation data, Runner, scores, or historical task records are rewritten.
