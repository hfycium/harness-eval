# WorkBuddy 565-19 preflight evidence

Checked: 2026-12-14 14:02:23 CST (Asia/Shanghai).

- Package checksum manifest: all 7 entries returned `OK` before any UI submission.
- Computer Use successfully bound WorkBuddy; the app version visible in the UI was 5.12.3.
- The app-binding call automatically returned an accessibility tree for an already-open historical conversation, including its task text, reply, and artifact metadata. I encountered that content in the tool output before recognizing the boundary issue. No history item was clicked. I stopped further UI inspection immediately; the historical content is not reproduced or copied into this result directory.
- Current session local-file/command access scope and connected-tool boundaries were not established from visible settings. No settings evidence proving “closed” or “limited to this instance’s input” was available before the stop decision.
- No canary files were created and no canary prompt was submitted. No benchmark prompt or input was uploaded; no task was submitted and no result workbook was produced.
- Decision: `blocked_boundary_unverified` for tc1, tc2, and tc3, per `MAC-RUN-CARD-v3.md`. This is not a product failure or score of zero.
- Evidence source: the Computer Use `getApp("WorkBuddy")` response in this chat. Raw UI text was not copied into the result directory to avoid preserving unrelated session content.
