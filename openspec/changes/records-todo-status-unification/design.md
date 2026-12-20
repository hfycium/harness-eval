# Design

## Verified starting state (2026-12-14, Edge headless, 1440×1000)

- `dashboard/records.js` derived the summary pill through `compactState()`, a chain of text
  regexes over `state`+`result`+`reason`. 231 records produced 30 distinct pill wordings
  (`官方单例通过 · 候选`, `本地 0 / 6`, `历史通过 · 当前题目已排除`, `原件产物阻塞`, …), so the
  four main statuses were not comparable and 失败 was one variant among many.
- `269-43` 元宝 tc1–tc3 official single-instance passes had `result`/`state` text but no
  `rawScore`, so a scored run rendered as 未评分.
- `renderTaskMatrix()` keyed non-SpreadsheetBench rows by `batch`. Each product batch became its
  own row, so `Excel 内容与格式编辑` rendered 6 rows × 5 columns with 23 empty cells and
  `从云盘查找会议表格` 12/15 empty.
- The 元宝 stock-analysis row was pushed without `taskId`, creating a second group with the same
  task title and leaving the product unlinked inside the real task.
- Placeholder “run ids” (`无`, `无（当前版本未提交）`, `产品原生 run_id 未记录`) repeated inside a
  cell, which read as duplicated runs.
- `dashboard/evidence.html` decoded with `TextDecoder('utf-8',{fatal:true})`, so a file whose
  Chinese had been replaced by `?` still rendered as a wall of question marks with no notice.
  Two linked files are affected (`MAC-RUN-CARD.md`, `README.md` under
  `runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/`).
- The todo view rendered `data.collaboration` and actionable `data.evaluation` rows as one flat
  list, printed `[object Object]` for task evidence, and never rendered `data.conflicts`.

## Status model

```
primaryStatus(row):
  1. integrity adjustment with a raw score      → reported 0 ? 失败 : 通过/失败
  2. localScore x/y                              → x>=y ? 通过 : 失败
  3. rawScore passed/failed                      → 通过 / 失败
  4. submitted_unknown / artifact_blocked /
     ambiguous_excluded                          → 未评分
  5. state matches 未运行|未提交|未创建|未尝试|预检阻塞|凭据阻塞|
     not run|excluded from batch|current version excluded   → 未运行
  6. text matches 已提交|中止|stopped|incomplete|阻塞|待核|未评分 → 未评分
  7. fallback                                    → 未评分 (task-level rows: 未运行)
```

`未运行` means no product submission happened; `未评分` means a run or artifact exists without a
valid score. Rule 5 is evaluated on `state` only, because notes frequently mention 未评分 when
describing an earlier batch and used to override the real execution state.

Qualifiers are additive only. `statusQualifiers()` emits 候选-scope evidence (本地 x/y（非官方）),
integrity labels, 题面歧义, 原件产物格式阻塞, 修复副本, 已提交 · 完成状态未知, 执行已中止 and
历史预检 · 未提交. The 候选 tag itself is dropped because the existing `matrix-kind` column already
says 候选试跑 / 正式记录.

## Layout

- SpreadsheetBench: one row per instance (unchanged ordering).
- TheAgentCompany: one row (`运行记录`) per task; every product column collects all of that
  product's batches. Runs are sorted scored → unscored → not run with `historicalPreflight`
  last, keeping insertion order inside each rank.
- Tasks whose every product row is `taskStatusOnly` render a single task-level block with the
  blocker text and preparation evidence instead of a 5×1 table of identical placeholders.
- Groups without a `taskId` merge into a sibling group with the same dataset and title, so a
  missing id can no longer fork the page.
- Multi-run cells prefix `运行 i/n`; the `Run ID` field normalises non-identifiers
  (`无`, `未记录`, `未创建`, `未提供…`) to `未创建 / 未记录`.
- `#records-count` lists `通过/失败/未运行/未评分` totals.

## Evidence integrity

`evidence.js` flags a decoded document when it contains ≥10 question marks and CJK characters
number less than a third of them, and shows a banner stating that the characters were lost and
the history file is not rewritten. `records.js` marks such links explicitly through
`impairedEvidence` so the label reads `（中文已乱码）` before the reader opens it. The 565-19
WorkBuddy preparation rows now point their 运行记录 to `MAC-RUN-CARD-v2.md` (correct UTF-8) and
keep the damaged files as history only.

## Todo projection consumption

The service already returns `counts`, `collaboration`, `evaluation`, `conflicts`, `warnings`.
The view derives a waiting category from the fields it receives (acceptance, stage, run status,
scoring status, owner) rather than inventing new backend state:

- 等待验收: `current_stage=acceptance` or `acceptance_status=submitted` (collaboration `submitted`).
- 等待Mac手动操作: blocked-free item whose owner matches Mac and run status is `not_run`.
- 等待评分: run completed but scoring not `scored`.
- 等待异常处理: stage/run `blocked`, or collaboration `blocked`/`changes_requested`.
- 待执行: draft/ready/assigned/in-progress work that is not waiting on Mac.

Completed or excluded evaluation rows stay out of the open list because the projection's
`actionable` flag already removes them; the header reports how many are closed.

## Rollback

Revert `dashboard/records.js`, `dashboard/records-data.js`, `dashboard/evidence.js`,
`dashboard/evidence.html`, `dashboard/collaboration.js`, `dashboard/collaboration.html`,
`dashboard/styles.css`, `dashboard/collaboration.css`, `dashboard/index.html`,
`dashboard/records.html` and delete the two audit scripts. No data migration.
