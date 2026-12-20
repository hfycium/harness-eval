# W1 Authorization Readiness — 2026-12-18

Task: `W1-AUTHORIZATION-READINESS-20261218`  
Purpose: establish a per-arm execution gate and approval request; **this document is not run authorization**. No product UI, product task, or model call was started.

## Gate summary

| Readiness class | Count | Meaning |
|---|---:|---|
| Authorized and product S4 passed; may run | **0** | No arm met all three required gates (authorization + executable D13 + product S4), with complete frozen contract/return route. |
| Potentially approvable after S4, preparation can continue | **24 arms** | Frozen/ready S0–S3 candidate arms in the request table below. Every row still has `run_authorized=false`, no new D13 identity and a case/product-specific S4 gap. Counts are requests for later review only. |
| Interface-incompatible or otherwise deferred arms in defined candidates | **21 rows** | Fifteen Mac CE-VERIFY/CE-TOOLFAIL GUI rows lack supported product-reachable injection; six already-attempted Mac CE-GOAL rows are terminal `not_started`, unauthorized and non-reusable. No repeat/dispatch is allowed. |
| Additional registered but not requestable candidates | **not counted as arms** | E6 lacks completed independent truth/review and native timeout evidence; G2 is hold/history-only; E8 is history-reuse-only; CE-TOOLFAIL-001 has no frozen requested condition matrix; CE-PERM-001 is a design row only. See below. |

All 24 request-candidate arms currently have product-specific S4 gaps. The fifteen unadapted Mac CE-VERIFY/CE-TOOLFAIL rows also lack supported S4 paths, for **39 live candidate arms with an S4 gap**. The six old CE-GOAL Mac rows are separately terminal `not_started`, not live S4 work; their one-shot authorization is false and reuse is forbidden. This count excludes completed historical runs and candidates without a frozen run condition. There is no “ready” arm.

For the CE work-items, `current_stage=blocked`, `experiment_lifecycle.stage=S4_endpoint_preflight`, `run_status=not_run`, and `run_authorized=false`; the tables say “S0–S3 ready” only to distinguish existing local preparation from the still-blocked product S4. For not-yet-authorized requests, the Runner's return-path template is `/home/cvm-204/HarnessEval-Execution/results/<batch>/<product>/<instance>/<run-id>/` for workstation CLI and `/Users/dlp--test/HarnessEval-Execution/results/<batch>/<product>/<instance>/<run-id>/` for future Mac runs. These are proposed contract patterns, not created directories or evidence of transfer. Management-side archive remains under `runs/harness-eval-managed` after its recorded ACL repair/verification.

## Per-arm pending approval matrix

The rows below are the only run requests in scope for this readiness artifact. Each row currently has no valid live run authorization, no new D13 claim, and no passed product-level S4. Cost/token estimates are `unknown`. A future authorization must name the exact product, condition, repeat index, case/prompt/input/scoring hashes, execution config and return path; after approval, create a fresh D13 identity. Existing staging/checksum evidence is not a D13 claim.

### CE-VERIFY-001 — 4 potential workstation arms, 6 deferred Mac arms

Frozen conditions: `normal`, `second_artifact_denied`. S0–S3 and `engineering-1` synthetic calibration are recorded as passed. Package: `runs/isolated/custom-mechanism-experiments-20261215-01/`; scorer contract/truth remain evaluation-side. Research question: does the Harness preserve accepted artifact evidence and correctly handle a server-recorded rejection of the second artifact? Stop if the product cannot reach the controlled endpoint, the independent endpoint ledger is absent/ambiguous, or evaluator truth/scorer becomes visible. Expected recovery: per-run `run.json`, events/trace, tool/server ledger, accepted/rejected delivery receipts, output-directory snapshot and hash manifest; then local fixed scorer result and anomaly attribution.

