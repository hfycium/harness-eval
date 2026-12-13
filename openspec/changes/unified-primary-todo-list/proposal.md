# Proposal: Unified primary todo list

Add a read-only primary todo projection over existing collaboration SQLite tasks and evaluation work-item bundles. Keep each source authoritative; expose conflicting evaluation entries for reconciliation rather than selecting a winner. Add an explicit personal/collaboration category to newly authored collaboration tasks, defaulting older tasks to collaboration.

## Scope

- Add a loopback-authenticated read-only API projection and a todo view in the collaboration board.
- Discover only `work-items.json` bundles beneath `runs/review` and retain their source paths and batch IDs.
- Document legacy task-document behavior and prevent the default-readonly boundary from returning to newly generated handoffs.

## Out of scope

- No evaluation run, score, panel record, Runner, or historical artifact changes.
- No collaboration SQLite migration or task/event mutation for existing records.
