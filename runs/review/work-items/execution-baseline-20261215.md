# Execution baseline — 2026-12-15

Baseline ID: `execution-baseline-20261215`. Status: Codex E7 execution is verified; DSH runner overlay is deployed and passed non-model checks; Windows management ACL remains an administrator-owned blocker. No key value is included here. No model task was run for this baseline task.

## Device roots and SSH

| Device | Role | Fixed root | Current status |
|---|---|---|---|
| Windows management | Prepare, receive, verify, score, archive | `F:\大学\大三上\Harness评测-交付\runs\harness-eval-managed` | DACL repair requires administrator; do not store new answer/scorer payloads there until post-repair hash verification. |
| Workstation | Codex and DSH | `/home/cvm-204/HarnessEval-Execution` | Root and six folders `inbox/ batches/ workspaces/ results/ archive/ quarantine/` are owner-only `0700`. |
| Mac | WorkBuddy, Doubao Work, Yuanbao Computer Use | `/Users/dlp--test/HarnessEval-Execution` | Prior synthetic endpoint check verified owner `dlp--test:staff`, `0700`; Mac is independent of workstation scheduling. |

Use the project SSH file `runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config`, host `harness-eval-cvm204`, `IdentityFile ~/.ssh/id_ed25519`, `IdentitiesOnly yes`, `StrictHostKeyChecking yes`. E7’s workstation notes and the recent read-only connection both confirm the default key works. Do not change global SSH config or regenerate keys. Mac remains on `runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/ssh-config-mac`, host `harness-eval-mac`.

## Verified versions and runner choices

| Path/role | Version and SHA-256 | Status / reason |
|---|---|---|
| Workstation host | Ubuntu 24.04.4; Node 18.19.1; Docker server 29.9.3 | From W3 E7 preflight / W1 read-only S4 probe. |
| E7 Codex image | `harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa`; digest `sha256:1cce34924e3c33eff61f12a27f31b7f3a53f191b19b76974e65e4e52f426dfb9`; Codex CLI 0.145.0 | Exact E7 run; chosen for the pinned official TraceTrial tracer. |
| E7 traced launcher | `runs/review/tracetrial-pilot-20261215/tools/run-codex-container-traced-pilot.mjs`; SHA-256 `24268469e8bcaf000c80907e9604539177f3572e565f0015db1c76e44d26226d` | E7 launcher implementation SHA agrees with `run.json`. Remote copy is in the W3 run workspace under `automation开发/isolation/run-codex-container-traced-pilot.mjs`. |
| General Codex runner/image | `automation开发/isolation/run-codex-container.mjs`, SHA-256 `a2bfd31f7f5f6022de4175a460793df31b24e3fdbac517132fcdc8c721e896b6`; `harness-eval-codex:0.172.0`, digest `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580` | Separate default infrastructure path. Version-only probe passed; this image lacks Python and was not used for official E7 scoring. Keep this version difference explicit. |
| Historical successful DSH launcher | `/home/cvm-204/tac-ds-stock-run-20261210/automation开发/isolation/run-dsh-container.mjs`; SHA-256 `fffc79524521ec49ba69b2b601c1299a066bd49ec115d67ca5d450307686a81f` | Exact hash matches the three completed DSH runs in `runs/review/theagentcompany-dsh-candidate-pilot-20261213/`. Kept as source evidence; existing checkout was not changed. |
| DSH runner overlay | `/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/dsh-container-baseline-20261215/automation开发/isolation/run-dsh-container.mjs`; SHA-256 `47dd1b3b3b50c87c2d69a1687184deb6b2eb6d1fa74cc72343722a1082396bbb` | Independent new version directory, patched from verified historical source to preserve task API unknown and separate preflight probe evidence. Never copied over the existing checkout. |
| DSH CLI/image | `@deepseek-ai/dsh@0.2.2-rc.5`; `harness-eval-dsh:bookworm`; digest `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540` | Exact version and image digest match historical runs; network-disabled `dsh --version` passed on the deployed overlay. |
| DSH model patch | `automation开发/configs/dsh.chatanywhere-high.patch.yml`; SHA-256 `e88501ee6ed9e1850b3f0311f2bf791013e914a8eb9508e3f146bb96afed0fcb` | Requested `deepseek-v4.1-flash-1017` / `high`, ChatAnywhere; per-run effective profile/request receipts still required. Verified against the deployed manifest and current workstation copy on 2026-12-18. |
| DSH credential loader | overlay `automation开发/runner/chatanywhere-credential.mjs`; SHA-256 `41b28cd511389b0db0dbcdc1400f6d7f23cdd9f0e9074aac7ddf253d46d36920` | Historical workstation loader. Reads the established `CHATANYWHERE_API_KEY` process-environment interface, clears it in the parent after taking the relay copy, and does not print the value. |

