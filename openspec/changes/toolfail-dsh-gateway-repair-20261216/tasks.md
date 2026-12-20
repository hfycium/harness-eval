# Tasks

- [x] Preserve the prior DSH attempt and its zero-request ledger as an invalid-condition diagnostic.
- [x] Implement DSH-only gateway/shim; keep controller token out of DSH and correct runner completion capture.
- [x] Add a deterministic local provider and isolated S4 harness for the real DSH CLI/Bash path.
- [x] Freeze the DSH adapter, input, controller, output contract and scorer hashes for the new batch.
- [x] Complete D13 manual duplicate and active-run checks; record the missing central SQLite ledger as unavailable.
- [x] Run normal and transient-error non-model S4 independently; verify calls `[0]` and `[23,0]`, events, report, secret boundary, collection and hashes.
- [x] After S4 passed, execute the already-authorized DSH normal and transient-error model runs once each; preserve the r02 adapter-defect attempt as unscorable.
- [x] Collect and hash evidence, score with the frozen scorer, compare with the valid Codex pair and update only the task-level diagnostic record/panel.
- [x] Run `openspec.cmd validate toolfail-dsh-gateway-repair-20261216 --type change --strict --no-interactive`; validation passed.
