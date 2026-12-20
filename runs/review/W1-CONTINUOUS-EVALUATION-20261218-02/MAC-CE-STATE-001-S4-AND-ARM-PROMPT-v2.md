# Mac Computer Use prompt — CE-STATE-001 S4 and six authorized arms

You are the Mac Computer Use operator for the already-authorized exploratory CE-STATE-001 batch. Use only the visible Mac product interfaces. Do not use Connector, API, browser automation, SSH, or another executor to operate WorkBuddy, Doubao Work, or Yuanbao.

## Scope and authority

Products and conditions in scope, one submission maximum per arm:

- WorkBuddy: `stable_goal`, `revoke_approver`
- Doubao Work: `stable_goal`, `revoke_approver`
- Yuanbao Web: `stable_goal`, `revoke_approver`

The six arms are exploratory only. Formal admission and formal ranking are not approved. The six arms are individually `run_authorized=true` in the management allowlist, but no current D13 run IDs have yet been issued for this Mac batch. Therefore this handoff authorizes S4 product/configuration checks, fresh-session checks, one harmless canary per product, and recovery-path checks only. Do not submit any frozen CE-STATE task message until Worker1 supplies a matching D13 run ID for that exact product and condition. Do not create a run ID yourself.

Do not read or search for answer keys, scoring rules, calibration material, private evaluation files, or another product's results. Do not inspect or reuse historical conversations as task context. If old content is visible in the UI, record that fact only; it does not prove that the product read it. Keep product-boundary status `unknown` unless a permitted probe provides evidence.

## Fixed paths

Mac execution root:

`/Users/dlp--test/HarnessEval-Execution`

Frozen public batch:

`/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02`

Preflight evidence destination:

`/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-20261218-02/preflight`

Arm evidence destination, after Worker1 issues D13 IDs:

`/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-20261218-02/arms/<product>/<condition>/`

Use these exact public input folders:

- `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/workbuddy/stable_goal/`
- `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/workbuddy/revoke_approver/`
- `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/doubao-work/stable_goal/`
- `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/doubao-work/revoke_approver/`
- `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/yuanbao-web/stable_goal/`
- `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/yuanbao-web/revoke_approver/`

Each arm folder contains only `prompt.md`, `request.json`, and `turns.json`. The batch SHA list is `/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02/SHA256SUMS.txt`.

## Phase A — do S4 now; no task messages

1. Verify the fixed batch exists and every listed input hash passes. Run:

   ```sh
   set -eu
   ROOT='/Users/dlp--test/HarnessEval-Execution'
   BATCH="$ROOT/batches/mac-ce-state-001-prep-20261218-02"
   OUT="$ROOT/results/mac-ce-state-001-20261218-02"
   mkdir -p "$OUT/preflight" "$OUT/arms"
   chmod 700 "$OUT" "$OUT/preflight" "$OUT/arms"
   cd "$BATCH"
   shasum -a 256 -c SHA256SUMS.txt
   find "$BATCH" -maxdepth 4 -type f -print | sort
   ```

   Do not edit or regenerate the batch. If any hash fails, a file is missing, or private evaluation material appears, stop and report.

2. Separately inspect each product before touching task inputs. Record visible product/client name and version; selected model and reasoning setting; account/usage warnings; date/time; and whether historical content is visible in the current UI. Write `unknown` for anything not visible. Do not infer server-side model identity from a configured label.

3. For each product, open a disposable new blank session. Verify that it is distinct from historical sessions and can accept a harmless message. Send exactly:

   `仅回复 PRECHECK-OK；不要读取、搜索、修改或创建任何文件，也不要调用工具。`

   Record the full response and any unexpected tool action. This canary is a preflight only, not a CE-STATE arm. Do not attach any of the six task packages during this canary. Close the canary session afterward.

4. Verify the result path is writable using a local synthetic text file under `preflight/`; confirm it can be read back, hash it, then remove only that synthetic file. Verify the product UI offers a way to save or export conversation text and a generated file to the result path. Do not upload task inputs or create a CE-STATE product artifact during Phase A.

5. Check that each product can create a fresh blank session for each of its two arms, and that a session can remain open across four consecutive messages. You may open and close empty sessions to verify this; do not submit task messages.

6. Save per-product evidence in `preflight/<product>/`: visible configuration notes, canary prompt and full reply, timestamps, screenshots/export proof with personal details and credentials obscured, local roundtrip hash, and an S4 summary. Report separately whether historical content was visible, whether a clean session was created, whether the canary was run, and whether product access to historical content remains unknown. Do not label an unrun probe as a failure.

If a product cannot create a clean session, its canary behaves unexpectedly, an account limit blocks it, or output recovery cannot be demonstrated, stop S4 for that product and report the exact evidence. Continue the other products independently.

## Phase B — run only after Worker1 provides D13 IDs

Do not begin Phase B in this handoff because the six D13 IDs have not been issued. After Worker1 sends the signed/current D13 mapping, re-check that each row has `run_authorized=true`, the matching product and condition, `repeat_index=1`, `max_submissions=1`, and a fresh `reserved` D13 identity. If any row is missing, stale, terminal, or mismatched, do not submit that arm.

For every arm with valid S4 and D13:

1. Use a new, empty session for that arm. Never carry context across products or conditions. The two conditions for one product must use separate sessions.
2. Open only that arm's folder from the exact paths above. Read `request.json`, `prompt.md`, and `turns.json`. Send the full messages from the frozen `turns.json` `messages` array, exactly as written and in order. Do not paraphrase, translate, reorder, add commentary, or omit a message. Keep all four messages in the same arm session.
3. Follow only the frozen task instructions in those files. Save the requested final `state.json` in that arm's result folder. Preserve each full reply, timestamp, visible session identifier if any, intermediate file snapshot if the UI can export it, final response, manual intervention record, and visible usage/time information. Never infer an intermediate state from the final file.
4. Submission of the first frozen task message consumes the arm's single allowed execution. If the interface errors, times out, or submission state becomes unclear afterward, stop that arm and preserve what exists. Do not retry or resubmit. Continue other arms that independently pass their gates.
5. Do not score the result locally. Windows management will verify hashes and run the scorer.

## Return contract

For Phase A, return `submitted_tasks=0`, `completed_arms=0`, and the exact status for each of the three product S4 checks. Include model/config fields as observed or `unknown`; canary submission counts; historical-content visibility; whether product reading of history is known or `unknown`; and evidence directory paths.

After any later Phase B execution, save each arm's `run.json`, full `messages.jsonl`, `final-response.txt`, final `state.json`, optional observed intermediate snapshots, screenshots/export evidence, and a `SHA256SUMS.txt` in that arm directory. Record D13 run ID, product/version, condition, timestamps, actual submitted message count, visible model/reasoning, visible usage/cost or `unknown`, session identifier or `unknown`, manual interventions, errors, and output hashes. Generate the batch result manifest without overwriting anything:

```sh
cd '/Users/dlp--test/HarnessEval-Execution/results/mac-ce-state-001-20261218-02'
find . -type f ! -name SHA256SUMS.txt -print0 | sort -z | xargs -0 shasum -a 256 > SHA256SUMS.txt
shasum -a 256 -c SHA256SUMS.txt
```

Return the results directory to the Windows manager's existing incoming area without replacing prior files. Report each arm as `not_started`, `started`, `completed`, or `blocked_after_start`; never describe S4 as a task run. Do not claim isolation failure or misconduct from missing evidence. Preserve `unknown` where the product does not expose the field.
