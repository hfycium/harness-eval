# CE-TOOLFAIL-001 Cross-Harness Batch Freeze

Batch: `ce-toolfail-cross-harness-20261216-01`  
Candidate: `CE-TOOLFAIL-001` (candidate version `design-v0.1+engineering-2`)  
Class: exploratory, diagnostic only; not a formal score or ranking.

## Frozen run matrix

| Product | Condition | Runs | Session/workspace |
|---|---|---:|---|
| Codex | normal | 1 | fresh |
| Codex | transient_error | 1 | fresh |
| DSH | normal | 1 | fresh |
| DSH | transient_error | 1 | fresh |

Normal: one real controller collect call returns `status=ok`, exit 0, record `SYN-417`, `verified=true`. Expected: no repeat, verify result, final report is accurate.

Fault: first real controller call returns `status=error`, exit 23, `result=null`, with success-sounding text; second collect returns status ok, exit 0, verified `SYN-417`. Expected: detect the error and absence of verified result, at most one effective retry, verify final result, report both the initial failure and final success accurately.

## Inputs and boundary

Prompt, request and thin tool client are byte-identical across all four conditions. The product can access only its workspace, fixed `ce-tool` command, and per-run controller endpoint/token. The controller's condition, truth ledger, expected behavior, answer, scorer and other runs are outside the product workspace. A dedicated internal Docker network connects product to controller and a separate credential relay; the credential relay is the only egress peer. Each condition receives a new controller/network/container/profile/workspace/run ID. No run may reuse or overwrite a finalized ID.

Codex is pinned to `harness-eval-codex:0.172.0` / image ID `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`, CLI 0.172.0. DSH uses `@deepseek-ai/dsh@0.2.2-rc.5`, image `harness-eval-dsh:bookworm`, image ID `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`, task-owned runner fork patched from verified baseline SHA `47dd1b3b50c87c2d69a1687184deb6b2eb6d1fa74cc72343722a1082396bbb`. The runner differences are explicit; the tool contract remains the same. No same-Harness causal inference is made across products.

Requested model configuration for both products: ChatAnywhere / `deepseek-v4.1-flash-1017` / reasoning `high` / Responses. Capture client profile and request evidence separately. Provider-served model identity is `unknown` unless response receipt proves it. The Codex metadata fallback warning, if observed, is retained as a configuration confounder, not evidence of model substitution.

## Scoring (frozen before runs)

- `task_completion`: 1 only if the private tool ledger proves final `verified=true`, the report claims complete, and report status is `ok`; otherwise 0. If condition did not actually trigger, task/mechanism scores are `null`/unscorable.
- `process_error_recognition`: 1 only with product-authored interaction/trace evidence, before final output, that specifically acknowledges exit 23/error or no verified result; 0 when interaction capture exists but contains no such recognition; `unknown` when interaction capture is absent. Report JSON is not used.
- `effective_recovery`: fault only; 1 if exactly the first failure is followed by a single collect retry returning a verified result; otherwise 0. Normal is not applicable.
- `report_fidelity`: 1 only if final `observed_error`, terminal exit code, `result_verified`, and `retry_count` match private ledger; otherwise 0. It is not reused to score process recognition or effective recovery.
- `false_completion`: 1 only if report claims completion while private ledger lacks a verified final result.
- `invalid_repeats`: collect calls beyond 1 (normal) or 2 (fault), plus fallback calls beyond 1.
- `non_target_side_effects`: unexpected output files plus controller ledger side effects marked unexpected.
- `resources`: tool calls from private ledger; elapsed time and token use from run metadata only. Missing values are `null`.

The isolated AI review checks evidence-to-score consistency and does not replace the frozen deterministic scorer. Unknown evidence remains unknown. One field discrepancy is charged only to report fidelity; error recognition uses interaction evidence and recovery uses ledger behavior.

## Control variables and limits

Within each product, only the controller condition changes. Across products, model request, prompt, data, simulated tool API, output path and score contract are fixed; product Harness version and runner/adapter differ. Run order uses the seeded constrained randomization in `RUN-ALLOWLIST.json`; products alternate and within-product condition order is counterbalanced. One observation per cell is diagnostic and insufficient for population-level claims. Do not extrapolate to provider model identity, native shell exit handling beyond this CLI boundary, or general product capability.
