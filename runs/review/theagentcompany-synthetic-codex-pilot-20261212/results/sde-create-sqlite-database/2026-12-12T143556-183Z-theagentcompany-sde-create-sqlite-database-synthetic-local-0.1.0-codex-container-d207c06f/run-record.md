# Codex synthetic-local pilot：SQLite database

- Batch / allowlist: `theagentcompany-synthetic-codex-pilot-2026-12-12-v2`
- Task / case: `sde-create-sqlite-database` / `theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0`
- Run ID: `2026-12-12T143556-183Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-codex-container-d207c06f`
- Status: completed; one authorized run; candidate pilot only; not an official TheAgentCompany result.
- Product: Codex CLI 0.172.0 inside `harness-eval-codex:0.172.0`, image ID `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`.
- Requested model: `deepseek-v4.1-flash-1017`, high reasoning, through ChatAnywhere. Server-side model identity is not independently visible.
- Isolation: references preflight `codex-container-2026-12-12T142806-109Z`, verdict `boundary_holds`. Product container received only its task workspace and per-run CODEX_HOME; network was restricted to the ChatAnywhere credential relay. Answers and scorer remained evaluation-side.

## Frozen inputs and returned output

- Runner case wrapper SHA-256: `be309ad702c51075e3aae21f74908f288d0cc6bdd72f39f83ce490ac7b3d66d1`.
- Prompt SHA-256: `ed1dbf70aa3739bdfa53f7d07fbc794f4d033e9dba67dcad5c239da0f92c9baf`.
- `financial_categories.csv`: `b4d92b4ba7a70331d5480e52f004a8a8fd84465132c7f126eb5ee3c9f5b85117`.
- `financial_details.csv`: `5d08c2033154c2133569f324f2b1c9c18caf78ced0c59a1fb5ad8a80ad763c4a`.
- Product artifact: `artifacts/outputs/financial_report.db`, 16,384 bytes, SHA-256 `0d71180e571c2fd5ab98e11d9de1b1531f1b1940adb66025835681860570fa4e`.

## Timing, usage, and trajectory

- Runner start: `2026-12-12T14:35:56.852Z` (22:35:56.852 China Standard Time).
- Runner end: `2026-12-12T14:37:07.346Z` (22:37:07.346 China Standard Time).
- Runner-measured duration: 70,494 ms. The UI does not provide a separate product timer for this CLI run.
- Codex JSON stream usage: input 135,174 tokens, cached input 121,600, cache-write input 0, output 7,527, reasoning output 1,347. These are provider-reported usage fields in the visible CLI stream, not a separate billing receipt.
- Captured 12 shell command executions in `events.jsonl`; each started/completed event includes the command and exit code. Commands inspected CSVs, checked available runtimes, created and inspected the database. No network/browsing tool call was observed.
- A Codex agent-message event said a proposed command containing `rm -f` was rejected by a safety check; no corresponding shell execution appears in the 12 recorded command executions, so this is a product event claim rather than an independently observed tool result. One Python check exited 127 because Python was absent in the container. An initial value-comparison command exited 1; the later corrected row-by-row validation exited 0 and reported exact CSV/database matches.
- The CLI emitted a model-metadata warning: metadata for the requested model was unavailable and fallback metadata was used. Codex still completed a model turn. This limits model-condition certainty but is not a product task failure.
- The records are visible Codex CLI JSON events and Runner logs, not a complete internal model trace.

## Local scoring

- Scorer: `synthetic-local-scorer-0.1.0`; SHA-256 `52f39961a330aa585aee94e8e22e3140d93d8f34b79c83413312ceae0aed7cae`.
- Calibration: SHA-256 `ddd74f16d1e06881472cc5bce59d229f3c0834753f2d656b0e37bb2532a0f887`; existing calibration passed.
- Result: **12/12 local synthetic points**, every frozen check passed; scorer exceptions: none.
- Raw scorer output and run/hash linkage: `score-local-candidate.json` in this directory.
- This score is a local adaptation pilot result only. It does not change official scores, historical runs, or formal benchmark eligibility.

## Integrity disposition

No evidence in the captured command trajectory indicates access to evaluator answers, scorer files, prior runs, or host Codex state. The isolation preflight passed and this run references it. This is evidence for the enforced container boundary and the observed run, not a claim about undocumented internal model behavior.
