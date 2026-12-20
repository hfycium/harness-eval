Checked at: 2026-12-16T11:05:03+0800 (Asia/Shanghai).

## Frozen package checks

- Package: `mac-backlog-20261216-w2` (v2 only; no v1 opened).
- `SHA256SUMS.txt`: 15 entries, all `OK`.
- `TRANSFER-MANIFEST.json`: `file_count=16`; all 16 entries match on-disk size and SHA-256, including the SHA list.
- Case directories: exactly five (`565-19-tc1`, `565-19-tc2`, `565-19-tc3`, `tac-meeting-spreadsheet`, `tac-meeting-feedback`).
- Inputs: 3 SpreadsheetBench workbooks, 4 meeting-spreadsheet inputs (catalog + 3 workbooks), 1 meeting-feedback JSON.
- The results namespace had no preexisting files when checked. No source package files were modified.
- Host check: `204deiMac.local`; user `dlp--test`; execution root owner `dlp--test:staff`, mode `0700`.

## Computer Use availability

- The current tool inventory did not expose `mcp__cua_repl` or another general Computer Use control tool.
- `mcp__codex_app__capture_screen_context` was the only screen-context match; its tool contract restricts it to an active voice chat, which this task is not. It was not called.
- No product UI was opened or operated through another executor. Therefore version, model/mode, file/connection scope, attachment-scope controls, blank-session status, and canary outcomes are all `unknown`.
