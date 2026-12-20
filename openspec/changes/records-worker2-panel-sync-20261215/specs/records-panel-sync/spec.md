# Records page / workflow copy sync with Worker2 panel handoff

## ADDED Requirements

### Requirement: Candidate recalculation is a tag, not an official score
58296 rows SHALL keep their main status and shall show the local recalculation outcome as an additive candidate tag with its own evidence.

#### Scenario: Three candidate passes
- GIVEN WorkBuddy tc1, 豆包 tc1 and 豆包 tc3 are scored 8/8 by the candidate recalculation scorer
- WHEN the records page renders those rows
- THEN each SHALL remain 未评分 for the official score and SHALL show 本地重算候选通过 8/8（非官方 · 独立复核待完成）.

#### Scenario: Input-rewrite failure
- GIVEN WorkBuddy tc2 rewrote input E4 from 44008 to 43983
- WHEN its row renders
- THEN it SHALL show 本地重算候选失败 7/8 and state that the same formula scores 8/8 on the frozen input, that this is not a formula error, and that it is not cheating and not scored 0.

#### Scenario: Task stays excluded
- GIVEN 58296 has only these four artifacts
- WHEN the task group renders
- THEN it SHALL remain in the excluded section, SHALL NOT produce a five-product task-level score, and SHALL keep the official score null.

### Requirement: Normalized copies are diagnostics beside blocked originals
Original artifacts with OOXML namespace defects SHALL remain blocked and un-scored; normalized copies SHALL appear only as `normalized_copy_diagnostic` with copy and normalizer hashes.

#### Scenario: 元宝 Excel two batches
- GIVEN the 2026-12-05 and 2026-12-13 originals are blocked_delivery_defect
- WHEN their rows render
- THEN each SHALL remain 未评分 and show a 规范化副本诊断 tag of 4/4 or 3/4 with links to the diagnostic score and repair record.

#### Scenario: 565-19 tc2
- GIVEN the original tc2 artifact is blocked by an unbound prefix
- WHEN its row renders
- THEN the original SHALL stay 未评分, the copy SHALL be tagged passed as a diagnostic only, and the batch wording SHALL stay 原件 2/3 通过 + 1 blocked (never 3/3).

### Requirement: Stock analysis leaves the ranking and CSV stops being a failure
The stock-analysis task SHALL be marked not ranked; CSV SHALL be reported as 口径未定/阻塞; historical local scores SHALL remain as process records.

#### Scenario: Ranking notice and four score sets
- GIVEN the 2026-12-15 ruling puts the current version out of the capability ranking
- WHEN the task group renders
- THEN a notice SHALL state 当前版本不进入能力排名 and a table SHALL list CSV 口径未定/阻塞, historical 7/8, historical 2/8 and Codex 无总分.

#### Scenario: No product failure from CSV
- GIVEN the CSV schema was never defined in the prompt
- WHEN Codex, DSH and 豆包 rows render
- THEN their main status SHALL NOT be 失败, each SHALL carry 不入能力排名 · 仅过程记录, and DSH/豆包 SHALL show 历史本地分 tags instead of current local scores.

### Requirement: 160-6 delivery contract note
Codex tc2/tc3 rows for 160-6 SHALL state that the literal `${i}` filename and recipient-name contract mismatch caused the missed collection and is not a content failure.

#### Scenario: Non-collected rows
- GIVEN Codex tc2/tc3 passed official scoring but were not auto-collected
- WHEN their rows render
- THEN the reason SHALL mention 收件名合同不一致 / 不是内容失败 and an additive tag SHALL say 未自动回收：文件名合同不一致（非内容失败）.

### Requirement: 269-43 task copy reflects five-product candidate baseline
The 269-43 workflow entry SHALL describe five products × three instances candidate single-instance passes with the prompt-version, provenance and integrity limits and SHALL NOT imply missing runs or formal ranking.

#### Scenario: Task card text
- GIVEN the 269-43 override is read by the task card
- WHEN it renders
- THEN the calibration SHALL state 五款各 tc1–tc3 共 15 例候选单例通过, keep the three prompt versions, WorkBuddy run-id/time overlap and 元宝 mode/integrity limits, and end with 候选、不作排名; the 283-7 override SHALL remain a candidate baseline too.
