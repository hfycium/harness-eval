# W1-MAC-BACKLOG-EXECUTION-01 — current-state check and handoff

As of 2026-12-16 Asia/Shanghai. No product task was started in this maintenance run. No Connector was used. No historical score, original artifact, dashboard, ACL or product setting was changed.

## Current source-of-truth status

- `runs/review/mac-workbuddy-565-19-blocked-20261214/work-items.json`: tc1–tc3 are `admitted`, `run_authorized=true`, `run_status=blocked`, `scoring_status=not_applicable`, dashboard `synced`. Their remaining gate is a fresh session-level boundary proof for each new session. The existing Mac record says no benchmark attachment/submission and no output. The candidate is the user-approved local adaptation, not the original VBA task.
- `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/work-items.json`: the six meeting-spreadsheet/feedback items (three products per task) are all `admitted`, `run_authorized=false`, blocked, unscored, artifact `not_expected`, dashboard `synced`. They remain non-runnable until the authoritative work-item and allowlist change. The three Mac SQLite tasks are completed/scored/synced and excluded from any new run.
- `dashboard/data.js` and `dashboard/records-data.js` continue to show 565-19 WorkBuddy as blocked and Yuanbao 565-19 as existing outputs/scores; no missing score was found for the target WorkBuddy items. Existing Yuanbao files under `mac-yuanbao-pending-matrix-return-20261211-01/` and score records under `mac-yuanbao-pending-matrix-scores-20261211/` were not altered or rescored.
- Stock-analysis Yuanbao `0SmdzW07yR3` remains historical submitted/incomplete with a batch-attribution conflict. No newer local return was found. A remote filename search was rejected by zsh `nomatch`, so remote file presence is unknown. Its only permitted next action is a read-only observation of that exact session; no message, retry, download or score.
- Search of current review work-items found no additional admitted-but-unrun Mac instances beyond the listed 565-19 and six TAC items. Existing SQLite Mac runs are already complete and scored.

## Actual Mac inspection and no-result findings

Connected through `runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/ssh-config-mac` with pinned host checking to `204deiMac.local` as `dlp--test`. The fixed root `/Users/dlp--test/HarnessEval-Execution` is owned by `dlp--test:staff`, mode `0700`; all six contract directories exist and are mode `0700`.

Rechecked the existing 565 input package at `~/HarnessEval-Manual-Candidates-20261214/spreadsheetbench-565-19-workbuddy-candidate-v2`: 7/7 checksums match. Its targeted result tree contains only prior preflight/run-record files; no output workbook is present. Rechecked the existing TheAgentCompany package: 12/12 checksums match. All six target product/task result directories are absent. The shared fixed-root results tree contains only the earlier synthetic transfer probe for this scope; it contains no target product artifact. No available target artifact was left unscored. Correction: the package README also says the Mac root has no file named for the Yuanbao session; that remote filename absence was not established because zsh rejected the wildcard search. Treat remote file presence as unknown; the direct Mac prompt requests a read-only UI observation and does not rely on this filesystem claim.

### Blocker classification

- **WorkBuddy 565-19**: the previous app-binding accessibility response surfaced fields from an already-open historical conversation to the operator before any benchmark input was uploaded. Session-local-file/command/connection scope was not established; the two canary probes were not executed. This is a history-surface and configuration-observability blocker. It does not prove the product read a benchmark file, exfiltrated data, or cheated. The next session must be blank, scope-limited with visible evidence, and pass both unuploaded canary-denial checks. The new task conditionally authorizes the three local-adaptation runs only after each case passes its own gate.
- **Doubao Work**: the earlier preflight showed a local-computer option selected and did not establish a session-level restriction; no canary probe was executed. This is configuration-unobservable/probe-missing, not an observed file-access violation. Task submission remains prohibited because `run_authorized=false`.
- **Yuanbao meeting tasks**: the earlier preflight showed file/skill/command affordances but no verifiable session-level restriction; no canary probe was executed. This is configuration-unobservable/probe-missing, not confirmed misuse. Task submission remains prohibited because `run_authorized=false`.
- No evidence establishes that a product client interface is unsupported; that possibility remains `unknown` until the Mac operator inspects supported session controls. Do not label it an interface defect without evidence. An unverified boundary is not a pass and is not itself proof of cheating.

## New frozen Mac package, transferred and verified

Use only v2; v1 is preserved and superseded because it lacked the three catalog-referenced meeting-spreadsheet workbook inputs and its CRLF checksum-list paths were rejected by Mac `shasum`. No existing Mac batch was overwritten.

- Local package: `runs/review/mac-backlog-execution-20261216-v2/`.
- Mac batch: `/Users/dlp--test/HarnessEval-Execution/batches/mac-backlog-20261216-w2/`.
- Upload staging ID: `w1-mac-backlog-20261216-v2`, promoted only after hash verification.
- Contents: three 565-19 workbooks with exact per-instance task prompts; meeting spreadsheet CSV plus all three catalog-referenced synthetic XLSX files at the original relative paths; meeting chat JSON plus its exact prompt; README and copy/paste Mac Codex handoff. No answers, scorer, calibration, old output, credential or historical product artifact.
- Local workspace-manifest check: 16/16 entries verified. SHA list: 15 files. Mac: all 15 listed files `OK`; transfer manifest SHA-256 `96237f50a7b01c1d96b857941f01c3b056dfd24f004f7f35a50791508cf0a2d2`; prompt SHA-256 `d0ad2a88f0be1318f5f45c44b2b1a2efb12fdeadba4c39d6c3bebf071a47297e`; final directory owner-only `0700`.
- Direct copy/paste prompt: `runs/review/mac-backlog-execution-20261216-v2/MAC-CODEX-PROMPT-20261216.md`. It gives exact paths, verification commands, the 565 conditional permission, six non-authorized TAC tasks, read-only Yuanbao session handling, per-case file/prompt mapping, fresh-session Computer Use and canary gates, independent run/output paths, evidence schema, stop rules, and evaluation-side return contract.
- The earlier v1 Mac transfer remains immutable at `/Users/dlp--test/HarnessEval-Execution/batches/mac-backlog-20261216-w1/`; do not execute it. It lacks the three referenced workbook candidates and has a CRLF checksum-list defect. v2 is the complete package.

