# Tasks

## WorkBuddy (finish before starting Doubao Work)

- [x] Review repository status and preserve unrelated staged/unstaged/untracked work.
- [x] Review WorkBuddy scheduler UIA adapter, queue connector, Runner artifact collection/scoring path, configs, and prior smoke evidence.
- [x] Inspect current WorkBuddy UI without changing the product; record whether controls are observable.
- [x] Review official WorkBuddy Local Assistant Open API docs and existing adapter; record message/session identity and authorization as unverified.
- [x] Confirm the current account cannot use the Open API route because the application requires enterprise certification; remove OAuth from the implementation path for this account.
- [ ] Inspect supported keyboard/accessibility navigation for the WorkBuddy one-shot local scheduler while the client is foreground; verify target-window ownership before each input.
- [ ] Run a non-scoring synthetic scheduler-triggered task and verify independent product conversation/run identity, Connector access, declared workspace file round-trip, visible run history, timestamps, and Runner recovery.
- [ ] Freeze a selector/workflow map only from live observed UI controls; require one-shot execution and run-scoped run history/status.
- [ ] Implement the WorkBuddy automation-to-queue bridge without enabling a recurring task or bypassing one-item claim semantics.
- [ ] Create a dedicated synthetic queue/workspace, trigger one WorkBuddy automation run, and record product run ID, Connector claim/terminal receipts, artifact path/hash, and Runner recovery.
- [ ] Confirm answer/evaluator and other run artifacts are not product-visible; otherwise mark isolation unknown and do not claim blind testing.

## Host scoring integration

- [x] Review existing Runner SpreadsheetBench score flags and ordering; identify it as the intended host-side scoring path.
- [x] Confirm from implementation/evidence that the official comparator is only invoked when the selected archive entry has `collection_status=collected`; its invocation receives the Runner `run_id` and collected artifact hash. No scorer call is made when the archive entry is absent.
- [ ] Confirm the automatic score dispatch end-to-end with an eligible collected benchmark artifact without exposing scorer inputs to the product; do not use a public task for this change.
- [ ] Retain fixed evaluator revision/hash, raw official score, cell diagnostics, and run ID linkage in a new score output record.
- [ ] Keep synthetic smoke runs unscored; do not consume public tasks for this change.

## Doubao Work (start only after WorkBuddy synthetic chain is reviewed)

- [ ] Inspect Doubao Work automation entry, run-record identifiers, MCP/Connector configuration, and artifact delivery in the current product UI.
- [ ] Implement a Doubao-specific trigger bridge; do not reuse unverified WorkBuddy selectors or assume local workspace semantics.
- [ ] Run one dedicated synthetic queue item and record trigger/session ID, claim/terminal receipts, artifact path/hash, and Runner recovery.
- [ ] Assess answer/other-run file visibility separately; leave unverified boundary fields unknown.

## Closeout

- [ ] Update automation instructions and add a dated run record with accurate completed/blocked status.
- [ ] Ensure no periodic tasks remain enabled and no formal queue/public benchmark item was consumed.
- [ ] Summarize WorkBuddy stage, Doubao Work stage, automatic scoring status, and remaining blockers.
