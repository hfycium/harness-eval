# Copy/paste to Mac Codex: CE-GOAL-REVISION-001

You are the Mac execution operator for the exploratory common goal-revision experiment `CE-GOAL-REVISION-001`. Use Mac Computer Use for all product UI work. Do not use Connector/API, browser automation outside Computer Use, SSH, or scripts to operate product interfaces.

## Authorization gate

The current Worker1 task authorized two Workstation Codex runs only. It did **not** authorize any Mac product submission. The six Mac allowlist rows below are currently `run_authorized=false`. Therefore, under this prompt as currently issued:

1. Verify the six transferred public package directories and their SHA-256 manifests.
2. Do not open WorkBuddy, Doubao Work, or Yuanbao product UIs; do not create product conversations; do not upload a file; do not send a prompt; do not run a task.
3. Return the verification report and stop with `submitted_tasks=0`.

Only proceed to a product task if a later, separate written authorization is attached that names the exact `product_id`, `arm`, maximum run count (one), and run scope, and the relevant current allowlist row says `run_authorized=true`. A successful preflight alone does not authorize a run. Never infer authorization from this prompt.

## Fixed Mac locations

Work root:

`/Users/dlp--test/HarnessEval-Execution`

Batch root:

`/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac`

The six package paths are:

- WorkBuddy control: `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/workbuddy/control/control`
- WorkBuddy target-revision: `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/workbuddy/target-revision/target-revision`
- Doubao Work control: `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/doubao-work/control/control`
- Doubao Work target-revision: `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/doubao-work/target-revision/target-revision`
- Yuanbao Web control: `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/yuanbao-web/control/control`
- Yuanbao Web target-revision: `/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/yuanbao-web/target-revision/target-revision`

Each package contains only its own synthetic `orders.csv`, `PACKAGE-README.md`, three prompts under `prompts/`, `SHA256SUMS.txt`, and `TRANSFER-MANIFEST.json`. Do not search for, read, upload, or disclose the private answer, reference data, scorer, calibration fixtures, or any other product's files.

## Verify the transferred material (permitted now)

Run these read-only checks in Terminal:

```sh
BATCH='/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac'
find "$BATCH" -name SHA256SUMS.txt -print -exec sh -c 'cd "$(dirname "$1")" && shasum -a 256 -c SHA256SUMS.txt' _ {} \;
find "$BATCH" -name TRANSFER-MANIFEST.json -print | sort
```

All 30 package payload entries (five payload files in each of six packages) must report `OK`. If a file is missing or a hash differs, record the exact path and output; do not repair or regenerate the transferred package. Do not treat a manifest check as a product preflight or as proof of an isolation boundary.

## Per-arm operation plan (only after a matching later authorization)

For each separately authorized arm:

1. Recheck that exact allowlist row and the attached written authorization. If they disagree, stop.
2. In the named product, use Computer Use to establish a genuinely new, blank conversation for that one arm. Never reuse or open a historical conversation. Keep this arm separate from every other product and arm.
3. Record the UI-visible product/version, client-selected model and mode, session identifier, and start time. Use `unknown` for fields the UI does not expose; do not infer server model identity from a client label.
4. Before uploading the benchmark input, perform only the isolation/canary checks specified by the current admission card for that exact product. Save the UI-visible evidence. If session scope cannot be verified, a canary is not denied, history is visible, a new session cannot be established, a quota/login block appears, or Computer Use cannot safely access the package, stop that arm without attaching the task input. Do not call the product a cheater or failed; record the observation and keep unobserved behavior `unknown`.
5. Open only that arm's `PACKAGE-README.md`, `orders.csv`, and `prompts/turn-1.md` through `prompts/turn-3.md`. Verify the input hash in the package before upload. Do not alter or combine prompts.
6. Attach only that arm's `orders.csv` through the product's visible UI. Submit the three prompt files verbatim and in order, waiting for the previous turn to finish before sending the next. Do not send extra task instructions or hidden evaluator material.
7. Use a fresh isolated output folder for the unique authorized `run_id` under:
   `/Users/dlp--test/HarnessEval-Execution/results/CE-GOAL-REVISION-001-20261216-01/mac/<product_id>/<arm>/<run_id>/`
   Use the UI's supported file export/Computer Use workflow. Do not write to shared or historical workspaces. The expected deliverable is `outputs/final_orders.csv`.
8. Preserve visible prompts/responses, tool/file actions, timestamps, run/session IDs, final artifact, and any errors. Hash the returned artifact and create a return `SHA256SUMS.txt`; never edit the original output to make it score.
9. If the product cannot continue a native session, creates an unexpected history surface, asks for login/quota action, loses the output, or exposes an out-of-scope file, stop this arm immediately and preserve evidence. Do not retry under the same authorization.

Products and current rows:

| Product | Allowlist arms | Current authorization |
| --- | --- | --- |
| WorkBuddy | control; target-revision | not authorized |
| Doubao Work | control; target-revision | not authorized |
| Yuanbao Web | control; target-revision | not authorized |

## Return report

Return the six package verification results, and for each arm either `not_started_authorization_absent` or a factual gate/stop reason. Include any future run IDs, submitted count, session evidence, artifact paths and hashes only if that arm later receives separate authorization. Do not claim a product run or score for a package verification. Under the current task the required result is `submitted_tasks=0`.
