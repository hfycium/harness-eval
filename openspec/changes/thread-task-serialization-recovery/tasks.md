# Tasks

- [x] Enforce same-Thread task/dispatch gate inside SQLite transaction and return blocking state details.
- [x] Close associated dispatches on primary accept/return; link returned continuation attempts to prior dispatches.
- [x] Add audited reconciliation for legacy returned dispatches using exact task/dispatch/turn/response/primary-return event links.
- [x] Make native result completion strict, idempotent, anomaly-recording, and resistant to overwriting another submission.
- [x] Add explicit idle-verified cancellation for unknown attempts.
- [x] Add regressions for pending acceptance, returned continuation, cross-process concurrent claim, unknown, cancellation, and restart recovery.
- [x] Document in collaboration README and Skill; explain immutable legacy snapshots and current versioned handoff.
- [x] Validate OpenSpec and run focused tests/browser smoke with temporary SQLite only.
