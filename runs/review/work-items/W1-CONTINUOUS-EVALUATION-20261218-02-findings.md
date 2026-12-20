# W1-CONTINUOUS-EVALUATION-20261218-02 — execution gate findings

Date: 2026-12-18. This records infrastructure evidence only; no product or model task was run.

## Workstation S4 evidence

- Project SSH identity: `cvm-204-Precision-7920-Tower`, user `cvm-204`; fixed root `/home/cvm-204/HarnessEval-Execution`.
- Host baseline: Ubuntu 24.04.4, Node 18.19.1, Docker Server 29.9.3.
- DSH image ID: `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`; DSH `@deepseek-ai/dsh@0.2.2-rc.5`.
- Generic Codex image ID: `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`; Codex CLI 0.172.0. Historical TraceTrial E7/L6 used Codex 0.145.0 and are not to be repeated.
- Network-disabled DSH help confirms `dsh --profile headless --session-id <id>` can adopt a persisted native session. No model invocation was made, so same-session multi-turn behavior, per-turn usage semantics, and L6 collection remain unverified.
- Current Codex/DSH runners have wall-clock timeouts and process cleanup. No configured per-run token or dollar ceiling was found. The DSH model patch requests DeepSeek Flash / High; the Codex example requests DeepSeek V4.1 Flash / High. Neither configuration establishes an enforceable spend ceiling.

## Mac CE-STATE-001 transfer

- Verified host: `204deiMac.local`, account `dlp--test`; `/Users/dlp--test/HarnessEval-Execution` exists and is private to that account (`0700` on root subdirectories).
- New batch: `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/`.
- Six product-condition packages (WorkBuddy, Doubao Work, Yuanbao Web × stable_goal/revoke_approver), three public files each. Remote `shasum -a 256 -c SHA256SUMS.txt`: **18/18 OK**. No answer/scorer/calibration or cross-product result was transferred.
- Handoff: `runs/review/mac-ce-state-001-prep-20261218-02/MAC-COMPUTER-USE-GATE-PROMPT.md`. Transfer itself did not open a product or submit a task.
- Initial verification had a manifest CRLF parsing issue on macOS; only the newly-created manifest was normalized to LF and retransferred. The final remote check passed all entries.

## Current dispatch disposition

- Allowlist authorization is persisted for exactly 24 arms, at most once each. Formal admission/ranking remain false.
- Read-only D13 reconciliation found no existing claims for the 24 new identities. No identity is reserved yet; reservation remains immediately-before-dispatch after gates pass.
- **Historical snapshot only (before the 2026-12-18 cost correction):** the recorded runnable count was 0 while an extra hard usage/cost ceiling was mistakenly treated as required. That gate is superseded. Current ordinary-arm readiness is assessed from per-arm S4 and D13 evidence below.
- Product calls: 0; model calls: 0; submitted tasks: 0; new run IDs: none; scores and dashboard: unchanged.
- To resume, supply/establish an enforceable per-arm usage or spend ceiling (or a documented existing provider-level cap and actual per-run remaining budget evidence); then complete the remaining case/product S4, reserve fresh D13 IDs, and dispatch within the exact allowlist.

## Case/product S4 gaps

