# W1-EXECUTION-INFRASTRUCTURE-02 — implementation and S4 evidence

Date: 2026-12-15. No product task or model request was started. The workstation evidence below is a read-only host check plus version-only container probes. Synthetic transfer tests are documented separately in W1-01.

## 1. Fixed work roots and Windows ACL blocker

| Device | Absolute root | Observed state |
|---|---|---|
| Windows management/evaluation | `F:\大学\大三上\Harness评测-交付\runs\harness-eval-managed` | Owner `LAPTOP-KDRQRMGD\CodexSandboxOffline`; inheritance enabled; parent-inherited broad `Authenticated Users:(M)` and several unresolved SIDs. |
| Workstation | `/home/cvm-204/HarnessEval-Execution` | `cvm-204:cvm-204`, mode `0700`; `inbox`, `batches`, `workspaces`, `results`, `archive`, `quarantine` are each `0700`. |
| Mac | `/Users/dlp--test/HarnessEval-Execution` | Prior synthetic validation observed `dlp--test:staff`, mode `0700` for root and six children; no Mac mutation this turn. |

Windows DACL was inspected at the root and top-level child folders. A least-privilege recursive `icacls /inheritance:r /grant:r ... /T /C` retry was denied on the root and six top-level directories; it processed some synthetic batch/result subdirectories but failed on 15 files/children. `takeown` and direct grant attempts had also failed earlier. Consequently, local archive integrity and writeability cannot currently be certified: do not use this root for answer/scorer material until the admin repair below and a full hash check pass. Remote synthetic endpoint copies were not modified. This process lacks the required ownership/WRITE_DAC privileges; no further repeat attempt is warranted.

Run the following in an elevated PowerShell by a Windows administrator, scoped only to this dedicated root. `takeown` is needed because current token cannot change owner/DACL; then the ACL is protected from broad parent inheritance and grants only the dedicated owner/group, SYSTEM, and Administrators.

```powershell
$root = 'F:\大学\大三上\Harness评测-交付\runs\harness-eval-managed'
takeown /F $root /A /R /D Y
icacls $root /inheritance:r /grant:r 'LAPTOP-KDRQRMGD\CodexSandboxOffline:(OI)(CI)(F)' 'LAPTOP-KDRQRMGD\CodexSandboxUsers:(OI)(CI)(M)' 'NT AUTHORITY\SYSTEM:(OI)(CI)(F)' 'BUILTIN\Administrators:(OI)(CI)(F)' /T /C
icacls $root /setowner 'LAPTOP-KDRQRMGD\CodexSandboxOffline' /T /C
icacls $root /T /C
```

Afterward, verify every descendant has the intended ACL, verify the six folders and complete the inbox read/write sentinel check as the management identity. Compare all existing synthetic `TRANSFER-MANIFEST.json` hashes at both batch and result/archive paths; quarantine any mismatch without replacing it. Do not treat the current partial ACL output as a successful repair.

## 2. R7 and dual-layer result contract

Adopted Worker5's `worker5-r7-v1.0`: 25 mandatory checks plus 3 recommendations now have stable IDs, gates, criteria, per-class scope (pilot/exploratory/formal/diagnostic), explicit conditional triggers and not-applicable rationale. The lifecycle checker blocks a gate when an applicable mandatory item is not passed; recommendations do not block. Pilot inapplicability is explicit, and exploratory conditional checks become required only when the stated trigger applies. Formal records receive all applicable requirements. The template is a starting state; evidence/approval is still per work item and no requirement is marked passed just by instantiation.

Result records now keep four independent sections: `official_score`, `mechanism_score`, `efficiency_stability`, and `anomaly_attribution`. Metrics are nullable; each section stores status, evidence paths and unknowns. This creates no aggregate or ranking and does not convert missing behavior/telemetry to zero. Schema: `docs/schemas/evaluation-work-item.schema.json`; templates: `docs/templates/evaluation-experiment-lifecycle.template.json`, `docs/templates/admission-checklist-r7.policy.json`, `docs/templates/evaluation-results-v1.template.json`; implementation: `automation开发/workflow/admission-checklist.mjs` and `advance-work-items.mjs`.

## 3. Workstation S4 environment observation

Pinned project SSH config `runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config`, alias `harness-eval-cvm204`, connected successfully. `hostname` returned `cvm-204-Precision-7920-Tower`; account `cvm-204` (uid/gid 1000); `/home/cvm-204/HarnessEval-Execution` and all six children are mode `0700`. Host Node is `v18.19.1`; Docker server is `29.9.3`. Existing images and no-network version-only probes:

| Product binary | Image | Image SHA-256 ID | Version probe |
|---|---|---|---|
| Codex CLI | `harness-eval-codex:0.172.0` | `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580` | `codex-cli 0.172.0` |
| DSH | `harness-eval-dsh:bookworm` | `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540` | `0.2.2-rc.5` |

The host has no `codex` command in PATH; Codex exists and reports its version inside the pinned container. DSH CLI is version-checkable inside its image. A read-only search found the existing checkout `/home/cvm-204/spreadsheetbench-eval` with `run-codex-container.mjs`, but no `run-dsh-container.mjs`; the corrected DSH runner therefore is **not deployed** to that workstation checkout. Do not call the host ready for a DSH product run until the approved code/package is installed and hashed there. Version and permission probes are not proof of product/session isolation or model identity.

