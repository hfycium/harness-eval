# Design

## Verified current behavior

- `dashboard/records.js` maps SpreadsheetBench rows at line 17. Its current `taskExcluded` calculation searches `selectionTag` and the task title with a regular expression. That can classify by wording instead of an explicit exclusion state.
- `dashboard/records.js` filters all rows by dataset, product, and search text before grouping them by task. It renders groups in insertion order into `#records-list` and currently renders excluded groups inline.
- `dashboard/records.html` has one records list beneath the filters. The existing filter values are saved in `sessionStorage` and rerender the list.
- The current `dashboard/records.js` and `dashboard/records.html` are modified in the shared checkout. Do not apply this design over those files until the concurrent evaluation-records work is returned and reviewed.

## Classification

Treat a task group as excluded only when its task record has one of these explicit values:

1. `comparisonDisposition === 'excluded'` (preferred canonical value for future data).
2. Otherwise, if `comparisonDisposition` is any explicit value, only `excluded` is excluded; values such as `candidate`, `pending_review`, and `included` are not.
3. Otherwise, exact `scope === 'excluded'` is excluded and exact `scope === 'candidate'` is not.
4. Otherwise, a legacy boolean `excluded` is authoritative when present.
5. Otherwise, the exact legacy selection enum `selectionTag === '移出核心'` is excluded.

Do not inspect title, `kind`, `group`, `selectionNote`, `promptStatus`, or arbitrary text for words such as “排除”, “候补”, “暂缓”, or “不计分”. Do not treat `pilot === true` as exclusion. The task data has explicit whole-task exclusions for 115-31 and 469-9 and exact `移出核心` selection tags for 239-25 and 458-24. For 469-9, `comparisonDisposition: excluded` and a dedicated `exclusionReason` distinguish the current task disposition from its candidate-run history. Other candidate/pending tasks such as 160-6, 177-6, 269-43, 283-7, 565-19, and 58296 remain outside the excluded section. Product/instance-only outcomes, including a stopped product run or excluded instance, stay inside the task's normal group.

Free-form TheAgentCompany `group` text is not an exclusion field. A group such as “排除 · SSD 规格歧义待权威澄清” still describes a pending human decision; do not collapse it unless its canonical task record receives an explicit exclusion disposition.

## Rendering plan

After the existing filters run, partition the already-grouped task records into `regularGroups` and `excludedGroups` using the task-level classification above. Use stable partitioning so the relative order inside each partition remains unchanged. Render regular groups exactly as today. Render excluded groups after them, inside one native `<details>` with a visible summary such as `已排除题目 · N 项 · 展开查看历史记录和原因`; omit that section when the filtered result has no excluded groups. Leave `<details>` closed by default on a fresh page load.

Keep each task matrix, per-run `<details>`, status pill, score, and evidence link unchanged. The filter runs before partitioning, so product, dataset, and text search continue to include matching excluded history and the result count explicitly reports that excluded matches are collapsed. Do not move run-level rows or remove them from the filtered result.

## Patch-ready pseudocode

```js
function isTaskExcludedFromComparison(task) {
  return task?.comparisonDisposition === 'excluded'
    || task?.excluded === true
    || task?.scope === 'excluded'
    || task?.selectionTag === '移出核心';
}

const orderedGroups = [...grouped.values()];
const regularGroups = orderedGroups.filter(group => !group.taskExcluded);
const excludedGroups = orderedGroups.filter(group => group.taskExcluded);
```

When creating each task group, derive `group.taskExcluded` from its canonical task record, not from individual run status. Apply the same explicit classifier when a workflow catalog record provides a structured task record. Do not infer from task title or the free-form `group` property.

## Rollback

Revert only the eventual records page rendering/classification change and its tests. No data migration or history rewrite is required; task fields and all source records remain untouched.

## Verification plan

- Unit: explicit true/enum exclusions classify; `pilot`, pending tags, title text, free-form group text, and per-instance exclusion do not.
- DOM/browser: non-excluded task order stays unchanged; explicit excluded task groups render last inside a closed disclosure; expanding shows historical score, reason, run IDs, and evidence.
- Filters: dataset, product, and search find excluded records while the section remains collapsed; expanding after filtering reveals only matching rows; counts identify collapsed matches.
- Regression: normal records, status labels, per-run disclosures, local instance exclusions, and current allowlist remain unchanged.
- Do not modify or rewrite any run/score/workflow data.