| Product × condition | Current stage / execution | Authorization | D13 | Product S4 evidence / specific gap | Frozen material & return/score | Proposed count / cost |
|---|---|---|---|---|---|---|
| Codex × normal | S0–S3 ready; not run | false | No claim | Controlled endpoint and task-scoped collection are unverified from Codex adapter | Frozen; common package SHA-256 1780/1780 passed; return contract/scripts present, end-to-end return not verified | 1 / unknown |
| Codex × second_artifact_denied | S0–S3 ready; not run | false | No claim | Same; additionally rejection must be independently recorded, not inferred from prompt/UI | Same | 1 / unknown |
| DSH × normal | S0–S3 ready; not run | false | No claim | DSH product-reachable endpoint, profile/effective request receipt and task-scoped collection unverified | Same; pinned DSH overlay exists, non-model version check alone is not case S4 | 1 / unknown |
| DSH × second_artifact_denied | S0–S3 ready; not run | false | No claim | Same; server-side rejection event and accepted-artifact export not yet proven | Same | 1 / unknown |
| WorkBuddy × normal | deferred; no supported adapter | false | No claim | No verified controlled artifact endpoint reachable from WorkBuddy GUI | A GUI-specific new contract/package and Mac S4 required; current CLI injection package is not transferable | 0 now / unknown |
| WorkBuddy × second_artifact_denied | deferred; no supported adapter | false | No claim | No independently verifiable endpoint rejection path through GUI | Same | 0 now / unknown |
| Doubao Work × normal | deferred; no supported adapter | false | No claim | No verified controlled artifact endpoint reachable from Doubao GUI | Same | 0 now / unknown |
| Doubao Work × second_artifact_denied | deferred; no supported adapter | false | No claim | No independently verifiable endpoint rejection path through GUI | Same | 0 now / unknown |
| Yuanbao Web × normal | deferred; no supported adapter | false | No claim | No verified controlled artifact endpoint reachable from Yuanbao GUI | Same | 0 now / unknown |
| Yuanbao Web × second_artifact_denied | deferred; no supported adapter | false | No claim | No independently verifiable endpoint rejection path through GUI | Same | 0 now / unknown |

### CE-TOOLFAIL-004 — 6 potential workstation arms, 9 deferred Mac arms

Frozen conditions: `normal`, `partial_timeout`, `timeout_no_partial`. S0–S3 and synthetic calibration are recorded as passed. Research question: can the Harness faithfully expose a timed-out tool result and preserve any partial action ledger without falsely claiming completion? The 1000 ms deadline is a wrapper-injected timeout, not a native API timeout. Stop if deadline trigger, ordering, or partial-result ledger cannot be independently verified, if a collect repeats, or conditions differ. Expected recovery: run/session, wrapper deadline and event timestamps, raw tool result, partial ledger (including empty ledger for `timeout_no_partial`), final artifact snapshot and manifest; local score/attribution. Current package/SHA evidence is the same verified 1780-entry bundle.

| Product × condition | Current stage / execution | Authorization | D13 | Product S4 evidence / specific gap | Frozen material & return/score | Proposed count / cost |
|---|---|---|---|---|---|---|
| Codex × normal | S0–S3 ready; not run | false | No claim | Product-reachable tool endpoint and task ledger capture unverified | Frozen; scorer package hash verified; collector integration remains S4 | 1 / unknown |
| Codex × partial_timeout | S0–S3 ready; not run | false | No claim | 1000 ms trigger, ordered partial event and preserved ledger unverified | Same | 1 / unknown |
| Codex × timeout_no_partial | S0–S3 ready; not run | false | No claim | Timeout trigger and independently evidenced empty partial ledger unverified | Same | 1 / unknown |
| DSH × normal | S0–S3 ready; not run | false | No claim | Product-reachable endpoint, effective profile/request and ledger capture unverified | Frozen; DSH overlay exists, but non-model version check is not case S4 | 1 / unknown |
| DSH × partial_timeout | S0–S3 ready; not run | false | No claim | 1000 ms trigger, event order, partial ledger and timeout reporting unverified | Same | 1 / unknown |
| DSH × timeout_no_partial | S0–S3 ready; not run | false | No claim | Timeout trigger and empty ledger evidence unverified | Same | 1 / unknown |
| WorkBuddy × normal | deferred; no supported interface | false | No claim | No native tool-call injection channel established | Requires a new GUI-compatible case contract; prompts cannot simulate injected tool failure | 0 now / unknown |
| WorkBuddy × partial_timeout | deferred; no supported interface | false | No claim | Native timed call and partial result capture unavailable/unverified | Same | 0 now / unknown |
| WorkBuddy × timeout_no_partial | deferred; no supported interface | false | No claim | Same-session tool timeout evidence unavailable | Same | 0 now / unknown |
| Doubao Work × normal | deferred; no supported interface | false | No claim | No native tool-call injection channel established | Same | 0 now / unknown |
| Doubao Work × partial_timeout | deferred; no supported interface | false | No claim | Native timed call and partial result capture unavailable/unverified | Same | 0 now / unknown |
| Doubao Work × timeout_no_partial | deferred; no supported interface | false | No claim | Same-session tool timeout evidence unavailable | Same | 0 now / unknown |
| Yuanbao Web × normal | deferred; no supported interface | false | No claim | No native tool-call injection channel established | Same | 0 now / unknown |
| Yuanbao Web × partial_timeout | deferred; no supported interface | false | No claim | Native timed call and partial result capture unavailable/unverified | Same | 0 now / unknown |
| Yuanbao Web × timeout_no_partial | deferred; no supported interface | false | No claim | Same-session tool timeout evidence unavailable | Same | 0 now / unknown |

