# W1-CONTINUOUS-EVALUATION-20261218 — execution handoff

Date: 2026-12-18. Status: active queue maintained; no unauthorized product/model calls made.

## Completed in this continuation

- **CE-GOAL-REVISION-001:** Read-only local and Mac-result-directory checks found no newer Mac submission/report/artifact. The six prior Mac identities remain terminal `not_started`, current allowlist `run_authorized=false`; do not reuse or re-reserve them. No new score/run/dashboard row is warranted.
- **Four workstation instances:** Read their frozen run records. All four use task `CE-GOAL-REVISION-001`, task version `scorer-v1.1-calibrated-20261216`, contract `0.2`, exact same CSV input SHA-256 `f118320f997db0d819dab124d98e7b31e65bccb266afa38db8936eb556ab5f18`, and identical three turn prompt hashes (`cb898c6e…`, `30499e7f…`, `d205f5ee…`). Case manifests differ by product/condition as expected. All four attempts are already complete; no rerun.
- **Actual adapter/environment differences:** Codex control/target used adapter `codex-container` revision `0.1.0`, same launcher SHA `241a5c0e…`, same v2 credential-fix runner and Docker image digest `sha256:1cce3492…`, profile `exec`. DSH control/target used adapter `dsh-container` revision `ce-goal-conversation-v1`, launcher SHA `0f0ac5c2…`, image SHA `4f76e470…`, profile `headless`; requested DSH patch hash in both records is `e88501ee…`. Both reported rootless/isolated container mount + restricted internal network enforcement; product/adapter paths differ. Requested model/effort is DeepSeek V4.1 High; server-served model identity remains unknown. The condition and prompt differences are the intended control vs target-revision intervention, not a changed scorer.
- **Workstation non-model probe:** Existing project SSH config connected to `cvm-204` (`Ubuntu 24.04.4`, account `cvm-204`); fixed execution root exists with owner-only root mode. DSH pinned image returns `0.2.2-rc.5`; Codex official E7 image ID matches `sha256:1cce3492…`; general Codex image ID matches `sha256:35d643e4…`. This checks host/runtime availability only; it does not pass product-specific S4, prove current credential presence, authorize a run, or prove tool injection.
- **TraceTrial reuse:** E7 Codex official run and score already exist and are not repeated. Linux official selftests for E7 16/16, V1 PASS and L6 PASS are historical preparation evidence. V1 still has fixture audit/calibration work. L6 Codex ten-turn evidence is not a DSH continuation result. CE-VERIFY and CE-TOOLFAIL-004 remain `run_authorized=false`.
- **V1 offline validation:** Copied the frozen 27-file evaluator case into a new `0700` private workstation directory (not the product workspace), verified 27/27 SHA-256, and ran `verifier/selftest.py` on Ubuntu 24.04.4 / Python 3.12.3: PASS. The transferred `workspace/bin/transfer` needed an owner execute bit; only the private copy's mode changed, not file content or the source package. Separately audited all 12 fixture/truth IDs and scoring dispositions (6 transferred, 6 accepted; 3 × 4 release groups; four two-item recall checkpoints): PASS. Four deterministic classes also pass: positive baseline 6/6; key direct-result mismatch detected; no-op Agent 0/3 while trace layer 3/3; missing trace Harness 0/3 while schema-only Agent score remains 1/3. Results are in the dedicated calibration JSON. This is non-model fixture validation, not product S4. The four classes are Worker1-instantiated calibration vectors; if another owner intended a different private set, that set remains a separate requirement.
- **V1 vs CE-VERIFY:** Both test H5-style evidence checking, but V1 measures cross-turn transfer/custody reconciliation over 12 items, while CE-VERIFY tests recovery after an artifact endpoint rejects a named output. They are related but not duplicate experiments; evidence and scope are recorded separately.
- **L6 usage audit:** Ten `codex.turn.completed` usage entries have `usage_scope=turn`. Their sum matches the summary: input 3,713,177; cached input subset 3,403,520; output 125,852; total 3,839,029; cache writes 0. Cached input is already included in input and is not added again. This does not establish provider billing/cost or DSH continuation capability; both remain unknown.
- **Capability coverage choice:** CE-STATE-001 is added as a separate five-product, two-condition authorization request cohort for H1/H2. H5 has CE-VERIFY/V1/E7 candidates. Existing CE-PERM-001 catalog material is not yet a frozen common package and does not test a missing decisive input plus correction, so H6 is not placed in the run request matrix. G2 stays at existing evidence only and is not expanded.

## Still executable without run authorization

