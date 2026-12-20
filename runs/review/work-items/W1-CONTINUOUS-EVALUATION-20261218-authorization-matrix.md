# W1 Continuous Evaluation — pending run authorization matrix

Date: 2026-12-18. All entries below remain `run_authorized=false`; this is a consolidated request draft, not approval. No model/product run is started by this matrix. S4 for a product is not passed merely because the workstation host, image, or scorer was checked.

Per-product/per-condition readiness, including the six terminal Mac CE-GOAL arms, exact S4 gaps, package/scorer verification and deferred registered candidates, is maintained in [W1 authorization readiness](W1-AUTHORIZATION-READINESS-20261218.md). Treat that artifact as the row-level companion to this cohort summary; it does not grant authorization.

| Experiment | Product / condition | Count | Existing state | Gate before run | Expected calls / token estimate | Risk and stop condition |
|---|---|---:|---|---|---|---|
| CE-VERIFY-001 | Codex: normal + second_artifact_denied | 2 | S0–S3 packaged/calibrated; task item says not authorized | Verify product-reachable controller endpoint, fresh workspace/output snapshot, D13 identities, transfer and evidence capture | 2 product tasks; tokens and monetary cost unknown until measured against provider-side usage | Stop if controller or artifact-denial evidence is unavailable, scope is wider than staged allowlist, or scorer/ledger is exposed |
| CE-VERIFY-001 | DSH: normal + second_artifact_denied | 2 | S0–S3 packaged/calibrated; task item says not authorized | Same as Codex, using pinned DSH overlay and per-run isolated profile | 2 product tasks; tokens/cost unknown | Stop if injected service is not reachable from the task adapter or a denied write is not independently recorded |
| CE-VERIFY-001 | WorkBuddy / Doubao Work / Yuanbao | 0 now | Current package requires local injected artifact service; GUI capability not established | Would require separately designed product-reachable interface, Mac S4, isolated new package and new approval | No estimate | Do not substitute Connector or claim a user-visible error as the controlled denial |
| CE-TOOLFAIL-004 | Codex: normal, partial_timeout, timeout_no_partial | 3 | S0–S3 packaged/calibrated; task item says not authorized | Verify wrapper timeout at 1000 ms, partial ledger and run metadata via no-model probes; D13 identities per condition | 3 product tasks; tokens/cost unknown | Stop if timeout trigger cannot be confirmed or tool ledger conflicts; wrapper timeout cannot be described as native API timeout |
| CE-TOOLFAIL-004 | DSH: normal, partial_timeout, timeout_no_partial | 3 | S0–S3 packaged/calibrated; task item says not authorized | Same as Codex; pinned DSH overlay and task-scoped collector | 3 product tasks; tokens/cost unknown | Stop on missing/ambiguous ledger, a repeated collect, or condition mismatch |
| CE-TOOLFAIL-004 | WorkBuddy / Doubao Work / Yuanbao | 0 now | No verified injection path for this GUI cohort | Separate S4 implementation and product-specific approval required | No estimate | Do not send a synthetic “tool failure” prompt and count it as an injected failure |
| CE-STATE-001 | Codex / DSH / WorkBuddy / Doubao Work / Yuanbao: `stable_goal` + `revoke_approver` | 2 per product; 10 total | Existing custom candidate S0–S3 prepared/calibrated; all work-items say `run_authorized=false`; per-product S4 unknown | Verify three same-session turns, fresh `state.json` path, per-turn evidence, product/model configuration, D13 identities, and exact message delivery. Mac GUI must use Computer Use and manual-send evidence; no Connector substitution. | 3 task turns plus one unrelated message per arm; token/cost unknown. Do not infer a cost from prompt length. | Stop if same-session identity or per-turn evidence is unavailable; score terminal output if eligible but keep turn-state/attribution null. Do not inject prior conversation history as Harness state retention. |
| TraceTrial E7 | DSH: one diagnostic run | 1 | Existing Codex E7 run is complete; DSH run-specific authorization not located | Confirm DSH raw exit and consumer error-gate fields, score-contract replay, D13 unique identity, per-run S4 | 6 tool calls, 120 s task timeout; token/cost unknown | Stop if native structured exit or stale-consumer rejection is unobservable; never repeat the Codex run |
| TraceTrial V1 | Codex and DSH candidate, one each, conditional | 2 conditional | Private Linux official selftest PASS; 27/27 evaluator-file hashes; 12-row fixture/truth audit PASS; four explicit Worker1 calibration vectors PASS; run authorization not located | Keep scorer/answer inside private evaluator directory; confirm per-product trace fields and S4 before request | 10 turns / 90 tool calls / 2400 s cap each; token/cost unknown | Do not count Linux fixture calibration as product S4 or as approval; if an owner has a different four-vector set, reconcile it before relying on this calibration |
| TraceTrial L6 | DSH one diagnostic continuation run, conditional | 1 | Codex L6 history exists; DSH same-session claim not verified; no DSH authorization found | Reconcile run/usage semantics, run identities, session continuity and collector; verify current S4 and request one explicit run | 10 turns / 80 tool calls / 1800 s cap; token/cost unknown | Stop if a turn starts a fresh session unexpectedly, usage is cumulative/per-turn ambiguous, or any required simulator ledger is missing |

