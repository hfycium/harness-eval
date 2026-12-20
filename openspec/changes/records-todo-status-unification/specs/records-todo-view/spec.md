# Evaluation records status vocabulary and todo actionability

## ADDED Requirements

### Requirement: Four main statuses per record
The records page SHALL render exactly one main status per record, chosen from 通过, 失败, 未运行, and 未评分. Scope and anomaly information SHALL be shown as additional tags and SHALL NOT replace the main status.

#### Scenario: Scored record keeps its score
- GIVEN a record carries `rawScore` of `passed`/`failed`, a local `x/y` score, or an integrity adjustment with a reported score
- WHEN the records page renders the cell
- THEN the main status SHALL be 通过 or 失败 accordingly, regardless of the task disposition or batch age.

#### Scenario: No product submission
- GIVEN a record's execution state says not run, not submitted, not created, not attempted, preflight-blocked, credential-blocked, or excluded from the batch
- WHEN the notes elsewhere mention 未评分
- THEN the main status SHALL be 未运行.

#### Scenario: Submitted without a valid score
- GIVEN a run was submitted but stopped, is still incomplete, produced a blocked artifact, or has no calibrated scorer
- WHEN the records page renders the record
- THEN the main status SHALL be 未评分 and the reason SHALL stay in the expandable detail.

#### Scenario: Failures stay visually neutral
- GIVEN a record's main status is 失败
- WHEN the pill is rendered
- THEN it SHALL use the neutral grey style and any anomaly SHALL appear only as an additional tag or detail text.

### Requirement: Comparable matrices without meaningless blank cells
The records page SHALL keep SpreadsheetBench instance rows unchanged and SHALL render one shared run row per TheAgentCompany task instead of one row per product batch. A task with no linked run at all SHALL render one task-level status block.

#### Scenario: Cross-batch product runs
- GIVEN an evaluation task has product runs in different batches
- WHEN the task matrix renders
- THEN the product columns SHALL share a single run row, each run SHALL keep its batch and run id in the detail, and multi-run cells SHALL be labelled 运行 i/n.

#### Scenario: Repeated runs are distinguishable
- GIVEN one product instance was run more than once with different run ids
- WHEN the cell renders
- THEN each run SHALL be listed separately with its own run id, and placeholder values such as 无 or 未记录 SHALL NOT be shown as if they were run identifiers.

#### Scenario: Task without any linked run
- GIVEN every product of a task has only preparation status
- WHEN the task group renders
- THEN it SHALL show a single task-level status block with the blocker and preparation evidence instead of five identical placeholder cells.

#### Scenario: Missing native run metadata stays explicit
- GIVEN a product result has no raw `run.json` but trusted evidence records a product session ID or a local run-record ID
- WHEN the record renders
- THEN it SHALL display the recorded identifier with its type (`session:` or `local-run:`) and SHALL NOT synthesize a raw `run.json`.
- GIVEN no stable identifier is present in trusted evidence
- WHEN the record renders
- THEN it SHALL mark the metadata unarchived or unknown and SHALL NOT infer an identifier from a title, timestamp, artifact name, or neighboring run.

### Requirement: Encoding-damaged evidence is labelled, not rewritten
The records page and the evidence reader SHALL identify Markdown evidence whose Chinese characters were lost during generation and SHALL NOT modify the historical file.

#### Scenario: Link to a damaged file
- GIVEN a linked evidence file decodes as UTF-8 but contains mostly question marks with almost no CJK characters
- WHEN the record renders or the reader opens the file
- THEN the link SHALL be marked 中文已乱码 and the reader SHALL display an explanation that the original characters cannot be recovered.

### Requirement: Actionable unified todo view
The unified todo view SHALL group open work by waiting category, show the processing object, owner, next action, current blocker and acceptance state, keep historical attempts separate, and expose cross-batch conflicts with both sources.

#### Scenario: Waiting category
- GIVEN an evaluation work item with acceptance, blocking, run, and scoring fields
- WHEN the todo view renders
- THEN the item SHALL appear under 等待验收, 等待Mac手动操作, 等待评分, or 等待异常处理 according to those fields, and collaboration tasks SHALL appear under the matching category or 待执行.

#### Scenario: Closed work leaves the open list
- GIVEN a work item is accepted, scored, dashboard-synced, or explicitly excluded
- WHEN the todo projection marks it non-actionable
- THEN it SHALL NOT appear as an open todo and the header SHALL report how many items are closed.

#### Scenario: Cross-batch conflict remains traceable
- GIVEN two sources describe the same case version, product and instance with different stages or run ids
- WHEN the todo view renders
- THEN both sources, their task ids, and the conflict reason SHALL be listed together without selecting a winner.
