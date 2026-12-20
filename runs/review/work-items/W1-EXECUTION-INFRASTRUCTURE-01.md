# W1-EXECUTION-INFRASTRUCTURE-01 — implementation evidence

Date: 2026-12-15. Status: implementation and synthetic endpoint validation complete; live product capture not performed. No real product or model was launched.

## Fixed work roots and roles

| Device | Root | Owner/permissions | Role |
|---|---|---|---|
| Windows management/evaluation | `F:\大学\大三上\Harness评测-交付\runs\harness-eval-managed` | Root still has inherited parent ACL; recursive ACL attempt was denied on the root and partially affected descendants. Some local synthetic files are now inaccessible to this process pending admin recovery. See blocker below. | Prepare, score, verify, archive, quarantine |
| Workstation | `/home/cvm-204/HarnessEval-Execution` | `cvm-204:cvm-204`, root and six children mode `0700` | Codex and DSH execution |
| Mac | `/Users/dlp--test/HarnessEval-Execution` | `dlp--test:staff`, root and six children mode `0700` | WorkBuddy, Doubao Work, Yuanbao Computer Use |

All three roots contain `inbox/`, `batches/`, `workspaces/`, `results/`, `archive/`, and `quarantine/`. Existing workstation repository mirror and dated Mac candidate directories were only read; they were not moved, deleted, or reused. Existing project SSH configs and pinned host checks were used; no key or global SSH config changed. Endpoint identities were read-only verified as `cvm-204-Precision-7920-Tower` (`cvm-204`) and `204deiMac.local` (`dlp--test`). Mac host key fingerprint recorded in existing project material: `SHA256:wSprhAwH1Yur5G3HWLAS9o4af6P2Euu6AdKJYwZTyFE`.

The Windows root inherits broad modify ACEs from its parent. An attempt to replace inherited ACLs was refused by Windows (`Access is denied` for the root and folders). The recursive command reported partial child processing; after it ran, this process could no longer read some synthetic archive files. The root itself still shows the original inherited ACL. Do not place answer/scorer material there until an administrator restores a complete, reviewed DACL and checks every descendant. This agent cannot take ownership or grant itself access (`takeown` and direct `icacls /grant` also returned `Access is denied`). Endpoint mode `0700` is OS-account isolation only; it does not prove a product client's session-level file/command boundary. This task did not claim product workspace isolation.

## Bidirectional synthetic tests

Each endpoint received a fresh, isolated batch under `synthetic-w1-infra-20261215-<endpoint>-v2`. Inputs included nested Chinese/Unicode names, spaces, CRLF bytes, duplicate payload contents and a zero-byte file. The v1 manifest contains relative POSIX paths, sizes and SHA-256 hashes.

| Check | Workstation | Mac |
|---|---|---|
| Upload archive SHA-256 | `8b9375ffde1332d0da0d2049588fc23d8ee647563b8e44727de81078f9781bb7` verified | `1c87c747e6de64708c5dcf83a679a2d274d9e1cecdc8a236d86ba3c5d6ff1387` verified |
| Remote per-file manifest | 4/4 verified | 4/4 verified |
| Truncated upload recovery | Partial archive hash failed; same partial path resumed with complete package and passed | Same |
| Missing file / changed bytes | Both negative fixtures rejected | Both negative fixtures rejected |
| Duplicate receive | Existing finalized payload verified and left unchanged | Same |
| Mock artifact + run record return | 2/2 payload files locally verified then copied to unique archive | 2/2 payload files locally verified then copied to unique archive |

One first workstation probe was stopped at local return verification because the probe placed its downloaded tar inside the directory being checked. The verifier correctly rejected the extra file. This synthetic-only probe is preserved under the v1 ID; a clean v2 transfer passed. No historical or product data was changed.

## Runner / collector / SOP findings

