# DSH cross-harness 候选批次汇总核对

状态：待主对话验收。核对范围：TheAgentCompany synthetic-local 0.1.0 的 2026-12-12 DSH 三个重复候选运行；未启动产品、未重跑、未改原始评分或汇总文件。

## 核对结论

当前归档的逐例数据一致证明三项 DSH 运行已完成并产生候选评分：SQLite 12/12、会议表格 2/2、会议反馈 4/4。每项各有唯一 current run ID，并关联 run.json、trace/events、评分 JSON 和返回产物；prompt/input/scorer 内容与此前同题候选批次一致，因此属于同条件重复 attempt，不构成新 Harness 条件或新增比较权重。官方 benchmark score 均为 null。

现存 `FINAL-RESULTS.md` 明确写了“三个 DSH runs and scores”，且列出三条 current run、session、产物和 scorer 哈希；`work-items.json` 的三项 DSH 记录也标记 `completed / valid / scored / submitted`，current_effective_run_id 指向下表运行。未在当前批次归档文件中找到字面“无候选提交”原文。该说法只在后续行动清单、独立回顾和接管 README 被引用为先前汇总矛盾，表明当前 FINAL-RESULTS 已是与逐例记录相符的版本；其历史误文来源文件/版本未能从现存证据恢复，不伪造来源或改写历史。

| 任务 | 当前 run ID | session ID | 当前分 | artifact SHA-256 | scorer SHA-256 |
|---|---|---|---:|---|---|
| SQLite database | `2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad` | `session-0ffeb458-a3db-4b3f-819b-b0882a214778` | 12/12 | `94ef9365e5cbe8335a069c532ab634f4fc2ded7f524642b3844401e110476a53` | `52f39961a330aa585aee94e8e22e3140d93d8f34b79c83413312ceae0aed7cae` |
| Meeting spreadsheet | `2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e` | `session-fd947222-9445-484c-bb78-2de2b555b638` | 2/2 | `650deb03b851168b3fab83f80d790ec5cefddfab0fac93cb646b55cb0b6b54a7` (`Seed Area Estimates.xlsx`); link SHA recorded in FINAL-RESULTS | `a4f4803492c0488d105789312b92a0d712fb566da9fdd64413455584175f838b` |
| Meeting feedback | `2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09` | `session-31a3de27-0dc1-4d4c-a9aa-61805f5959df` | 4/4 | `7a1d1d5f8ecf83edc91a8973904838a99cbcb18290b2d9e9934f5a5cb641a974` | `3e3967ac4fb03bb959d680a390ddd13232ccf4a0c726aa3794ce3907149f672f` |

## API / telemetry status

Task-level API-request success remains **unknown**. All three run.json files contain raw `verification.model_request_success=false` and credential booleans `false`; the shared Runner was checking a preflight-only `probe-result.json` absent from task workspaces. The separate preflight records show a successful API smoke request and boundary preflight; tool events exist, but they do not independently prove task-level API success or server model identity. Preserve these raw fields and do not promote the API status to success or failure. This telemetry discrepancy does not invalidate the product-visible artifact content score.

## Evidence

- `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/FINAL-RESULTS.md` — batch scope, three runs, scores and hashes.
- `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/work-items.json` — three unique effective run IDs, current status, repeated historical attempts.
- `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/dsh-run-allowlist-v2.json` — frozen three-task DSH allowlist and scorer/input/prompt hashes.
- `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/recovery-hash-check.json` — 26/26 recovered file hash checks match.
- `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/dsh-independent-review-20261213.md` — independent content review and telemetry limitation.
- Each run folder under `runs/自动化/<run_id>/` — run.json, trace.json, events.jsonl, score-local-candidate.json and artifact(s); preflight evidence is linked from the batch work-items.
- Stale conflict references: `runs/review/2026-12-14-primary-takeover/README.md`, `runs/review/2026-12-13-评测记录缺项与跨批冲突行动清单.md`, `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/mac-sqlite-scoring-review.md`.

## Recommendation to primary

Accept the three unique DSH run/artifact/score associations and the existing candidate scores as local-only records; keep official scores null, repeated-run weighting at zero, and task-level API status unknown. Mark the contradiction as reconciled for the current authoritative snapshot, with the historical source of the old “no candidate submission” sentence unresolved. No additional score, run, or dashboard mutation is justified by the present evidence.