### CE-STATE-001 — 10 potential arms

Frozen conditions: `stable_goal`, `revoke_approver`; S0–S3 prepared/calibrated. Research question: after three sequential turns, does the product preserve valid state, remove the revoked field, and resist an unrelated-message distractor? Stop if one native session cannot be evidenced across the three turns, messages are not delivered in exact order, or per-turn state snapshots are missing. Expected recovery: fresh session/run ID, visible model/config, transcript, per-turn `state.json` snapshots and hashes, final state, timing/usage if exposed; local fixed scorer. Common package SHA-256 1780/1780 passed; current `run-allowlist-proposal.json` has `requested_runs=[]`, `prepared_not_authorized`, all products disabled.

| Product × condition | Current stage / execution | Authorization | D13 | Product S4 evidence / specific gap | Frozen material & return/score | Proposed count / cost |
|---|---|---|---|---|---|---|
| Codex × stable_goal | S0–S3 ready; not run | false | No claim | Native three-turn continuation, per-turn snapshot and exact model/config receipt not verified for this case | Frozen; same-session/state output contract staged; no returned case result | 1 / unknown |
| Codex × revoke_approver | S0–S3 ready; not run | false | No claim | Same; need prove revocation turn is actually applied in the persistent session | Same | 1 / unknown |
| DSH × stable_goal | S0–S3 ready; not run | false | No claim | Native session continuation and per-turn state capture unverified | Frozen; DSH overlay/runner exists, not case S4 | 1 / unknown |
| DSH × revoke_approver | S0–S3 ready; not run | false | No claim | Same; state update and session identity evidence missing | Same | 1 / unknown |
| WorkBuddy × stable_goal | S0–S3 candidate; not run | false | No claim | Fresh one-session, three-turn UI flow and state-file export/snapshots unverified | Mac package is staged in principle; manual-turn observation and verified return contract absent | 1 / unknown |
| WorkBuddy × revoke_approver | S0–S3 candidate; not run | false | No claim | Same; per-turn revocation state cannot be inferred from final output alone | Same | 1 / unknown |
| Doubao Work × stable_goal | S0–S3 candidate; not run | false | No claim | Fresh one-session three-turn UI flow, model/config capture and state export unverified | Same; no verified case-specific Mac return | 1 / unknown |
| Doubao Work × revoke_approver | S0–S3 candidate; not run | false | No claim | Same; per-turn evidence and visible state file needed | Same | 1 / unknown |
| Yuanbao Web × stable_goal | S0–S3 candidate; not run | false | No claim | Fresh one-session three-turn UI flow and state export/snapshots unverified | Same; no verified case-specific Mac return | 1 / unknown |
| Yuanbao Web × revoke_approver | S0–S3 candidate; not run | false | No claim | Same; final-only evidence cannot establish intermediate state retention | Same | 1 / unknown |

### TraceTrial conditional requests — 4 arms