The official E7 task used a deliberate Codex 0.145.0 override rather than the general 0.172.0 image because that task was executed through the pinned `harness_tracer` pipeline; E7 reports its exact image and adapter hashes. Do not silently substitute versions within a batch. Worker2/Worker3 must record the selected runner/image digest per run. New DSH overlay self-checks passed remotely: Node syntax check, `dsh-verification` tests (3/3), endpoint transfer manifest (8/8), and no-network DSH CLI version probe. No DSH task or model request was launched.

## Model and metadata policy

User-confirmed requested configuration is DeepSeek V4.1 High (`deepseek-v4.1-flash-1017`, reasoning `high`). Record four levels independently: user-confirmed intent; per-run client-effective profile; exact request/model + reasoning evidence; provider/service-side identity. The E7 record has only the requested model/effort and protocol (`responses`); `product.model` and service identity are null/unknown. Do not infer L2/L3/L4 from the user statement or identical model strings.

E7 trace `events.json` seq 2 contains: “Model metadata for `deepseek-v4.1-flash-1017` not found. Defaulting to fallback metadata; this can degrade performance and cause issues.” This is an explicit Codex-client local metadata lookup fallback. It says metadata was missing and the client selected fallback metadata; it does **not** say the request model was replaced. The run completed and produced a valid response, but the recorded product/service model remains unknown. Evidence does not reveal which metadata fields were defaulted or prove the provider-served model, so preserve that uncertainty and retain the warning as a version/configuration confounder.

## Credentials: safe reuse

Worker3’s non-secret transfer helper is `runs/review/tracetrial-pilot-20261215/tools/transfer-credential-to-workstation.mjs` (SHA-256 `1a8faee1a40087419be8163dda673ea8bc581704047bf46d1af9cd72783cd13a`); it uses the project DPAPI loader on Windows, sends bytes through SSH stdin to the workstation-only file `~/.config/harness-eval/chatanywhere.key` with mode `0600`, and verifies only SHA-256 equality. The value is not logged. Its launch card documents the workstation process-environment interface used by the Runner. The DSH runner uses the same `CHATANYWHERE_API_KEY` interface, then passes the relay credential only to the relay process via stdin; DSH gets a non-secret placeholder. Reuse the already-present protected workstation credential/environment; do not re-transfer it, put it in argv, echo it, or print full environment variables. A presence-only check is safe: `test -n "${CHATANYWHERE_API_KEY:-}" || { echo 'credential unavailable'; exit 3; }`.

## Run, package, trace, and return contract

- New `batch-id`, `transfer-id`, instance and `run-id` must be unique. `transfer-id`/`run-id` use `[A-Za-z0-9._-]`; finalized IDs are never overwritten. Runners create timestamp + case + harness + short digest run IDs; one case/product/session gets one fresh workspace and product home.
- Freeze only required inputs/prompts; create and verify `TRANSFER-MANIFEST.json` before upload. Use `node automation开发/workflow/workspace-manifest.mjs manifest <package-dir> --batch-id <batch-id> --transfer-id <transfer-id> --direction local-to-endpoint`, then `verify`. Upload to a unique `.partial` inbox path via the project SSH config; verify remotely; only then place under `batches/<batch-id>/inputs/<instance>/`. Never upload answer, scorer, truth, or blind keys.
- Return to `results/<batch>/<product>/<instance>/<run-id>/` with a new endpoint-to-local manifest. Copy to a new local incoming directory, verify every path/size/SHA again, then archive. Failed/missing/mismatched packages remain isolated in quarantine; retries use the same incomplete staging ID only, not a finalized archive.
- DSH overlay use (command recorded; **not run**):

  ```bash
  cd /home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/dsh-container-baseline-20261215
  test -n "${CHATANYWHERE_API_KEY:-}" || { echo 'credential unavailable'; exit 3; }
  node automation开发/isolation/run-dsh-container.mjs --case <absolute-frozen-case.json> --timeout <seconds> --model-patch automation开发/configs/dsh.chatanywhere-high.patch.yml --profiles /home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/dsh-container-baseline-20261215/profiles --preflight-ref <passed-preflight-run-id>
  ```

  Run only with that worker’s existing allowlist and credential environment. Do not run a product just to test this baseline. For E7 do not repeat the completed run; its evidence and official score are already under `runs/review/tracetrial-pilot-20261215/`.