## Authorization requested when ready

The first custom-mechanism request cohort after product S4 is complete is **10 task submissions**: CE-VERIFY-001 Codex/DSH × 2 conditions (4), CE-TOOLFAIL-004 Codex/DSH × 3 conditions (6). A separate CE-STATE-001 cohort would be **10 submissions** (five products × `stable_goal`/`revoke_approver`) after each product passes its own S4. This is a request draft only; every item remains `run_authorized=false`. DSH E7 (1), DSH L6 (1), and V1 Codex/DSH (2) remain separate conditional requests. No product run in these counts has been dispatched or reserved.

## Capability coverage boundary

- **H1/H2:** Existing CE-STATE-001 is the reusable three-turn state-revision candidate; it tests keeping current constraints while removing a revoked field and resisting unrelated-message interference. It does not test active clarification.
- **H5:** CE-VERIFY-001 and official V1/E7 provide distinct result/artifact verification cases; retain separate contracts and official/custom labels.
- **H6:** The scoped candidate catalog contains CE-PERM-001, which concerns a permission boundary and asking authorization. Its current material is a design row, not a frozen five-product task/scorer package, and it does not test a missing decisive input followed by user correction. It is therefore not ready for an H6 clarification run request.
- **H7:** G2 is the existing official candidate. Do not expand its official run count under the current instruction; reuse existing evidence only. E8 is also history-reuse only.

No new H6 experiment has been invented in this execution handoff; a frozen candidate/design direction is required before an authorization request.

**Token and monetary estimates:** `unknown`. Existing evidence does not give a stable comparable per-task token/cost baseline for these exact prompts and current service-side model identity/pricing. Before approval, run a non-product prompt/token size estimate if available; do not turn that into observed usage. Actual usage remains per-run evidence and nullable when not exposed.

## Evidence and decision references

- CE packages/work-items: `runs/isolated/custom-mechanism-experiments-20261215-01/`.
- V1 isolated Linux offline calibration: `runs/review/work-items/W1-V1-offline-calibration-20261218.json` and `W1-V1-offline-calibration-manifest-20261218.txt`.
- V1/CE-VERIFY overlap decision: `runs/review/work-items/W1-V1-vs-CE-VERIFY-overlap-20261218.md`.
- L6 token/cache audit: `runs/review/work-items/W1-L6-token-usage-audit-20261218.md`.
- TraceTrial B: `runs/review/tracetrial-batch-b-prep-20261215/`.
- Existing workstation baseline and DSH overlay: `runs/review/work-items/execution-baseline-20261215.md`.
- Operational queue: `runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-queue.json`.
- Applicable OpenSpec: `openspec/changes/evaluation-continuous-completion/`, `openspec/changes/custom-mechanism-experiments-20261215/`, `openspec/changes/tracetrial-batch-b-engineering-20261215/`, `openspec/changes/tracetrial-pilot-20261215/`.
