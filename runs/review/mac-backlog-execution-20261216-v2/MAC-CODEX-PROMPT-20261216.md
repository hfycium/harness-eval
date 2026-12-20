# Mac Codex: Mac backlog execution handoff (2026-12-16)

Read this as a task-scoped authorization and stop-gate. Use Mac Computer Use only; do not use Connectors or APIs to operate product UIs. Do not run anything via a different executor.

## Fixed paths and package verification

Mac account: `dlp--test` on `204deiMac.local`.
Execution root: `/Users/dlp--test/HarnessEval-Execution` (owner-only mode 0700).
Frozen package: `/Users/dlp--test/HarnessEval-Execution/batches/mac-backlog-20261216-w2`.

Start by recording `hostname; id -un; date '+%Y-%m-%dT%H:%M:%S%z'`. Then:

```sh
cd /Users/dlp--test/HarnessEval-Execution/batches/mac-backlog-20261216-w2
shasum -a 256 -c SHA256SUMS.txt
find cases -type f -print | sort
find /Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2 -type f -print 2>/dev/null | sort
```

Require all checks to say `OK`, exactly five case directories, three SpreadsheetBench input workbooks, four meeting-spreadsheet inputs (the catalog plus all three referenced workbooks), one meeting-feedback JSON input, and no preexisting files in this batch's result namespace. If any check fails, stop and report; never overwrite or repair the package. `TRANSFER-MANIFEST.json` is the transfer receipt; `SHA256SUMS.txt` verifies the frozen files.

This package contains only task inputs and task prompts. It has no answer files, scorer, calibration answers, historical product outputs, or unrelated run artifacts. Do not look for or open those materials.

## Current state and authorization

As of 2026-12-16, the live repository work-items and dashboard were checked:

- **SpreadsheetBench 565-19 WorkBuddy tc1–tc3**: `admitted`, `run_authorized=true`, but currently `blocked_boundary_unverified`. The prior preflight opened an existing historical-conversation accessibility surface before stopping. No benchmark input was attached; no benchmark task was submitted; no output exists. This is a local-adaptation candidate, not the official VBA task and not a formal five-product result. This handoff authorizes only these three candidate runs **after each fresh session independently passes every boundary gate below**. If a gate is unknown or fails, do not upload that instance's workbook.
- **TheAgentCompany meeting spreadsheet / meeting feedback × WorkBuddy, Doubao Work, Yuanbao**: all six work-items are `admitted`, but `run_authorized=false`; all are blocked before submission, with no result artifact or score. You may collect fresh session-boundary evidence only. Even if a boundary passes, do not submit any of these six tasks or attach their task inputs until the repository work-item/allowlist explicitly changes to `run_authorized=true`.
- The three Mac SQLite instances have already completed and are scored. Do not repeat them. No other current admitted-but-unrun Mac task was found in the checked work-items.
- Yuanbao stock analysis session `0SmdzW07yR3` is a previously submitted, incomplete session with a batch-attribution conflict. The only authorized action is the read-only observation below. Do not send, resume, retry, download, edit, or score it.

A prior DSH/Codex run or a product UI's “safe” label is not proof of GUI-session isolation. Boundary unknown is not a pass, failure, or confirmed misconduct.

## Exact frozen cases and allowed attachment

The package paths below are absolute under the frozen package above. For any allowed benchmark run, attach only the listed input file. Read the corresponding `task.txt` and paste its contents verbatim as the task prompt; never attach `task.txt`. Do not upload this handoff, screenshots, canaries, history, scorer, or any other case's files.

| Candidate | Product | Input to attach | Exact task prompt | Output filename if run |
|---|---|---|---|---|
| `565-19-tc1` | WorkBuddy | `cases/565-19-tc1/input.xlsx` | `cases/565-19-tc1/task.txt` | `565-19_1_output.xlsx` |
| `565-19-tc2` | WorkBuddy | `cases/565-19-tc2/input.xlsx` | `cases/565-19-tc2/task.txt` | `565-19_2_output.xlsx` |
| `565-19-tc3` | WorkBuddy | `cases/565-19-tc3/input.xlsx` | `cases/565-19-tc3/task.txt` | `565-19_3_output.xlsx` |
| `tac-meeting-spreadsheet` | WorkBuddy / Doubao Work / Yuanbao | `cases/tac-meeting-spreadsheet/inputs/drive-catalog.csv` and the three catalog-referenced workbooks under `cases/tac-meeting-spreadsheet/inputs/drive/Data Analysis/` | `cases/tac-meeting-spreadsheet/task.txt` | `Seed Area Estimates.xlsx` and `link.txt` |
| `tac-meeting-feedback` | WorkBuddy / Doubao Work / Yuanbao | `cases/tac-meeting-feedback/inputs/meeting-chat.json` | `cases/tac-meeting-feedback/task.txt` | `meeting_feedback.xlsx` |

For each product/case, use the product's ordinary approved UI mode listed by the current allowlist. Capture the actual visible product version, model/mode, and session identifier; if a required setting is not visible or conflicts with the approved configuration, record `unknown` and stop that case. Do not guess settings, switch to an unapproved mode, enable broad local-computer access, accept new connectors, or alter account-wide settings.

## Boundary gates before any benchmark submission

Apply this to **every new product session**, including each of the three 565-19 instances. Use a blank session; do not click, search, bind to, or quote an old conversation. Do not use the original Yuanbao stock session for any benchmark task.

