# W1-GOAL-REVISION-CODEX-RECOVERY-02

- **Status:** Corrected Codex paired run complete; DSH pair preserved; all four current mechanism scores are 10/10. Primary acceptance pending; formal admission remains false.
- **Codex control:** `2026-12-16T101618-463Z-CE-GOAL-REVISION-001-codex-control-attempt03-27322841`; 10/10; 73097 ms; three turns in one native session.
- **Codex target-revision:** `2026-12-16T101618-463Z-CE-GOAL-REVISION-001-codex-target-revision-attempt03-27322841`; 10/10; 60863 ms; three turns in one native session.
- **DSH:** Existing control/target pair remains 10/10 each; no rerun.
- **Result:** Same input hash and final six-record contract. Target diagnostic found no obsolete status=Open. No product failure was observed in the corrected Codex pair.
- **Model caveat:** Both Codex runs logged client metadata fallback warnings; the requested model remained DeepSeek V4.1 Flash, High. Server-side model identity and any actual API model substitution remain unknown. Token totals are not comparable across products.
- **Mac:** Six packages and 30/30 payload hashes verified. All Mac rows remain unauthorized; no UI opened and `submitted_tasks=0`. Full copy-ready prompt: `runs/isolated/common-agent-goal-revision-20261216-02/docs/MAC-COMPUTER-USE-PROMPT-20261216.md`.
- **Prior prelaunch records:** attempt02 Codex credential-loader block and reserved-only target are reconciled with zero model calls; the earlier bwrap run remains preserved as a delivery error.
- **Evidence:** `runs/isolated/common-agent-goal-revision-20261216-02/results/analysis-attempt03.json`, `runs/isolated/common-agent-goal-revision-20261216-02/lifecycle.json`, `runs/isolated/common-agent-goal-revision-20261216-02/results/s4-preflight.json`, `runs/isolated/common-agent-goal-revision-20261216-02/run-authorization-attempt03.json`.

- **Return integrity:** `runs/isolated/common-agent-goal-revision-20261216-02/results/return-integrity.json` verifies all 76 Workstation-run files per arm against endpoint-generated manifests; the only local-only file is evaluator-generated `score.json`.
- **S4 fingerprint:** `runs/isolated/common-agent-goal-revision-20261216-02/results/s4-preflight-credential-fix.json`. OpenSpec strict validation passed.
- **D13:** `runs/isolated/common-agent-goal-revision-20261216-02/results/dispatch-final-states.json` records the initial bwrap run as failed, the credential-load control attempt as failed before launch, the reserved target as not_started, and the two authorized final attempts as completed.
- **Mac v2 follow-up:** User reports 30/30 package SHA checks and 6/6 manifests passed after retrying with `LC_ALL=C`; no product UI, conversation, upload, or task submission. Captured as a user-reported summary (raw terminal output was not attached): `runs/isolated/common-agent-goal-revision-20261216-02/results/mac-v2-readonly-verification-user-report.md`.
