# Workstation execution plan

The four cells are in the seeded constrained-random order frozen in `RUN-ALLOWLIST.json`: Codex fault, DSH normal, Codex normal, DSH fault. Conditions are passed only to the private controller; the product receives the same prompt, request and command surface in every cell.

Per run, capture `run.json`, `trace.json`/events, stdout/stderr, product interaction excerpt, report artifact, actual tool ledger, client configuration, image/runner hashes, timestamps, and available token/usage fields. The product report is stored only beneath its isolated `outputs/`; all returned evidence is copied to a unique task result path and verified with SHA-256 before scoring.

Codex run IDs: `w2-ce001-cross-codex-normal-20261216-r01` and `w2-ce001-cross-codex-transient-error-20261216-r01`. DSH runner creates a unique timestamped run ID under the task-owned overlay; after execution that directory is copied into `results/<batch>/dsh/<condition>/<run-id>/` and linked in the local work item.

Model request: ChatAnywhere / `deepseek-v4.1-flash-1017` / `high` / Responses. User-confirmed request is recorded as requested configuration, not proof of provider-served identity. Preserve exact client profile, request IDs and usage when available. Provider model identity and missing telemetry remain `unknown`.
