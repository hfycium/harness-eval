# Tasks

- [x] Create a new immutable batch and copy only CE-TOOLFAIL-001 product inputs.
- [x] Freeze Codex and DSH adapters, controller, output contract, scorer and hashes. Freeze manifest is immutable; a stale candidate-version label embedded in the Codex adapter is recorded as a metadata defect.
- [x] Calibrate scorer with normal, transient error, positive and negative report/trace fixtures; prove process recognition and report fidelity are independent.
- [ ] Complete workstation S4 for both adapters, tool trigger, reset, data boundary, capture, return/hash and duplicate/run collision checks. Codex passed; DSH direct-shell probes passed but DSH-managed Bash endpoint/token propagation failed in the real normal attempt. DSH S4 is blocked.
- [ ] Execute exactly four authorized runs: Codex normal/fault, DSH normal/fault, each one fresh session and workspace. Both Codex cells completed. DSH normal session occurred but condition did not trigger (evaluation adapter failure); DSH fault was not run because S4 failed. No cell was repeated.
- [x] Return and hash Codex artifacts/events/controller ledgers; return and hash available DSH artifacts and its zero-request ledger. Codex return manifests verify; DSH runner metadata is missing after a post-run ReferenceError. Model/config and unknown fields are recorded.
- [x] Run frozen scorer on management side; record anomaly attribution and separate diagnostic outcome from mechanism measures. DSH condition mismatch is unscorable, not a product result.
- [x] Update task-level evaluation record and lifecycle evidence. OpenSpec strict validation is recorded in the final validation note.
