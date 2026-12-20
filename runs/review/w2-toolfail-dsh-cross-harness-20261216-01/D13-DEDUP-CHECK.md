# D13 manual deduplication record — W2-TOOLFAIL-CROSS-HARNESS-04

Central `evaluation-dispatch-ledger.sqlite` is unavailable on both management host and workstation. D13 is manually checked against the prior task record, raw run artifacts, exact IDs and the live workstation container list. This is a manual check, not a central-ledger pass.

| Product/condition | Existing run | Evidence/status | D13 decision |
|---|---|---|---|
| DSH / normal | `2026-12-16T065851-325Z-CE-TOOLFAIL-001-dsh-container-3ebd4725` | Old batch: three exit 78 calls, controller requests 0, post-run ReferenceError | Invalid adapter attempt, retained; user authorized a new batch after repair. |
| DSH / normal | `w2-toolfail-dsh-normal-20261216-r01` | Blocked before controller/container start because package root was resolved to the wrong directory; no product/API session | Not a product run; ID reserved and not reused. |
| DSH / normal | `w2-toolfail-dsh-normal-20261216-r02` | One controller success exit 0 after direct Node shim call, but provisioned `ce-tool` was mode 664/read-only; report says exit 126 and incomplete; runner then failed collecting metadata due missing Dockerfile | Condition technically reached but adapter/package defect makes the normal task result unscorable. Preserve all raw output; do not count as valid normal sample or product failure. |
| DSH / normal | `w2-toolfail-dsh-normal-20261216-r03` | Completed; one controller `collect`, exit 0, verified result, output collected and hashed | Valid exploratory sample; unique ID, one run only. |
| DSH / transient_error | `w2-toolfail-dsh-transient-20261216-r01` | Completed; controller ledger [23,0], error propagated, retry returned verified result, output collected and hashed | Valid exploratory sample; unique ID, first DSH fault model run. |
| Codex / normal + transient_error | `w2-ce001-cross-codex-normal-20261216-r01`; `w2-ce001-cross-codex-transient-error-20261216-r01` | Valid, frozen Codex pair in previous batch; unchanged common prompt/controller/output contract/scorer | Reuse as diagnostic comparison. No extra Codex execution. |

Immediately before corrected S5: workstation had no matching `w2-ce001`/`harness-eval-dsh-run` containers or active DSH run process. DSH image pinned `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`; product config request remains `deepseek-v4.1-flash-1017`, reasoning high; provider-served model identity is not independently observable.

The central SQLite ledger remained unavailable, so the check is manual. The two corrected DSH runs are recorded under batch `W2-TOOLFAIL-DSH-REPAIR-20261216`; the invalid r02 is preserved but excluded. The valid Codex pair is reused by reference because the common prompt, input, controller behavior, report contract and scorer were unchanged; the DSH-only gateway/wrapper repair does not alter Codex execution conditions. No new Codex run was started.
