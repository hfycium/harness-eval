# SpreadsheetBench 565-19 WorkBuddy local-adaptation candidate

- Batch: `spreadsheetbench-565-19-workbuddy-local-adaptation-candidate-20261214`.
- Status: `blocked_boundary_unverified` before any candidate submission.
- No tc1, tc2, or tc3 task prompt/input was uploaded; no product run/session was created; no result workbook was produced; no retry occurred.
- Block reason: WorkBuddy was bound while an existing historical conversation and output surfaces were already loaded, and the current session's local-file/command/tool access scope could not be proven closed or limited to the instance input. The operation card requires stopping when the scope remains unknown.
- Disclosure: `getApp("WorkBuddy")` automatically returned the old conversation's task text, reply, and artifact metadata in its accessibility tree. I encountered that content in the tool output before stopping; I did not click the history item or copy the content into the results. This was an unintended exposure while binding the app.
- No canary probe was run and no settings were changed. No score or product-failure label is assigned.
- Input and prompt SHA-256 values were validated from the package `SHA256SUMS.txt`; details are in each tc record.
- Redacted preflight evidence: `evidence/preflight.md`.
