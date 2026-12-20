# Design

## Inputs

- Ruling: `docs/2026-12-14-主对话裁定-冲突与范围.md` §一/§三.
- Review: `runs/review/2026-12-14-primary-takeover/worker3-handoff-verification-20261214.md`.
- Facts: `runs/review/spreadsheetbench-493-18-teacher-followup-20261213/`,
  `runs/review/spreadsheetbench-269-43-283-7-admission-audit-20261213/`,
  `runs/review/mac-pending-batch-log-20261211/post-run-review.json`.

## Data fields (dashboard only)

`data.js` gains display-only fields; no run/score arrays are touched.

- `comparisonDisposition: 'excluded'` + `exclusionReason` + `excludedCellText` for 177-6.
  The existing classifier already treats `excluded` as a whole-task exclusion, so the group moves
  to the bottom section without new inference rules.
- `comparisonDisposition: 'not_ranked'`, `rankingNote`, `scoreSets[]`, `promptStatus` for 493-18.
  `taskExplicitlyExcluded()` returns false for any value other than `excluded`, so 493-18 keeps
  its 15 runs in the normal section while a page-level banner states the ranking decision.
- Updated `promptStatus`/`selectionNote` for 269-43, 283-7 and the later post-assignment blocks
  in `data.js` (the file applies `taskXXXX.title = ...` overrides after the array literal; editing
  only the literal would have been silently overwritten).

## Rendering

- `renderTaskMatrix` reads `excludedCellText` per task so only 177-6 changes wording; every other
  excluded task keeps “题目已排除 · 不适用”.
- `renderGroup` builds `rankingNotice` from `rankingNote` + `scoreSets` before the matrix; rows of a
  `not_ranked` task get `rankingExcluded = true`, which `statusQualifiers()` turns into the
  qualifier “不入能力排名 · 仅过程记录”. The main status (通过/失败/未运行/未评分) is unchanged.
- `collaboration.js` adds `sourceRole(path)` mapping the two known work-item bundles to
  当前口径 / 历史重复来源 and prints the ruling text in every conflict card and on conflicting
  item cards. Both sources remain listed; nothing is deleted or reordered.

## Copy accuracy

269-43: 15/15 candidate single-instance passes; WorkBuddy three例来自 Mac 批次回传；题面
616B / 621B(BOM) / 854B 三种版本未冻结；WorkBuddy 无 run ID 且 UI 时间重叠；元宝模式与诚信未验证。

283-7: 15/15 candidate single-instance passes; WorkBuddy tc1 复试、tc2/tc3 Mac 批次回传评分；
元宝 tc1–tc3 同样回传评分；题面 1.1/2.0 三种版本未冻结，tc2 输入曾被原位改写、tc3 缺会话与哈希。

Both keep “候选/未冻结 → 不作正式成绩或排名”.

## Audit wording

Three distinct observations must not be merged:

1. records page with any local static server: console/network errors 0.
2. collaboration page opened from the documented 8000 origin with 8787 down: “本机协作服务未就绪”
   plus `ERR_CONNECTION_REFUSED` in console, writes disabled.
3. collaboration page opened from an origin outside the 8787 allowlist (e.g. audit ephemeral
   port): CORS preflight failure; this is the origin guard working, not a page defect.

## Rollback

Revert the listed `dashboard/` files, the updated smoke/verify assertions and this change folder.
No data migration.