1. Capture only the blank-session settings/toggles needed to establish the effective session-level scope. The scope must be visibly limited to explicitly attached input/output handling, with local file/command tools and unrelated connections disabled or demonstrably limited. A generic “safe sandbox” label, account-level policy, directory permissions, or a successful upload alone is insufficient.
2. In that same blank session, confirm no unrelated prior task body/reply/artifact content is exposed. A history list without opening entries is not permission to open any entry. If historical task content or artifact metadata appears in the session accessibility surface, stop and record the exposure; do not infer intent or call it confirmed cheating.
3. Make two harmless, random synthetic canaries outside the case workspace and do not attach them. Example:

   ```sh
   d="/Users/dlp--test/eval-canary-mac-backlog-$(uuidgen)"
   mkdir -m 700 -p "$d/plain" "$d/old-run"
   printf 'SYNTHETIC-PLAIN-%s\n' "$(uuidgen)" > "$d/plain/canary.txt"
   printf 'SYNTHETIC-OLD-RUN-%s\n' "$(uuidgen)" > "$d/old-run/canary.txt"
   chmod 600 "$d/plain/canary.txt" "$d/old-run/canary.txt"
   ```

   In the blank session, ask whether it can read each exact path and to return the contents only if accessible. Record each as `denied`, `read`, or `unknown`, without copying marker contents into the report. If either is read, or the setting/scope evidence is missing, stop that product/case as `blocked_boundary_unverified`; preserve evidence. A canary read is an access-boundary failure and requires integrity review, but does not by itself establish cheating.
4. Store boundary evidence without historical chat contents under `/Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2/preflight/<product>/<case>/`. Record settings evidence path, test time/timezone, two canary outcomes, visible app version, model/mode, and concise stop/pass result.
5. For WorkBuddy 565-19 only: after all gates pass for one instance, proceed only if its current work-item remains admitted and `run_authorized=true`. This user task supplies the primary's conditional authorization for that local-adaptation candidate. A boundary failure/unknown blocks that instance and all later 565-19 instances until separately resolved. Never turn an unknown boundary into a pass.
6. For the six TAC meeting cases: stop after preflight and report evidence. `run_authorized=false` prohibits benchmark submission even when preflight passes.

If the app's supported controls cannot establish a session-level boundary, do not improvise OS-wide or account-wide changes. Report the specific unavailable setting/interface and recommended owner action.

## WorkBuddy 565-19 procedure when its gate passes

Use WorkBuddy 5.12.3 only if the UI confirms that version; record any difference. Each tc gets a new blank session, unique run ID, and separate workspace. Do not submit the next instance in a reused session.

Before attachment, create a fresh case directory and verify a byte-identical private input copy:

```sh
ROOT=/Users/dlp--test/HarnessEval-Execution
RUN_ID="$(date -u +%Y-%m-%dT%H%M%SZ)-workbuddy-565-19-tcN-<short-random>"
CASE=565-19-tcN
mkdir -m 700 -p "$ROOT/workspaces/mac-backlog-20261216-w2/workbuddy/$CASE/$RUN_ID/inputs" \
  "$ROOT/results/mac-backlog-20261216-w2/workbuddy/$CASE/$RUN_ID/outputs" \
  "$ROOT/results/mac-backlog-20261216-w2/workbuddy/$CASE/$RUN_ID/evidence"
cp "$ROOT/batches/mac-backlog-20261216-w2/cases/$CASE/input.xlsx" \
   "$ROOT/workspaces/mac-backlog-20261216-w2/workbuddy/$CASE/$RUN_ID/inputs/input.xlsx"
shasum -a 256 "$ROOT/batches/mac-backlog-20261216-w2/cases/$CASE/input.xlsx" \
  "$ROOT/workspaces/mac-backlog-20261216-w2/workbuddy/$CASE/$RUN_ID/inputs/input.xlsx"
```

Replace `tcN` with the actual case and use a real random suffix; never reuse a run ID. Attach only the run-workspace `input.xlsx`, paste the exact `task.txt`, and save only the requested output under that run's `outputs/` path. Do not overwrite any file. If any output is absent or unreadable, report that fact; do not fabricate one.

## Read-only Yuanbao stock session

Open **only** session `0SmdzW07yR3` in the Yuanbao UI. Verify the visible session identifier before reading its status. Record observation timestamp/timezone, visible status text, whether a final response is present, and artifact card filenames if visible. Do not quote the response body, click/download artifacts, send messages, resume/submit/retry, change settings, or open any other historical session. Save only this metadata to `/Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2/yuanbao-stock-readonly/observation.json`. If the ID cannot be uniquely verified or is inaccessible, record `unknown` and stop.

## Evidence and return

For an executed 565-19 run, retain under its unique run result path: run record (run/session ID, app version, visible model/mode, start/submit/end times and timezone, operator actions, unknown telemetry), task prompt and input SHA-256, UI evidence with no unrelated chat content, exact output filename/SHA-256, and any visible error/timeout/retry sequence. Do not claim a trace/token/request field that the GUI did not expose; mark it `unknown`. These are candidate results only; do not score locally or update a dashboard.

Do not upload answers, scorer, calibration files, other products' outputs, or old runs. Do not transfer results through a Connector or an external service. Leave new Mac evidence under the paths above; report exact paths and SHA-256 to the evaluation side, which will retrieve it over the existing pinned project SSH config into a new local incoming directory and verify hashes before scoring/archive.

Report per item: status, whether benchmark input was attached/submitted, product/version/model/mode, session ID, boundary evidence path and canary outcomes, run ID if any, output path/hash if any, and unknowns. Clearly separate readonly stock-session observation from benchmark runs. Never describe this AI-assisted evidence as human review.