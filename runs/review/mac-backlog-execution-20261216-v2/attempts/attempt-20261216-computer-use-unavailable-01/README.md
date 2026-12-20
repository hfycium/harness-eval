# Mac backlog attempt 01 — blocked before UI

- Task: W1-MAC-BACKLOG-EXECUTION-01
- Attempt: `attempt-20261216-computer-use-unavailable-01`
- Direct blocker: the current Mac execution session had no eligible Computer Use UI control. The restricted voice-chat screen-context tool was not applicable and was not called.
- Benchmark submissions: 0. No product UI opened; no input attached; no canary run; no product run, artifact or score created.
- Product access boundary: remains unknown / unverified. This attempt does not show isolation passed or failed and does not establish a product violation.
- Yuanbao `0SmdzW07yR3`: remains unknown; it was not opened.
- Frozen input package: `/Users/dlp--test/HarnessEval-Execution/batches/mac-backlog-20261216-w2/`; unchanged and retained.
- Returned materials: `/Users/dlp--test/HarnessEval-Execution/results/mac-backlog-20261216-w2/`; 12/12 files verified in a separate local incoming directory.

## Resume rule

Do not reuse this attempt directory or write into the returned result root. When a supported Computer Use interface is available, create a fresh attempt ID (for example `attempt-<UTC timestamp>-<random suffix>`) under `workspaces/mac-backlog-20261216-w2/attempts/<attempt-id>/` and a matching separate `results/mac-backlog-20261216-w2/attempts/<attempt-id>/`. Reuse the frozen `batches/mac-backlog-20261216-w2/` inputs by hash. First perform the read-only Yuanbao observation and per-session boundary/canary preflight; maintain TAC `run_authorized=false` until the authoritative allowlist changes. Do not create a product run record until a product task is actually submitted.