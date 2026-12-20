# Mac backlog execution package — W1-MAC-BACKLOG-EXECUTION-01

State as checked on 2026-12-16. This is a new, input-only package for Mac Computer Use handoff; no product was launched while preparing it.

## Current evidence snapshot

- 565-19 WorkBuddy tc1–tc3: admitted and `run_authorized=true`, but the current work-item remains `blocked_boundary_unverified`. The prior Mac record says no task input was attached, no benchmark task was submitted, and no output exists. Each new session needs fresh boundary evidence. This is a local-adaptation candidate, not the official VBA task or a formal five-product result. The handoff conditionally authorizes this candidate only after the boundary gate.
- TheAgentCompany meeting spreadsheet and meeting feedback × WorkBuddy, Doubao Work, Yuanbao: all six work-items are `admitted` and dashboard-synced, but `run_authorized=false`; each is blocked before submission, with no output or score. This package includes only two synthetic inputs and exact prompts. Preflight evidence may be collected; benchmark submission remains prohibited until the authoritative work-item/allowlist changes.
- The three Mac SQLite cases already completed and scored; they are excluded and prohibited from rerun.
- Yuanbao session `0SmdzW07yR3`: historical record says submitted/incomplete. No newer local return was found and the current Mac filesystem contains no file named for this session. Only read-only UI observation is allowed; no message, retry, download, or score.
- Mac execution root `/Users/dlp--test/HarnessEval-Execution` exists, owner `dlp--test:staff`, mode `0700`; inbox/batches/workspaces/results/archive/quarantine are present and owner-only. Its results currently contain only the earlier synthetic transfer probe, not an artifact for these cases.
- Existing 565 transfer package checksum recheck: 7/7 OK. Existing TheAgentCompany package: 12/12 OK. No historical score/dashboard entry was changed.

## Contents

`cases/565-19-tc1..tc3/` each contains one input workbook and one exact task prompt. `cases/tac-meeting-spreadsheet/` contains `drive-catalog.csv` and its exact prompt. `cases/tac-meeting-feedback/` contains `meeting-chat.json` and its exact prompt. No answer, scorer, reference output, calibration data, historical product artifact, or credentials are present.

See `MAC-CODEX-PROMPT-20261216.md` for the copy/paste instructions, current runnable/blocked scope, UI boundary gates, per-run directories and output names, stop conditions, evidence requirements, and return contract.

## Source and integrity

- 565-19 files are exact copies from `runs/review/mac-workbuddy-565-19-transfer-20261214/`.
- Meeting-task files are exact copies from `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/product-inputs/`.
- `SHA256SUMS.txt` covers all payload files except the manifests themselves. `TRANSFER-MANIFEST.json` records path, size, and SHA-256 using the existing workspace manifest tool.