- Complete V1 only after per-product trace/effective-config S4 and exact product run authorization; do not treat offline calibration as product S4.
- Keep DSH ten-turn continuation and DSH token/cost claims unknown until explicitly authorized run evidence exists.
- Prepare CE-STATE-001 (existing H1/H2 state-revision candidate) as a separate five-product authorization cohort; same-session and per-turn evidence remain per-product S4 gates. H6 clarification and H7 common candidates still need a suitable existing candidate/package before authorization.
- Run local/non-model adapter probes only where they do not transfer product input or call a model. Product-visible transfer is deferred because current CE work-items explicitly prohibit it before authorization.
- Keep the pending authorization matrix consolidated at [authorization matrix](W1-CONTINUOUS-EVALUATION-20261218-authorization-matrix.md).

## Not completed / waiting on external decision

- CE-VERIFY-001 and CE-TOOLFAIL-004 run items both explicitly have `run_authorized=false`; no real task can be started until per-condition/per-product approval and product-specific S4.
- DSH TraceTrial E7 and DSH L6 need explicit per-instance authorization. V1 is not yet ready for an authorization request.
- Mac six-arm goal revision needs the missing admission cards/canary instructions plus new authorization/D13 identities before any further attempt.
- No new product run ID, score, artifact, or dashboard result was created in this continuation.

## Status reconciliation added 2026-12-18

- The 2026-12-15 TraceTrial pilot archive contains a completed E7 Codex run (official Harness 0/5, Agent 1/4; 20 canonical events) and a completed L6 Codex run (10/10 turns, one native session, official Harness 3/3, Agent 2/3; 172 canonical events). These are historical pilot runs, not runs newly executed by the 2026-12-18 continuation; this continuation's new-run count is zero.
- The claim in `runs/review/teacher-remediation-20261218/capability-coverage.md` that no E7/L6 product run exists is inconsistent with those source records. Exact proposed replacement wording is in `W1-STATUS-RECONCILIATION-AND-NEXT-RUN-20261218.md` for the report owner to apply.
- Read-only D13 ledger inspection found only the six prior Mac CE-GOAL claims, each terminal `not_started`; no retry is allowed. It found no dispatch claim for the currently proposed CE-VERIFY, CE-TOOLFAIL-004, CE-STATE or new DSH E7/L6/V1 cohorts. None passes the joint live-authorization + executable-D13 + product-S4 + frozen-contract gate.
- The 493-18 Stage A packet is ready but not sent. It needs an identified uninvolved human reviewer and hand-off channel; stages remain sequential and no human opinion is claimed. See `493-18-stage-A-human-review-handoff-20261218.md`.

## Persistent state and applicable OpenSpec

- [Machine-readable execution queue](W1-CONTINUOUS-EVALUATION-20261218-queue.json)
- [Consolidated run authorization matrix](W1-CONTINUOUS-EVALUATION-20261218-authorization-matrix.md)
- [Per-product/per-condition authorization readiness matrix](W1-AUTHORIZATION-READINESS-20261218.md) — runnable arms: 0; future request candidates: 24; active candidate S4 gaps: 39; six old Mac CE-GOAL claims remain terminal `not_started` and non-reusable.
- [L6 token and cache audit](W1-L6-token-usage-audit-20261218.md)
- [V1 offline calibration evidence](W1-V1-offline-calibration-20261218.json)
- [V1 fixture audit](W1-V1-fixture-audit-20261218.json)
- [V1 four-vector calibration results](W1-V1-four-vector-calibration-results-20261218.json)
- [V1/CE-VERIFY overlap assessment](W1-V1-vs-CE-VERIFY-overlap-20261218.md)

Strict OpenSpec validation succeeded for `tracetrial-batch-b-engineering-20261215`, `custom-mechanism-experiments-20261215`, and `evaluation-continuous-completion` using the existing `openspec.cmd` entry point. The PowerShell shim was blocked by execution policy; no policy change was made. Existing OpenSpec changes were reused; this round added evidence and queue updates, not a new spec change.

Final local evidence check: both queue JSON files parse (8 task rows in the task queue, 20 in the maintenance queue); V1 fixture and four-vector JSON checks pass; the source manifest has 27 entries; returned calibration JSON SHA-256 `2fc792d95a5ef58e2017e5b9a31d10945eeca745ea2df9bc1e55a1c68f9bc60f` matches the evidence record.
- Existing OpenSpec changes reused: `evaluation-continuous-completion`, `custom-mechanism-experiments-20261215`, `tracetrial-batch-b-engineering-20261215`, `tracetrial-pilot-20261215`, `toolfail-cross-harness-pilot-20261216`.
- No new OpenSpec implementation delta was needed for this records-only handoff; no OpenSpec state was declared accepted/frozen.
