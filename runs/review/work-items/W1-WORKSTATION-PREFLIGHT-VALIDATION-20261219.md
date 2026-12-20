# W1 Workstation Preflight Validation — 2026-12-19

Task: `W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219`

## Outcome

The Linux workstation completed actual Docker-container S4 validation. The Windows host was not used as a Docker host. No Codex or DSH product CLI was started, no model/API request was made, and no historical run, score, raw artifact, frozen official V1 package, or official scorer was changed.

Workstation access used the existing SSH config at `runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config`, alias `harness-eval-cvm204`. The host reported `cvm-204-Precision-7920-Tower`, uid/gid 1000:1000. Dedicated remote root:

`/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-workstation-preflight-validation-20261219-v1/`

The tested images were:

- Codex `harness-eval-codex:0.172.0`, image ID `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`.
- DSH `harness-eval-dsh:bookworm`, image ID `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`.

Both images omit `Config.User`, so the actual tested container identity was Docker default `root` (`uid=0 gid=0`). The test commands recorded the runtime identity, file modes, mount options and write probes.

## S4 container matrix

Each pinned image passed all 8 synthetic cases:

1. executable script and expected workspace/output contract;
2. script with execute permission removed;
3. declared interpreter missing;
4. `output/` versus `outputs/` contract mismatch;
5. wrong working directory;
6. read-only bind mount where read/write is required;
7. required file missing;
8. executable synthetic business-tool `--self-test` probe.

All negative cases failed with a specific diagnostic and exit code 86 before the `S4_PREFLIGHT_COMPLETE` sentinel. Positive cases completed the S4 sentinel. The sentinel is only a harness-side marker after preflight; it is not a product CLI launch. The matrix records `product_cli_started_cases: []` and zero model calls.

Evidence:

- Codex: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/s4-container-matrix-codex.json`; SHA-256 `5a92b5cb89fc8babdf964954354ed6b43208beb164548188deb4c58d233f679f`.
- DSH: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/s4-container-matrix-dsh.json`; SHA-256 `001709b29419462b2e2a44fc044bf31a52782e4d6d42882246b7e450e7c7a4bc`.
- Local hash/structure checker: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/verify-local-evidence.mjs`.

## V1 local adaptation and S4

The frozen source is `runs/review/tracetrial-batch-b-prep-20261215/product_inputs/V1-refund-batch-001/`. Its `bin/transfer` remains untouched. The independent package is at:

`runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/v1-local-adaptation/`

The package contains 19 original product-facing files. Its checksum list covers those 19 files plus the adaptation manifest (20 entries total). Before changing filesystem mode, the workstation verified all 20 entries in `SHA256SUMS.txt`. Only `case.json` differs in content from the source package: it declares a task execution contract and the singular official `output/` artifact paths. Prompt, ten-turn sequence, input data and `bin/transfer` bytes are unchanged. No scorer, answer, private calibration, or historical output is included.

On the workstation copy only, `chmod 0755` was applied to `workspace/bin/transfer`; its SHA-256 before/after matched. `workspace/output/` was created. The final container reported `bin/transfer` mode 755, `output/` mode 775 and writable, cwd `/workspace`, `/workspace` rw, bash 5.2.15, and actual runtime uid/gid 0:0. The declared `bash -n` probe passed in both images.

Both task-contract preflights passed, with `product_cli_started:false` and `model_calls:0`:

- Codex evidence: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/v1-local-adaptation-preflight-codex.json`; SHA-256 `fe51767264c761beb424798e0080647230e57bcea8e9d04e2b685851c4bcbfbe`.
- DSH evidence: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/v1-local-adaptation-preflight-dsh.json`; SHA-256 `fc97e8356032a89f69757a1671cc2ed84512925348ac1f1f33892ab6ad533d25`.
- Adaptation manifest and 19-entry package sums: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/v1-local-adaptation/ADAPTATION-MANIFEST.json` and `.../SHA256SUMS.txt`.
- Remote package path: `/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-workstation-preflight-validation-20261219-v1/v1-repair/v1-local-adaptation/`.

### V1 paired exploratory run request

Non-model S4 is ready. The next step requires explicit product-run authorization for exactly one Codex run and one DSH run on this same local-adaptation revision, using the same frozen prompt, turns, inputs, scoring contract and separate product workspaces. This would be exploratory local-adaptation evidence only, not an official TraceTrial score, formal admission, or ranking. No run IDs were claimed and no product was launched in this task.

## DSH CE-STATE snapshot adapter

The isolated adapter was deployed at:

`/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-workstation-preflight-validation-20261219-v1/cestate-adapter/w1-dsh-cestate-20261219-v2/`

The remote package check passed all 26 manifest entries; `run-dsh-container.mjs` passed `node --check`; snapshot-store tests passed 3/3. A separate four-round synthetic end-to-end check created four state snapshots under a previously absent artifact directory, copied them to a mock return directory, recovered all states and verified matching SHA-256 values. Duplicate snapshot creation was refused with contextual `EEXIST`; invalid artifact root produced contextual `ENOTDIR`. No product CLI/model was used.

- Remote test log: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/cestate-remote-validation.log`; SHA-256 `41b87956d98f1e0eefb55f7483a862d38eefda0c4e773a356d4d54914456b2de`.
- Four-round persisted record: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/cestate-four-turn-synthetic-e2e.json`; SHA-256 `52e0af0a6ce5d2a3103048755978cede3b43d8c851294cc393e159db65e9c854`.
- Reusable local driver: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/cestate-synthetic-e2e.mjs`.

## Runner integration audit

The current shared `automation开发/isolation/run-codex-container.mjs` and `run-dsh-container.mjs` both import `execution-preflight.mjs` and execute declared task checks before product CLI startup. SOP and both Skills already specify this gate.

The audit also found 10 independent runner copies inside `runs/isolated/w1-continuous-evaluation-20261218-02/`; all predate this task-level helper and do not import it. They are frozen historical adapter sources, not changed in place because their hashes underpin past evidence. They are explicitly classified as **not reusable for new runs** until a new derived adapter revision includes the helper, the task `execution_contract`, regenerated manifests and its own S4 validation. Inventory: `runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/runner-entrypoint-audit.json`.

This is a remaining engineering guard: new dispatches must select a current shared runner or a newly derived, preflight-integrated adapter; do not invoke the ten frozen copies for future runs.

## Verification and OpenSpec

- `node --test automation开发/isolation/execution-preflight.test.mjs`: 5/5 passed.
- Remote `node --test .../turn-snapshot-store.test.mjs`: 3/3 passed.
- OpenSpec `evaluation-continuous-completion` strict validation: valid.
- The existing change now records workstation validation and the adapter-entrypoint finding; no new duplicate OpenSpec change was created.

## Current state

- Real product runs in this task: 0.
- Model/API calls in this task: 0.
- Ready after authorization: one Codex and one DSH V1 local-adaptation exploratory run, each at most once.
- No historical run or score was modified.
- Frozen independent adapter copies are not eligible for future execution until forked and S4-integrated.