## DSH Runner readiness for other Workers

Rechecked on the workstation using the existing project SSH config. Independent Runner path: `/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/dsh-container-baseline-20261215/automation开发/isolation/run-dsh-container.mjs`; SHA-256 `47dd1b3b3b50c87c2d69a1687184deb6b2eb6d1fa74cc72343722a1082396bbb`. Node syntax check passed; DSH tri-state self-tests passed 3/3. Image ID/digest is `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`; `dsh --version` in `--network none` returned `0.2.2-rc.5`. Isolated profile seed exists, empty, mode `0700`. Existing protected credential file mode is `0600`; its value was not read. No DSH task or model call was launched.

Other Workers can use the runner only under the existing allowlist, with a unique case/run workspace and the documented key loader environment interface. Do not copy credentials. The approved model patch, input path contract, and exact runner command are in `runs/review/work-items/execution-baseline-20261215.md` and `runs/review/work-items/execution-environment-baseline-20261215.json`.

## Remaining actions / owners

1. User manually gives the v2 prompt to Mac Codex. The only permitted stock-analysis operation is read-only observation of `0SmdzW07yR3`.
2. Mac Codex collects fresh per-session settings/canary evidence. It may run only 565-19 WorkBuddy tc1–tc3 after each case gate passes; each remains a local-adaptation candidate. Any failed/unknown gate stops that case and subsequent cases pending review.
3. The six TAC meeting items remain prohibited from task submission until their work-items and allowlist explicitly grant `run_authorized=true`; passing a canary alone does not grant task authorization.
4. Mac operator reports returned paths and hashes. Worker1 then fetches into a new local incoming directory using pinned SSH, verifies, scores only if eligible, and updates records/dashboard. No such returned artifact exists yet.
5. Windows management-root ACL remains in its existing administrator-pending state; this task did not retry it.

## OpenSpec

Work followed existing `mac-boundary-blocked-collection-20261214` and workspace transfer contracts; no new OpenSpec change or SOP rule was needed. A dated task entry records this fresh state and package evidence.
## 2026-12-16 Mac return and tool-blocked attempt

Mac return path: `/Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2/`. Retrieved to `runs/review/mac-backlog-execution-20261216-v2/returned-incoming-20261216/mac-backlog-20261216-w2/`. `SHA256SUMS.txt` SHA-256 is `5a5c6ada76d01ed0b5477bd6eefb26b40541a5494b57b5fdf4383fccef0a6079`, matching the supplied value. All 12 listed files match; 13 physical files are present including the manifest. Mac reports submitted count 0, no product UI opened, no input attached, no canaries run, no product run, artifact, or score. Yuanbao session status is unknown and the session was not opened.

Direct blocker for this attempt is the lack of an eligible Computer Use UI interface in the current Mac execution session. The eligibility-restricted screen-context tool was not called. This is separate from the product access boundary, which remains unknown / unverified for every product; the canary probes were not executed. It is not evidence that isolation failed or that a product violated a boundary.

Created a separate attempt note at `attempts/attempt-20261216-computer-use-unavailable-01/README.md`; SHA-256 `7559c3e57c900d64a29e0a97c0f4e3f44af1cfc444f80dbe1582b746f625dffe`, verified on Mac at `/Users/dlp--test/HarnessEval-Execution/workspaces/mac-backlog-20261216-w2/attempts/attempt-20261216-computer-use-unavailable-01/README.md`. Future work must create a fresh `attempt-<UTC>-<random>` under separate `workspaces/.../attempts/` and `results/.../attempts/` paths while reusing the frozen batch by hash. The original v2 package and returned files remain intact.
## Attempt02 returned evidence update (2026-12-16)

Attempt01's Computer Use unavailability remains as a historical attempt fact. In attempt02, Computer Use was restored and the product UIs were inspected. The Mac return contains 16 SHA256SUMS entries; local verification passed 16/16 (17 physical files including the checksum manifest), and `submitted_tasks=0`. WorkBuddy and Yuanbao surfaces exposed historical content, but whether the product read that content is unknown. Canary probes were not executed. Doubao Work could not establish a blank session because New Work Task was disabled and New Conversation surfaced a sign-in/quota notice. Yuanbao stock session `0SmdzW07yR3` was not located; no wrong history was opened and no message was sent. Boundary remains unverified; no product failure or cheating is inferred. No product run or score was created.

Evidence: [attempt02 run record](../mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02/run-record.md), [16-entry local hash verification](../mac-backlog-execution-20261216-v2/returned-incoming-attempt02/verification.txt), and [attempt02 product observations](../mac-backlog-execution-20261216-v2/returned-incoming-attempt02/mac-backlog-20261216-w2-attempt02/evidence/).
