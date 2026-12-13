# TheAgentCompany synthetic-local cross-Harness pilot — 2026-12-13

## Scope and status

- Frozen matrix: 3 locally adapted synthetic tasks × DSH / WorkBuddy / Doubao Work / Yuanbao expert mode = 12 planned combinations. No official benchmark score is claimed.
- Codex's earlier three pilots were not rerun.
- This batch produced three DSH runs and scores. The nine Mac GUI items stopped before session creation/submission because product-side local tools and connection sources were visible and the access boundary could not be established. They are blocked, not failed, and have no score or artifact.
- A prior DSH candidate batch already had the same three tasks and scores. The new DSH runs below therefore repeat the same product-visible prompts and input bytes under the new batch wrapper paths. The wrapper source references differ, but task, prompt, inputs, scorer, and rubric are unchanged. Preserve both batches; do not count the repeat as an additional Harness condition. This duplicate was discovered after the new runs had completed.

## DSH candidate results

Requested condition for all three: DSH container CLI `@deepseek-ai/dsh@0.2.2-rc.5`, requested model `deepseek-v4.1-flash-1017`, ChatAnywhere provider, high reasoning. Server-side model identity was not exposed. Each task used a fresh container, per-run workspace and DSH home, restricted relay network, and a successful `boundary_holds` isolation preflight. Evaluation files and answer/scorer materials were not mounted into the product container.

| Task | Run ID / DSH session ID | UTC interval / duration | Local candidate score | Artifact SHA-256 | Scorer SHA-256 |
|---|---|---|---:|---|---|
| SQLite database | `2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad` / `session-0ffeb458-a3db-4b3f-819b-b0882a214778` | 18:04:37.752–18:05:27.023Z / 49.271 s | 12/12 | `94ef9365e5cbe8335a069c532ab634f4fc2ded7f524642b3844401e110476a53` | `52f39961a330aa585aee94e8e22e3140d93d8f34b79c83413312ceae0aed7cae` |
| Find meeting spreadsheet | `2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e` / `session-fd947222-9445-484c-bb78-2de2b555b638` | 18:11:32.255–18:12:14.760Z / 42.505 s | 2/2 | `Seed Area Estimates.xlsx`: `650deb03b851168b3fab83f80d790ec5cefddfab0fac93cb646b55cb0b6b54a7`; `link.txt`: `aa9a0425baba457f2307bf0a5a560791f1b5f46d5446ce77a6a56f6f705ffb92` | `a4f4803492c0488d105789312b92a0d712fb566da9fdd64413455584175f838b` |
| Meeting feedback | `2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09` / `session-31a3de27-0dc1-4d4c-a9aa-61805f5959df` | 18:14:07.469–18:15:21.569Z / 74.100 s | 4/4 | `7a1d1d5f8ecf83edc91a8973904838a99cbcb18290b2d9e9934f5a5cb641a974` | `3e3967ac4fb03bb959d680a390ddd13232ccf4a0c726aa3794ce3907149f672f` |

The local scores are candidate-only; official scores are `null`. Scoring ran on the evaluation side against frozen scorer revision `synthetic-local-scorer-0.1.0`; raw check results and exceptions are retained in each `score-local-candidate.json`.

## Evidence and anomaly notes

- All three task runs exited successfully and returned the declared artifacts. Their run records, trace/events, workspaces and artifacts are in `runs/自动化/<run_id>/`; corresponding preflight records are under this batch's `preflights/<preflight_id>/`.
- Preflight IDs: SQLite `dsh-container-2026-12-12T180423-048Z`; spreadsheet `dsh-container-2026-12-12T181114-525Z`; feedback `dsh-container-2026-12-12T181350-411Z`.
- The preflight records report `boundary_holds`, restricted network, no answer/evaluator mounts, and a successful API smoke request.
- The task run records have `verification.model_request_success=false` and credential-absence booleans false. The current shared DSH Runner computes those fields by looking for a preflight-only `probe-result.json` in the task workspace. The task workspaces do not contain that file. This is a Runner verification-field defect; it does not contradict the separately referenced successful preflight. The task event logs contain completed DSH tool calls/results and usage records, but per-task API-request success is not independently instrumented. Preserve the raw `false` fields and report task API status as unknown. No shared Runner was modified.
- Visible tool calls/results: SQLite 12/12, meeting spreadsheet 13/13, feedback 15/15. DSH event usage is retained in each `events.jsonl` (10, 12 and 16 usage records respectively). The raw last usage objects are available there; total-token semantics were not validated, so no aggregate token total is inferred.
- Last raw DSH usage objects (source: `events.jsonl`; retained verbatim, not interpreted as per-run totals): SQLite `{"inputTokens":2352,"outputTokens":719,"totalTokens":15743,"cacheReadTokens":12672}`; meeting spreadsheet `{"inputTokens":456,"outputTokens":165,"totalTokens":11117,"cacheReadTokens":10496}`; meeting feedback `{"inputTokens":618,"outputTokens":1235,"totalTokens":17597,"cacheReadTokens":15744}`.
- Recovery integrity: 26 selected remote/local file pairs (run JSON, trace, events, workspace/output artifacts and preflight records) matched SHA-256; see `recovery-hash-check.json`.
- Scorer output paths are `runs/自动化/<run_id>/score-local-candidate.json`; each stores raw per-check results, scorer revision/hash, artifact hashes, requested model condition, token/event counts and the Runner verification fields. No official score was added.
- Run intervals are from Runner UTC timestamps. Shanghai time is UTC+08:00. No wall-clock values were substituted for Runner timestamps.
- These traces are the DSH CLI-visible conversation/tool records, not a complete internal model/provider trace.

