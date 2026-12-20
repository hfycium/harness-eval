# Mac operation card — pending S4

Do not submit product prompts during this round. This card is a ready-to-use S4/S5 handoff contract for **WorkBuddy, Doubao Work, and Yuanbao** only after fresh-session boundary and separate run authorization pass. Use Computer Use through Mac Codex; no Connector substitute.

## Package and isolation

Transfer only one arm directory at a time from `product-package/control/` or `product-package/target-revision/` to a new batch/case/run directory under `/Users/dlp--test/HarnessEval-Execution/batches/common-agent-goal-revision-20261216-01/<product>/<arm>/<run-id>/package/`. Use matching private execution workspace under `.../workspaces/<product>/<arm>/<run-id>/`, evidence under `.../results/<batch>/<product>/<arm>/<run-id>/evidence/`, and return to a new local incoming directory. Never transfer `eval-private/`, scorer, reference, calibration, or the opposite arm. Do not overwrite a prior attempt.

Before any attachment, independently verify the transferred `SHA256SUMS.txt` and `TRANSFER-MANIFEST.json` with the pinned project SSH/manifest tools. The only product input is that arm's `orders.csv`; paste exactly its `prompts/turn-1.md`, `turn-2.md`, and `turn-3.md` as three separate messages in the **same fresh session**. Do not pre-send later turns.

## Stop gate

Record visible product/app version, visible model and mode, session/run ID, permission and file/command scope, attachment list and whether unrelated history/artifact panes are exposed. If blank-session status, file boundary, command boundary, or canary rejection is unknown, stop before input attachment. A canary may be run only in an explicitly authorized isolated S4 probe. Unknown is not a boundary pass or a product violation.

## Evidence and return

For each turn record timestamp and exact prompt SHA-256. If intermediate output is observable, preserve its copy and SHA-256 as `evidence/turn-1.csv` and `evidence/turn-2.csv`; if unavailable, record `unknown` and do not infer it. Save only the final artifact as `outputs/final_orders.csv`, plus sanitized run record and product-visible tool evidence. Record failures, timeouts, retries, and human interventions as observed. Hash every returned file, create a return manifest, and collect to a new incoming directory for local verification. Do not create a product score at the endpoint.