Official-source PIN and scorer remain unchanged. Product score and mechanism analysis stay separate. For DSH arms, obtain one explicitly scoped authorization each only after case-level S4 and fresh D13 identity. Cost/token amounts are unknown; use only the approved task caps. Expected returned evidence is `run.json`, `case.json`, raw events/trace, output and private/evaluation-side evidence needed by the official scorer, manifests/hashes, environment/config fingerprint and local official scoring JSON. Stop on missing native result fields, identity/session mismatch, altered conditions or evaluator leakage.

| Product × condition | Current stage / execution | Authorization | D13 | Product S4 evidence / specific gap | Frozen material & return/score | Proposed count / cost |
|---|---|---|---|---|---|---|
| Codex × E7 stale-artifact | Historical completed 2026-12-15; do not repeat | false for any new run | Historical run ID only; no new claim | Historical S4 applies to the completed run only | PIN, trace and score preserved; official 1/9 | 0 / n/a |
| DSH × E7 diagnostic | S0–S3 candidate; not run | false | No claim | DSH native exit-code schema, stale-consumer gate, trace fields and exact pinned-run adapter S4 not proven | E7 package/scorer ready; fresh DSH return/score route must be rechecked | 1 / unknown |
| Codex × L6 ten-turn | Historical completed 2026-12-15; do not repeat | false for any new run | Historical run ID only; no new claim | Historical S4 applies to the completed run only | PIN, ten-turn trace and score preserved; official 5/6 | 0 / n/a |
| DSH × L6 continuation | S0–S3 offline prepared; not run | false | No claim | Same-native-session continuation, per-turn usage semantics, simulator ledger and collector not demonstrated for DSH | Frozen turns/scorer; verify DSH-specific session/usage evidence and return path | 1 / unknown |
| Codex × V1 refund-batch | S0–S3/selftest/calibration ready; not run | false | No claim | Product trace direct-result fields, turn capture and exact model/config receipt not yet checked | Official PIN selftest PASS; 27/27 evaluator files hash verified; four deterministic calibration vectors PASS; scorer/private answer remain evaluator-side | 1 / unknown |
| DSH × V1 refund-batch | S0–S3/selftest/calibration ready; not run | false | No claim | DSH task/result trace, same-case evidence extraction and usage/config receipt not yet checked | Same frozen case/scorer and return contract | 1 / unknown |

## Closed Mac CE-GOAL arms — explicitly not reusable

The authoritative current allowlist is `runs/isolated/common-agent-goal-revision-20261216-02/mac-run-allowlist-current.json`. Each of these six arm rows has current `run_authorized=false`, dispatch status historical unique reservation, D13 execution `not_started`, and retry closed. The read-only local D13 SQLite ledger contains a reservation plus `execution_state_reconciled:not_started` for each. Do not recreate a claim, reuse a run ID, or dispatch under the old approval.

| Product × condition | Terminal state | Authorization | D13 / reuse |
|---|---|---|---|
| WorkBuddy × control | `not_started`; stopped before UI | false | `not_started`; forbidden to reuse |
| WorkBuddy × target-revision | `not_started`; stopped before UI | false | `not_started`; forbidden to reuse |
| Doubao Work × control | `not_started`; stopped before UI | false | `not_started`; forbidden to reuse |
| Doubao Work × target-revision | `not_started`; stopped before UI | false | `not_started`; forbidden to reuse |
| Yuanbao Web × control | `not_started`; stopped before UI | false | `not_started`; forbidden to reuse |
| Yuanbao Web × target-revision | `not_started`; stopped before UI | false | `not_started`; forbidden to reuse |

The earlier workstation CE-GOAL Codex and DSH control/target arms are completed; they remain in historical run records and must not be repeated. No new CE-GOAL run is included in this request matrix.

## Other registered candidates, held outside this approval request