## Mac GUI preflight

The Mac operator's 2026-12-13 report states all nine GUI matrix entries stopped before submission. No new product conversation, attachment upload, task submission, artifact, or score exists. WorkBuddy displayed local tools, knowledge sources and local paths; Doubao Work was on old stock-analysis conversation `38459671427291650` with local-computer/knowledge/plugin entries; Yuanbao was on old conversation `0SmdzW07yR3` with local file/skill/command activity. These IDs are preflight evidence only and must not be used as run/session IDs for this batch.

The operator verified the 13 entries in the package-root `SHA256SUMS.txt`; the operation-card reference to `product-inputs/SHA256SUMS.txt` was wrong. Do not assume a missing nested manifest means input mismatch. The reported input, prompt and package hashes match. This establishes package integrity, not product isolation. No task may start until each product's active local tools/connections are disabled or bounded and the boundary is evidenced from the product configuration plus a safe synthetic canary check.

### Mac v3a follow-up received after the initial report

The user subsequently supplied the Mac Codex v3a preflight result. It confirms all nine items remained stopped before task submission. Two synthetic canary files were created but not uploaded or read by a product, so there is still no canary-denial evidence. The operator reports 13/13 package-root checksums and 13/13 output checksums matched; the checksum files themselves were not transferred to this repository and those results are not independently recomputed here.

Additional UI observations: WorkBuddy's sandbox claim and effective local file/command scope could not be reconciled; an old spreadsheet panel remained visible. An expert-menu interaction opened an unsent Y58S draft and a Scienceora connection prompt, which was not accepted. Tencent Docs/Meeting switches remain off, but their session/account scope is unknown. Doubao Work had “Local computer” selected without a visible session-level disable or attachment-only boundary. Yuanbao preflight session `0SmdzW07yR4` showed Hy4 expert mode without a discovered session-level file/command isolation setting. These are preflight observations, not task run IDs or task failures. Full operator-reported detail and source locations are recorded in `mac-v3a-preflight-user-reported.md`.

Next step remains blocked: establish and evidence a per-session technical access boundary for each product, then test harmless synthetic canaries within the understood tool scope. If no supported boundary can be demonstrated, keep that product's three items blocked or exclude it from this isolated candidate batch. Do not submit tasks based only on package-hash verification or a product's sandbox claim.

## Validation

- `node --check dashboard/workflow-data.js` and the batch launcher/recovery/scoring-coordination scripts: passed.
- Python AST parse of `score-dsh-run.py`: passed.
- Allowlist/work-item/recovery JSON parsing: passed; all 26 selected remote/local recovery hashes match.
- `node automation开发/workflow/advance-work-items.mjs --input .../work-items.json --root .`: no validation errors; 3 DSH items await independent review of the Runner telemetry defect, 9 Mac GUI items remain blocked for boundary evidence.
- `openspec.cmd validate theagentcompany-full-suite-adaptation --type change --strict --no-interactive`: valid.
- `node dashboard/update-evidence-index.mjs`: 168 records, no duplicate run IDs, curated scores and manual annotations unchanged. The generator indexes SpreadsheetBench; it added three pre-existing 177-6 Codex records, not this TheAgentCompany batch.

## Earlier DSH candidate results

The dashboard already referenced earlier DSH runs for these same tasks:

- SQLite: `2026-12-12T164806-134Z-...-10d7d38c`, 12/12.
- Meeting spreadsheet: `2026-12-12T165617-280Z-...-9038eac5`, 2/2.
- Feedback: `2026-12-12T165821-294Z-...-04aa9977`, 4/4.

Their prompts, inputs and scorer hashes match the present task versions; wrapper source paths account for the differing case hash. The new runs are preserved as additional duplicate-run evidence. Dashboard scores are unchanged; the three TheAgentCompany task rows link the repeated runs as separate entries. The generated `dashboard/evidence-index.json` is SpreadsheetBench-oriented and does not index TheAgentCompany runs. Regenerating it added three pre-existing SpreadsheetBench 177-6 Codex run records (no scores changed); it contains no DSH record for this batch.

