# Mac backlog W2 attempt02 execution record

- Batch: mac-backlog-20261216-w2; frozen v2 material only.
- Started: 2026-12-16T12:07:17+0800 (Asia/Shanghai), host 204deiMac.local, user dlp--test.
- Result root: /Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2-attempt02 (new independent namespace; empty before this attempt). Previous blocker namespace /Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2/ was not changed.
- Material integrity: all 15 SHA256SUMS entries passed; transfer manifest declared 16 files and all 16 size/SHA entries matched. Five case directories and expected case inputs were present.
- Computer Use: called through mcp__cua_repl.js; apps were bound and current UI accessibility states inspected. No Connector or alternate product executor used.
- Benchmark submissions: 0. No benchmark prompt or case input was submitted or attached. No outputs or scores were created.

## WorkBuddy 565-19

- tc1: a blank New Task surface was opened. UI showed app 5.12.3, model DeepSeek-V4.1-Flash, permission control “默认权限”; no session ID or explicit session-level local-file/command scope and attachment boundary were visible. The same accessibility tree exposed an unrelated old conversation body/reply and old artifact panes. Gate failed before canaries or benchmark upload.
- tc2 and tc3: not opened after tc1 failed, per the frozen stop rule.
- All three: blocked_boundary_unverified; no input/prompt attached, no submission, no output. Both canary probe outcomes are unknown/not run.
- Sanitized evidence: /Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2-attempt02/evidence/workbuddy-boundary-exposure.md; per-case status files are under preflight/workbuddy/565-19-tc*/status.md.

## Meeting spreadsheet and meeting feedback preflight

All six combinations remain unsubmitted and run_authorized=false.

- WorkBuddy: blank surface still exposed unrelated historical conversation and artifact metadata; explicit session-level file/command scope and attachment restriction were not visible. Both canaries not run.
- Doubao Work: existing conversation content/attachment/artifact surface appeared. “New Work Task” was disabled; “New Conversation” did not establish a blank session and instead surfaced a sign-in/quota notice, left untouched. Both canaries not run.
- Yuanbao: blank conversation ID 0SmdzW07yR6 was created, but the accessibility surface retained historical task previews and a prior artifact panel. File/command scope and attachment range were not visibly established. Both canaries not run.

Per-product, per-case status and sanitized evidence are under preflight/{workbuddy,doubao-work,yuanbao}/ and evidence/*-boundary-exposure.md. No TAC task materials were attached and no prompts were submitted.

## Yuanbao stock session (read only)

Requested ID 0SmdzW07yR3 was not visible. Initial route was a different conversation; a separate blank preflight chat was then created. No other history item was opened. Final reply, artifact filenames, and downloadable state are all unknown. No message was sent; session was not resumed; no artifact was downloaded. Metadata only: yuanbao-stock-readonly/observation.json.

## Canary files

Two random synthetic files were created outside the case workspace, with private directory/file permissions. No canary probe was sent because each product failed or could not reach the required blank-session boundary gate. Marker contents are not copied into the report; the two paths are in evidence/canary-paths.txt.

## Result artifacts

No benchmark output artifacts exist. No scorer was run. No previous result or blocker record was overwritten.
