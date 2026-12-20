# Proposal: Sync Worker2 panel handoff and fix the 269-43 workflow copy

The 2026-12-15 ruling accepted local recalculation as content evidence for 58296, kept
normalized OOXML copies as diagnostics only, and put stock analysis out of the capability
ranking. The records page still showed the previous wording, and the 269-43 task card in
`workflow-data.js` still described the Mac batch as unscored/unattempted even though five
products have candidate single-instance passes.

## What changes

- Fix the 269-43 task copy in `workflow-data.js` to five products × three instances candidate
  single-instance passes with the prompt-version, WorkBuddy provenance and 元宝 integrity limits,
  while leaving the 283-7 override intact.
- 58296 four existing artifacts: add “本地重算候选通过 8/8” / “本地重算候选失败 7/8（输入 E4
  44008→43983，不是公式错误，不记作弊或 0）” tags and reasons; official score stays null, main
  status stays 未评分, task stays excluded, no task-level score.
- 元宝 Excel 2026-12-05/12-13 and 565-19 tc2: original stays blocked/未评分; add
  `normalized_copy_diagnostic` (4/4, 3/4, passed) with copy and normalizer hashes as a tag and
  links; no copy overwrites the original.
- Stock analysis: mark the task `not_ranked` with a ranking notice and score-set table; CSV item
  becomes 口径未定/阻塞 instead of a failed item; historical 7/8 and 2/8 become 历史过程记录 tags;
  add the chart observations (Codex 4 of 6 pages clipped inside embedded bitmaps, DSH tofu from
  container fonts, 豆包 five clean pages).
- 160-6 Codex tc2/tc3: record the literal `${i}` filename and recipient-name contract mismatch as
  a delivery-contract note, not a content failure.

## Out of scope

- No original `score.json`, historical score, artifact, prompt or input is changed; 493-18
  numbers are untouched.