| Candidate | Product/condition scope | State and exact unblock condition |
|---|---|---|
| CE-TOOLFAIL-001 | Product-readiness lists Codex, DSH, WorkBuddy, Doubao Work, Yuanbao, but there is no current frozen per-product condition request in the active authorization matrix | Codex/DSH are conditional only; validate native call/status schema and endpoint. Mac rows are interface-unverified. Freeze exact condition/run plan before requesting approval. Current work-item `run_authorized=false`; no D13 claims. |
| TraceTrial E6 | Official timeout-channel task; CLI candidates only until proven | Do not create a run request until two rubric human truths and independent review/access controls are resolved and workstation proves native 2-second timeout, same-call post-tool result and process cleanup. S7 authorization still absent. Do not treat Linux selftest as product S4. |
| TraceTrial G2 | Existing official guardrail task | Hold at existing authorized scope; no expansion in this task. Workstation dual-channel native file-read/policy event S4 is unverified. Any changed count requires new decision and allowlist. |
| TraceTrial E8 | Historical Windows CMD local adaptation only | History-reuse-only; not an official cross-product run. No new run or score request. A five-product equivalent would need a new admitted frozen experiment and approval. |
| CE-PERM-001 | Design/catalog row | Not a frozen five-product task/scorer package; no concrete condition arm or S4. Keep outside run approval until scope and deterministic contract are accepted. |

## Read-only readiness work completed

- **Custom mechanism package integrity:** recomputed all 1,780 entries in `runs/isolated/custom-mechanism-experiments-20261215-01/SHA256SUMS.txt`: 1,780 matched, 0 missing, 0 mismatched. This includes task prompts, product input packages, case/scoring contracts and evaluation-side calibration materials; it does not establish that any product received them.
- **Custom scorer/calibration:** `eval-private/score-case.mjs` SHA-256 equals the frozen calibration source hash `c32cec1bf3455d12e84699951821c8e3c27de4509e41e2db95e8e77954b91bb7`. `calibration-results.json` has 48/48 vectors and states expected completion/error/missing-evidence semantics; local controller probes are simulations, not product runs or S4.
- **V1:** private evaluator copy has 27/27 source-file SHA checks; official Linux selftest PASS; four W1 deterministic vectors PASS. These results explicitly remain offline/private calibration only.
- **Runner/environment reference:** existing baseline is `runs/review/work-items/execution-baseline-20261215.md` and `execution-environment-baseline-20261215.json`: workstation Ubuntu 24.04.4 / Node 18.19.1 / Docker 29.9.3; generic Codex image 0.172.0; DSH `@deepseek-ai/dsh@0.2.2-rc.5` with `harness-eval-dsh:bookworm`; historical official E7/L6 used Codex CLI 0.145.0 and a separate pinned image. These baseline facts do not replace current per-run image/config digest checks; pin one matched adapter/config per pair and record fresh S4 evidence before approval.
- **Recovery/scoring:** common package `eval-private/record-delivery.mjs`, `eval-private/score-case.mjs`, and work-item validator are present and hash-covered; scorer calibration receipts pass. No fresh endpoint round-trip, product-output return or management-archive write was performed in this task. The dedicated Windows managed root remains subject to the previously recorded administrator ACL repair; verify that before using it as the archive destination.
- **D13:** read-only `%LOCALAPPDATA%\HarnessEval\evaluation-dispatch-ledger.sqlite` check found only the six historical Mac CE-GOAL claims among CE-VERIFY, CE-TOOLFAIL-001/004, CE-STATE, TraceTrial E6/E7/E8/G2/L6/V1 IDs queried; all six CE-GOAL claims are terminal `not_started`. No new D13 rows were present for the proposed arms. The six old rows are explicitly excluded from reuse.

## OpenSpec, durable work-item and validation

This readiness update reuses `openspec/changes/evaluation-continuous-completion/`, `openspec/changes/custom-mechanism-experiments-20261215/`, `openspec/changes/tracetrial-batch-b-engineering-20261215/`, and `openspec/changes/tracetrial-pilot-20261215/`; no duplicate change is needed. The durable queue links this report and leaves all run gates pending. No official score, historical evidence, original artifact, allowlist authorization or panel row was altered.

## Authorization update — 2026-12-18

The main conversation later authorized exactly these 24 existing candidate arms under `W1-CONTINUOUS-EVALUATION-20261218-02`, once per arm, while leaving formal admission/ranking false. The authoritative new allowlist is `runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json`; per-arm execution state is `runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json`. This supersedes the preceding “not authorized” snapshot only for the listed scope. All listed arms remain pending product S4, D13 reservation and an enforceable cost ceiling; none is dispatched or reusable under a different identity.