- Standard evidence contract: `run.json`, `trace.json`, `case.json`, referenced `events.jsonl`/stdout/stderr, per-run artifacts, SHA-256 manifests, image/runner/config fingerprints, exit/timeout/retry order, operator actions and unknown fields. Preserve run/session/trace IDs. DSH task API status remains unknown absent a task-scoped provider receipt; its `probe-result.json` is preflight-only. Do not copy raw tool bodies into derived collector records unless a task explicitly requires them.
- Runner-owned: frozen input/prompt hashes, run/session IDs, host/time, outer status/timeout/exit, output path/hash, collection manifest, workspace boundary, runner/image versions, operator actions. Harness-owned: effective profile, actual request, internal prompt/context, tool call args/results, internal retries/state and usage. Capture unavailable fields as unknown; do not score them as zero.
- Isolation: one fresh workspace/home per run; container-visible `/workspace` contains only case input/task/output; answers/scorer/private cases stay host-side; DSH/Codex use restricted internal network plus relay to `api.chatanywhere.tech:443`; the relay attaches authentication in memory. Network restriction on the container does not establish provider-side offline behavior.

## S4 and D11/R7 policy

The workstation proof here covers SSH host/account, permissions, installed image and non-model version checks, not product/session isolation. Mac preflight and workstation preflight are separate. D10 keeps official score, mechanism score, efficiency/stability and anomaly attribution separate. D11 uses machine verification, applicable independent AI review, and key-source cross-checks; it adds no blanket human gate. Set `official_human_review_required=true` with `official_human_review_ref` only when a specific official rule requires it. D12 keeps R7 adopted: 25 mandatory checks plus 3 recommendations, run-class applicability preserved; E7 and CE-TOOLFAIL-001 keep their assigned owners and are not restarted here.

Windows ACL is still blocked. Elevated administrator one-time repair, limited to the dedicated root:

```powershell
$root = 'F:\大学\大三上\Harness评测-交付\runs\harness-eval-managed'
takeown /F $root /A /R /D Y
icacls $root /inheritance:r /grant:r 'LAPTOP-KDRQRMGD\CodexSandboxOffline:(OI)(CI)(F)' 'LAPTOP-KDRQRMGD\CodexSandboxUsers:(OI)(CI)(M)' 'NT AUTHORITY\SYSTEM:(OI)(CI)(F)' 'BUILTIN\Administrators:(OI)(CI)(F)' /T /C
icacls $root /setowner 'LAPTOP-KDRQRMGD\CodexSandboxOffline' /T /C
icacls $root /T /C
```

Then verify all descendant ACLs, management-account read/write, and every existing synthetic manifest/hash before accepting Windows material operations. No ACL command was retried in this task.

## Evidence

- E7 `run.json`, trace, source and official score: `runs/review/tracetrial-pilot-20261215/`.
- Three historical completed DSH runs and hash evidence: `runs/review/theagentcompany-dsh-candidate-pilot-20261213/results/`.
- Original and deployed DSH source, self-checks, payload manifest, hashes: `runs/review/work-items/dsh-runner-baseline-20261215/` and workstation version path listed above.
- Prior endpoint transfer/S4 evidence and field matrix: `runs/review/work-items/W1-EXECUTION-INFRASTRUCTURE-01.md`, `W1-EXECUTION-INFRASTRUCTURE-02.md`, `W1-EXECUTION-INFRASTRUCTURE-01-data-capture-matrix.md`.
- Machine inventory: `runs/review/work-items/execution-environment-baseline-20261215.json`.


### DSH profile source verification

The explicit `--profiles` source under `workspaces/runner-versions/dsh-container-baseline-20261215/profiles` was checked over the project SSH connection on 2026-12-15: it exists, is mode `0700`, and contains zero files. It is an isolated empty seed for a future authorized run; no user profile or credential material was copied or changed.