Codex/DSH requested configuration is user-confirmed as DeepSeek V4.1 High. This is L1/user confirmation, not per-run client-effective L2, request payload L3, or service-side L4 proof. Preserve L2/L3 as pending and L4 as unknown absent a legitimate provider receipt.

## 4. DSH historical anomaly correction

Historical DSH formal records in the cross-harness reconciliation showed `model_request_success=false` and credential booleans false because the formal path did not load a task-scoped `probe-result.json`; the probe existed only for isolation preflight. These historical values/files remain untouched. New code in `automation开发/isolation/dsh-verification.mjs` scopes probe evidence to preflight; for formal tasks without a provider response receipt, task API and task credential absence remain null/unknown and observed DSH CLI activity is separate. `build-run-evidence-record.mjs` now copies the verification object into newly derived records. Reproducible tests cover positive preflight, task-run probe exclusion and missing event activity, plus derived-record verification preservation.

## 5. Worker2/Worker3 handoff contract

- Endpoint roots, role separation, folder contract, IDs, manifest semantics and SSH aliases: `automation开发/docs/执行端工作空间与传输合同.md`.
- Make each new `batch-id`, `transfer-id`, `instance-id`, and `run-id` unique; do not reuse finalized directories. `transfer-id`/`run-id` allow `[A-Za-z0-9._-]`. Freeze the exact payload before creating `TRANSFER-MANIFEST.json`; paths are root-relative POSIX, with byte size and SHA-256. Keep Chinese names, spaces, CRLF and empty files byte-exact. Answers, scorer, truth and blind keys never enter endpoint package.
- Windows-side commands: `node automation开发/workflow/workspace-manifest.mjs manifest <package-dir> --batch-id <batch-id> --transfer-id <transfer-id> --direction local-to-endpoint`, then `node automation开发/workflow/workspace-manifest.mjs verify <package-dir>`. Upload only to a unique `.partial` path through the pinned config, verify remotely, then move to `batches/<batch-id>/`; return under `results/<batch>/<product>/<instance>/<run>/` with a new endpoint-to-local manifest; local reverify before archive. Existing scripts: `automation开发/workflow/workspace-roundtrip-probe.mjs` (synthetic validation only), `automation开发/workflow/workspace-manifest.mjs`, and `automation开发/workflow/endpoint-manifest-helper.py`.
- Existing runner invocations in the evaluation checkout (not executed in this task): `node automation开发/isolation/run-codex-container.mjs --case <frozen-case.json> --timeout <seconds>`; `node automation开发/isolation/run-dsh-container.mjs --case <frozen-case.json> --timeout <seconds> --model-patch automation开发/configs/dsh.chatanywhere-high.patch.yml`. Use only the separately authorized case/allowlist and one fresh directory per run. S4 does not authorize E7, CE-TOOLFAIL-001, or any other product task.
- Runner-owned fields: frozen input/prompt hashes, run/session IDs, timestamps, outer timeout/exit/error, artifacts and hashes, workspace snapshot, tool/environment and collector versions, and operator actions. Harness-owned fields: effective profile, actual request/model, internal prompt/context, tools/arguments/results, retries/state, and token usage. Field-by-field five-product matrix and capture gaps: `runs/review/work-items/W1-EXECUTION-INFRASTRUCTURE-01-data-capture-matrix.md`. Codex/DSH tools/events and final responses are indexable only when source logs exist; raw bodies are not duplicated. Mac GUI tool/API internals, server identity and hidden retries remain unavailable/unknown under the current collector.
- DSH's formal task-level API/provider receipt is not currently emitted by its runner. Record this unknown rather than treating the preflight probe as proof. Collect raw event references, retries/errors, outputs and hashes; do not aggregate per-step usage without established semantics.

S4 evidence for Worker2/Worker3: this report §3 and its host/version/image/mode values, the existing W1-01 synthetic transfer report, and the data-capture matrix. These prove host readiness/version probes and the transport/parser fixtures only; they do not claim product isolation, live capture, model call or successful case run.

## 6. Validation and remaining gates

- `node --test automation开发/isolation/dsh-verification.test.mjs automation开发/workflow/admission-checklist.test.mjs automation开发/workflow/advance-work-items.test.mjs automation开发/runner/build-run-evidence-record.test.mjs`: 21/21 passed after updating formal test fixture to include R7 evidence.
- JSON parse: work-item schema and three lifecycle/checklist/result templates passed.
- `openspec.cmd validate evaluation-continuous-completion --strict`: valid.
- `openspec.cmd validate normalize-harness-evidence --strict`: valid after adding DSH verification delta.
- Expanded regression suite including the transfer-manifest tests: 23/23 passed.
- No product, model, E7, CE-TOOLFAIL-001, Mac UI or Connector run was performed. No Git commit/push; no historical score/run/artifact changed.

External gates: Windows administrator must recover/check ACL and existing hashes; DSH runner must be deployed to the workstation via the approved package flow and hashed before W2/W3 use that DSH path; per-run L2/L3 model configuration evidence remains to be collected by the assigned workers. S4 permission/version probes alone do not satisfy those gates.
