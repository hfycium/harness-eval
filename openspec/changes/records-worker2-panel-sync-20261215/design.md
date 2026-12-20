# Design

## Sources

- `docs/2026-12-15-评分口径与交付裁定.md`
- `runs/review/2026-12-14-worker2-anomaly-review/handoff/panel-handoff.md`
- `runs/review/2026-12-14-primary-takeover/worker3-handoff-verification-2-20261215.md`
- `runs/review/2026-12-14-worker2-anomaly-review/58296-recalc/records/*.json`
- `runs/review/2026-12-14-worker2-anomaly-review/ooxml-delivery/normalized/*.json`

## 269-43 copy

The stale text sat in the later `workflowCatalog.spreadsheetbench['269-43'] = {...}` override
(lines 201–207), which replaced the corrected base entry. It now states 15/15 candidate
single-instance passes (`benchmark_score=null`) and lists the four limits (three prompt byte
versions, WorkBuddy run-id/time overlap, 元宝 mode/integrity, no discrimination), ending with
“只作候选探索，不形成正式任务级分或排名”. The 283-7 override below it was verified unchanged.

## Display-only fields

`workflow-data.js` appends a block after all existing overrides so it applies last:

- `entry.diagnostic = { kind:'normalized_copy_diagnostic', value, originalStatus, copySha256, normalizerSha256 }`
  on both 元宝 Excel entries (4/4 for 2026-12-05, 3/4 for 2026-12-13).
- `entry.score.historical = true` on stock DSH (2/8) and 豆包 (7/8) entries.
- `stockProducts.comparisonDisposition = 'not_ranked'`, `rankingNote`, `scoreSets`.
- `workflowCatalog.recalc58296 = { root, specs }` keyed by `product|instance`.

`records.js` consumes them:

- `localScore` ignores values that are status words (`未评分`, `未通过`) and historical scores;
  `historicalScore` and `diagnostic` become additive qualifiers.
- `applyWorker2RecalcRows()` runs after the Mac batch review and tags the four 58296 rows without
  changing their main status; it also appends the recalc record, README, review and ruling links.
- The stock 豆包 Mac-batch wrapper row is folded into the workflow row (same run, same artifact)
  via `duplicateOf`; links are merged and the wrapper is skipped in `renderRecords`.
- `statusQualifiers()` prints `规范化副本诊断 …（normalized_copy_diagnostic · 非正式分）`,
  `本地重算候选…（非官方 · 独立复核待完成）`, `历史本地分 …（过程记录 · 非官方）` and the 160-6
  `未自动回收：文件名合同不一致（非内容失败）` tag.

`records-data.js` carries `normalizedCopyDiagnostic` for 565-19 tc2 and the ruling sentence in
its reason; `data.js` updates 58296 `selectionNote/exclusionReason/promptStatus`, the 160-6
pilot-row reason and prompt detail, and adds the data-layer layout-check note to 493-18.

## Status meaning unchanged

58296 rows remain 未评分 (official score null); stock DSH/豆包 rows move from a misleading 失败 to
未评分 because their historical scores are process records and the CSV item is blocked, not failed.
Counts after the change: 230 rendered records (one folded duplicate wrapper), 通过 116, 失败 21,
未运行 35, 未评分 38.

## Rollback

Revert the changed `dashboard/` files and remove this change folder. No data migration.