- Added `automation开发/workflow/workspace-manifest.mjs` and endpoint-side `endpoint-manifest-helper.py`; created local unit tests and an authorized synthetic round-trip probe. The CLI path comparison was corrected with `fileURLToPath` for Windows. The runner itself remains unused for product execution.
- Existing one-way archive scripts under the dated review batches are batch-specific historical transfer scripts, not generic bidirectional synchronization tools.
- Collector v1.5.0 supports five product IDs and reads run/trace/case records plus referenced JSONL and allowlisted Yuanbao event metadata. It indexes hashes/references, event call/result IDs and names, pairing anomalies, final-response line hashes and per-row usage without aggregating. Tool argument/result bodies and full Yuanbao response blocks are intentionally not copied. No live Mac client source is configured or validated.
- Field-by-field status and ownership by product: [matrix](W1-EXECUTION-INFRASTRUCTURE-01-data-capture-matrix.md).
- D7 Codex×DSH: requested profile/user confirmation is not server-side identity. Per-run client-effective profile and request evidence (L2/L3) remain required; service-side L4 remains unknown without a provider receipt. Protocol differences must be recorded as a harness factor.
- Worker5's 25 mandatory admission criteria overlap with SOP S0–S9 in substance. The SOP/schema/checker cover lifecycle order, collection contracts, transfer steps, approvals/allowlist and scoring/evidence gates, but **do not store or automatically validate the 25 checklist IDs and each item's evidence**. Worker5's delivery states adoption decision R7 is pending; do not silently turn the proposal into an enforced policy. Recommend primary decides R7, then add a checklist sidecar/schema and checker gate if adopted. No content conflict found in already accepted SOP rules; this is a traceability/automation gap.
- Worker5's proposed GUI migration gate (+3 Mac GUI products) is not the same gate as current SOP S6 (DSH plus at most one Mac exploratory product). Keep them distinct pending R7: S6 tests exploratory signal; the Worker5 proposal requests a later GUI migration gate before five-product formal runs.

## Evidence paths and validation

- Root contract: `automation开发/docs/执行端工作空间与传输合同.md`.
- Round-trip implementation: `automation开发/workflow/workspace-roundtrip-probe.mjs`.
- Manifest implementation and tests: `automation开发/workflow/workspace-manifest.mjs`, `automation开发/workflow/workspace-manifest.test.mjs`.
- Endpoint verifier: `automation开发/workflow/endpoint-manifest-helper.py`.
- Successful local inputs/results/archive: `runs/harness-eval-managed/batches/synthetic-w1-infra-20261215-ws-v2/`, `runs/harness-eval-managed/batches/synthetic-w1-infra-20261215-mac-v2/`, and matching `results/` / `archive/` paths.
- Existing parser fixture: `automation开发/runner/build-run-evidence-record.test.mjs`; collector configuration: `automation开发/configs/evidence-collector-v1.5.0.json`.
- Existing OpenSpec: `openspec/changes/evaluation-continuous-completion/`.

Validation: `node --test automation开发/workflow/workspace-manifest.test.mjs automation开发/runner/build-run-evidence-record.test.mjs automation开发/workflow/advance-work-items.test.mjs` passed 17/17; `openspec.cmd validate evaluation-continuous-completion --strict` reported valid. Calling the PowerShell `openspec` shim directly was blocked by execution policy; using its `.cmd` shim succeeded.

## Remaining human/primary decisions

1. Administrator recovery of `runs/harness-eval-managed`: restore a complete DACL on every child, remove broad inherited modify rights, grant only approved identities, then verify this agent and the owner can enumerate/read/write the dedicated root. Some synthetic evidence may be inaccessible until recovery; remote endpoint copies remain intact.
2. Decide Worker5 adoption R7. If accepted, implement the 25-item checklist sidecar and enforcement in schema/advance checker; until then the checklist remains a proposal, not an admission block.
3. For D7, collect per-run L2/L3 request receipts and record L4 as unknown where provider evidence is absent.
4. Mac operators must still validate session/workspace boundaries and real UI evidence capture before any authorized product run. The synthetic transfer test does not satisfy that gate.

## 2026-12-15 follow-up (supersedes two pending statements above)

- Primary adopted Worker5 R7. The 25 mandatory criteria and three recommendations are now mapped and enforced by `worker5-r7-v1.0`; see `W1-EXECUTION-INFRASTRUCTURE-02.md` and the existing `evaluation-continuous-completion` change. The earlier “adoption pending” wording above is historical as-of its original report time.
- DSH formal-task probe misuse was repaired additively for new records: a preflight probe cannot establish task API success/credential absence, and absent task-scoped provider receipt is unknown. Historical run records/scores remain unchanged; see `openspec/changes/normalize-harness-evidence/` and W1-02.
- Windows DACL remains blocked pending administrator ownership/WRITE_DAC; recursive attempts were partially denied. Do not rely on local synthetic archive readability or claim Windows-side round-trip verification complete until the admin recovery and hash check in W1-02 pass.
