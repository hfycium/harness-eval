# W1-COMMON-STATE-PILOT-01 — Work item

- **Object:** `CE-GOAL-REVISION-001`, paired multi-turn goal revision experiment. `CE-STATE-001` remains the source-candidate reference only.
- **Status:** Codex and DSH exploratory pairs complete and scored (four arms, all 10/10); six Mac arms were authorized but stopped before product UI due to missing product admission cards and exact canary instructions. D13 is reconciled `not_started` for all six; no Mac tasks submitted or scored. Primary acceptance pending.
- **Completed:** 27 calibration cases and 16 scorer tests remain recorded from S0-S3. DSH control/target scored 10/10 each. Under the later Codex recovery authorization, corrected Codex control and target-revision each completed once and scored 10/10. Six Mac packages were hash-verified; no Mac task was submitted.
- **Remaining:** Mac requires current product admission cards and exact synthetic canary instructions for WorkBuddy, Doubao Work, and Yuanbao Web. The six existing D13 IDs are terminal `not_started` and cannot be reused. Any new Mac attempt requires fresh explicit authorization and new D13 identities linked to these terminal attempts. Formal admission remains false.
- **Blockers:** Missing product admission cards and exact canary instructions; no Mac task was submitted and no product failure is inferred. Server-side model identity and comparable token totals remain unknown.
- **Acceptance criteria:** Keep official benchmark score `not_applicable`; preserve DSH's mechanism-only scores and Codex delivery error as separate layers; record unknown token totals as unknown; maintain no additional runs; keep formal admission false.
- **Latest evidence:** `runs/isolated/common-agent-goal-revision-20261216-02/results/analysis-attempt03.json`; `runs/isolated/common-agent-goal-revision-20261216-02/lifecycle.json`; `runs/isolated/common-agent-goal-revision-20261216-02/docs/MAC-COMPUTER-USE-PROMPT-AUTH-GATED-20261216.md`.
- **Mac authorization and dispatch:** Historical authorization: `runs/isolated/common-agent-goal-revision-20261216-02/mac-run-authorization-W1-MAC-GOAL-REVISION-AUTH-01.json`. Current six-row operational allowlist has `run_authorized=false`: `runs/isolated/common-agent-goal-revision-20261216-02/mac-run-allowlist-current.json`. D13 terminal closure: `runs/isolated/common-agent-goal-revision-20261216-02/results/mac-d13-not-started-reconciliation.json`; independent read-only check: `runs/isolated/common-agent-goal-revision-20261216-02/results/mac-d13-not-started-verification.json`; STOP-AND-HOLD remote verification: `runs/isolated/common-agent-goal-revision-20261216-02/results/mac-stop-and-hold-sync-verification.json`.
- **Historical evidence:**
  - `runs/isolated/common-agent-goal-revision-20261216-01/results/analysis.json`
  - `runs/isolated/common-agent-goal-revision-20261216-01/lifecycle.json`
  - `runs/isolated/common-agent-goal-revision-20261216-01/run-allowlist.json`
  - `runs/isolated/common-agent-goal-revision-20261216-01/docs/mac-computer-use-prompt.md`
  - `runs/isolated/common-agent-goal-revision-20261216-01/eval-private/results/calibration-results.json`
  - `openspec/changes/common-agent-goal-revision-experiment/`
- **Next owner:** Primary conversation for acceptance; Worker1 for adapter remediation only after explicit authorization.


Mac preflight closure: [report](runs/isolated/common-agent-goal-revision-20261216-02/results/mac-preflight-incoming/attempt01/status.md) (SHA-256 `209eee6524492b8fc200918ce3c1cb49e6cf814513ad9eda6d7e3da98de8ef5a`); [D13 not_started reconciliation](runs/isolated/common-agent-goal-revision-20261216-02/results/mac-d13-not-started-reconciliation.json). Current six rows are closed to reuse in [operational allowlist](runs/isolated/common-agent-goal-revision-20261216-02/mac-run-allowlist-current.json).
