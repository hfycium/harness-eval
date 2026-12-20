# Tasks

- [x] Read `docs/2026-12-14-主对话裁定-冲突与范围.md` and `runs/review/2026-12-14-primary-takeover/worker3-handoff-verification-20261214.md`; check `git status` before editing to avoid overwriting other workers' files.
- [x] 177-6: set `comparisonDisposition: excluded`, add `exclusionReason`/`excludedCellText`, move to the collapsed excluded section, keep Codex 3 failures and 豆包 tc1, label all 11 gaps 未纳入当前版本比较; no backfill, no score.
- [x] 493-18: add `not_ranked` disposition, `rankingNote` and four `scoreSets`; render the notice and the four sets, and add 不入能力排名 · 仅过程记录 to every run without changing its main status.
- [x] 269-43 / 283-7: rewrite `dashboard/data.js` (including the post-array assignments that actually take effect) and `dashboard/workflow-data.js` copy to the five-product candidate state with prompt-version, WorkBuddy provenance and integrity limits; keep it explicitly non-formal.
- [x] Todo view: label conflict sources 当前口径（crossharness v2）/ 历史重复来源（Mac GUI v1）, print the ruling on conflict and conflicting item cards, keep both sources.
- [x] Documentation: separate records-page console 0 from collaboration-page CORS/connection messages; note that 8787 is restarted by Worker4/user.
- [x] Update `records-page-smoke.mjs` (177-6 now excluded) and extend `records-todo-verify.mjs` with ruling checks; run `node --check` on touched scripts.
- [x] Browser verification: 41/41 checks at 1440×1000 and 390×844 including 177-6 gaps, 493-18 four sets and conflict rulings; refresh `audit-final.json`; capture screenshots.
- [x] OpenSpec: `openspec validate records-ruling-annotations-20261214 --strict`.
