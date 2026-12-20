# Records and todo annotations for current-version rulings

## ADDED Requirements

### Requirement: Excluded-from-current-version tasks keep labelled gaps
A task excluded from the current comparison by the 2026-12-14 ruling SHALL appear in the collapsed excluded section, SHALL keep its historical runs, and SHALL label every missing cell as not compared instead of unrun or failed.

#### Scenario: 177-6 gaps
- GIVEN 177-6 is excluded from the current version because of the NBSP-only blank/zero conflict
- WHEN the records page renders the task
- THEN the task group SHALL sit in the excluded section, the Codex failures and 豆包 tc1 history SHALL remain, and the 11 missing cells SHALL read 未纳入当前版本比较.

#### Scenario: no backfill
- GIVEN a gap is labelled as not compared
- WHEN the page renders or filters
- THEN no run, score or artifact SHALL be created for it and the task SHALL NOT re-enter the current comparison.

### Requirement: Non-ranked tasks state the decision and keep every score set
A task ruled out of the current capability ranking SHALL keep its runs visible and SHALL show a task-level notice plus each traceable score set separately.

#### Scenario: 493-18 four score sets
- GIVEN 493-18 is not ranked for the current version
- WHEN its task group renders
- THEN a notice SHALL state 当前版本不进入能力排名, the four sets 11/15, 10/15, 10/14 and 14/15 SHALL be listed with their scope, and the layout-adjusted set SHALL be marked as a process record only.

#### Scenario: per-run qualifier
- GIVEN a row belongs to a non-ranked task
- WHEN its summary renders
- THEN the main status SHALL remain the recorded result and an additional qualifier SHALL say 不入能力排名 · 仅过程记录.

### Requirement: Candidate passes are described with their limits
Task copy for 269-43 and 283-7 SHALL list the candidate single-instance passes per product while keeping the unfrozen prompt versions, provenance gaps and integrity limits explicit, and SHALL NOT present them as a formal ranking.

#### Scenario: 283-7 five-product candidate baseline
- GIVEN 283-7 has candidate single-instance passes for five products including WorkBuddy tc2/tc3 and 元宝 tc1–tc3
- WHEN the task card renders
- THEN the copy SHALL say 15/15 candidate single-instance passes, name the Mac-recovered runs, keep the three prompt versions and WorkBuddy tc2/tc3 provenance gaps, and state that the result is not a formal score or ranking.

#### Scenario: 269-43 provenance
- GIVEN 269-43 has 15 candidate passes
- WHEN the task card renders
- THEN the copy SHALL keep the prompt-version, WorkBuddy run-id/time-overlap and 元宝 mode/integrity limits and SHALL NOT synthesise a task-level score.

### Requirement: Cross-batch conflicts carry the ruling
The unified todo view SHALL label each conflict source as current or historical and SHALL show the ruling without deleting either source.

#### Scenario: conflict source roles
- GIVEN a conflict contains a crossharness v2 source and a Mac GUI v1 source
- WHEN the conflict card renders
- THEN the first SHALL be labelled 当前口径（crossharness v2）, the second 历史重复来源（Mac GUI v1）, and both SHALL stay listed with their evidence.

#### Scenario: ruling text
- GIVEN a conflict card is rendered
- WHEN the reader inspects it
- THEN it SHALL state that crossharness v2 is the current record, Mac GUI v1 is a historical duplicate source, and no repeat counting or dispatch occurs.

### Requirement: Audit wording distinguishes page errors from origin guards
Audit notes SHALL separate records-page console errors from collaboration-page CORS or connection messages.

#### Scenario: collaboration service down
- GIVEN the collaboration page is opened from the documented 8000 origin while 8787 is not listening
- WHEN the audit records the console
- THEN the note SHALL describe 本机协作服务未就绪 plus a connection-refused request, and SHALL NOT report it as a records-page error.

#### Scenario: origin outside allowlist
- GIVEN the collaboration page is served from a port outside the 8787 allowlist
- WHEN the audit records the console
- THEN the note SHALL describe the CORS preflight rejection as the origin guard working, not as a page defect.