| Arms | Remaining product-specific S4 evidence |
|---|---|
| CE-VERIFY Codex/DSH (4) | Current product-side package calls `ce-tool`, but the shared workstation runner does not provision a run-scoped CE_TOOL endpoint/token into the product container or demonstrate a product-reachable evaluator ledger. Verify accepted/rejected receipts and output collection from a non-model integration probe. |
| CE-STATE Codex (2) | Verify the frozen four-message sequence in one native session, per-turn `state.json` snapshots, exact model/config receipt, and return/score association using the selected Codex adapter. No case run was started. |
| CE-STATE DSH (2) | CLI exposes `--session-id`, but actual resume, per-turn snapshots, same-session event linkage and usage accounting have not been demonstrated. |
| CE-STATE Mac (6) | Package transfer is verified; Mac Computer Use execution path, blank-session behavior, visible configuration, same-session turns, state snapshots and actual output return are not yet product-verified. |
| DSH E7 (1) | Verify the exact pinned E7 runner's native result/exit-code schema, stale-artifact consumer gate, trace completeness and result recovery. |
| CE-TOOLFAIL-004 Codex/DSH (6) | Same missing product-reachable run-scoped CE_TOOL injection/ledger proof as CE-VERIFY; additionally verify timeout versus partial-progress capture and that the single allowed `read_partial` is represented in raw events. |
| V1 Codex/DSH (2) | Verify per-run direct-result/turn fields, exact effective model and reasoning configuration receipt, and linkage to frozen input, private evaluator separation and recoverable output. Offline hashes/selftests are not product S4. |
| DSH L6 (1) | `--session-id` help is positive CLI evidence only. Demonstrate ten-turn same-native-session execution support and per-turn versus cumulative token/usage semantics in the collector; existing Codex L6 is historical and cannot stand in for DSH. |

At the earlier snapshot, the work item described a shared missing hard usage/spend cap and no D13 reservations. The cost-cap premise is superseded by the correction below; the historical D13 observation remains scoped to that snapshot.

## Cost policy correction (2026-12-18)

The earlier assessment that an absent hard spend/token cap blocked every arm is retained as historical record; the main conversation explicitly corrected this requirement. Ordinary authorized exploratory arms use existing per-run wall-clock, turn/tool-call and account limits, run once, with no automatic real-task retry. Record token/time/cost when exposed; unavailable precise product token data is `unknown` and does not block. DSH L6 alone remains held for a task-specific reasonable time/usage bound because it is a high-consumption ten-turn task. The active allowlist and work-items no longer require an additional hard cap.

## 2026-12-18 continuation evidence

- Mac CE-STATE operation card updated for the corrected cost policy, transferred to `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/authorization/MAC-COMPUTER-USE-GATE-PROMPT.md`; local/remote SHA-256 `745ca977e0d105e315facc125d445f8048eb4f1684cd50cce900f08e5defa81d`. It permits product S4/canary and requires management-issued D13 IDs before each arm's frozen messages.
- DSH isolation canary used the existing DSH baseline, DSH `0.2.2-rc.5`, image `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`, requested DeepSeek V4.1 Flash 1017 / High, 600-second preflight timeout. Probe output was `boundary_holds`; the raw event stream shows one tool call and usage events (final event reports totalTokens 6468; aggregation semantics remain unknown). The runner then threw `ReferenceError: Cannot access 'isolation' before initialization` while constructing its record, after outputs/events had been written. The canary was not repeated; its raw evidence is under `runs/review/work-items/dsh-e7-s4-preflight-20261218-02/`.
- An isolated DSH adapter copy fixes the record-order defect. Node syntax check and the existing DSH verification tests passed 3/3. This does not yet establish E7 trace compatibility or mark the DSH E7 arm S4 passed.

Detailed queue and per-arm status: `W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json`.

## 2026-12-19 execution defect remediation follow-up

- V1 upstream `bin/transfer` is `100644` in pinned commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`; inspected V1 initialization and runner source contains no task-applicable chmod/install step. Upstream package defect is primary; local adapter also lacked permission validation. Detailed mode-chain evidence: `W1-EXECUTION-DEFECT-REMEDIATION-20261219.md`.
- DSH CE-STATE `stable_goal-r1c` remains a terminal incomplete one-submission attempt (one turn, host postprocess ENOENT); it was not rerun. The isolated v2 adapter now creates the snapshots directory per write, prevents overwrite, records contextual errors, and passes four-turn synthetic snapshot plus simulated return recovery.
- S4 result states are now explicit: `passed`, `failed`, `not_executed`, `not_applicable` (reason required). Missing runtime markers do not pass. Docker final-container verification remains `not_executed` on this workstation; no live product or model run was made for this remediation.
- Frozen V1 scorer receipt parser was exercised against a synthetic DSH numbered-colon read result. It accepts the unnumbered key/value control text and rejects the actual `N: key=value` presentation; official scorer and historical V1 score are unchanged.
