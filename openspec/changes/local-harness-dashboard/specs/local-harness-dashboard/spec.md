## ADDED Requirements

### Requirement: TheAgentCompany task details share the dashboard detail hierarchy
The dashboard SHALL render TheAgentCompany using the same concise information hierarchy as SpreadsheetBench task workflows. The dataset overview SHALL default to a one-sentence scope summary with longer purpose and coverage notes collapsed. Every selected task SHALL show five side-by-side Harness cards in the canonical product order, with each product's result or explicit unrun/blocked/failed state and nearby evidence links. For each scored run, the card SHALL show the score name, value, score source/scope, and a concise analysis of the observed result or difference. Unknown, unavailable, and blocked scores SHALL be labeled as such, never displayed as zero. Historical and current batches SHALL be labeled separately and never merged into a single score. Task details SHALL show title and tags, concise selection/run status, workflow stages, scoring and attribution panels, then collapsible run metrics, task scope, and full evidence. Detailed evidence and metrics SHALL remain accessible, retain their source notes, and SHALL NOT alter historical scores or task status.

#### Scenario: Open a TheAgentCompany task
- **WHEN** a user selects any TheAgentCompany task
- **THEN** the page shows its short title, tags, current decision/run status, key result summary, stages, scoring notes, and attribution before long details
- **AND** the full run metrics and evidence links are available in collapsed sections

#### Scenario: Open the TheAgentCompany dataset
- **WHEN** a user switches to TheAgentCompany
- **THEN** the overview shows one concise scope sentence and category chips
- **AND** detailed purpose and coverage notes remain available in a collapsed disclosure

#### Scenario: Render TheAgentCompany evidence
- **WHEN** task details are rendered
- **THEN** evidence links come from the task source and maintained evidence records
- **AND** duplicate paths are shown once
- **AND** the SpreadsheetBench automatic evidence-index empty state is not presented as a TheAgentCompany result

#### Scenario: Compare all five Harnesses on a TheAgentCompany task
- **WHEN** a user selects a TheAgentCompany task
- **THEN** Codex, DSH, WorkBuddy, 豆包工作, and 元宝专家模式 appear together in five comparison cards
- **AND** an unrun product is labeled as unrun instead of receiving a zero score
- **AND** evidence for a result can be opened from that product's card
- **AND** results from different batches remain visibly separate
- **AND** each run's score source/value and result analysis are visible without opening its evidence list

#### Scenario: Display workflow stages on narrow screens
- **WHEN** the task detail is rendered in a narrow viewport
- **THEN** workflow stage cards wrap into readable rows without forcing page-level horizontal scrolling

### Requirement: Surface the attribution working draft alongside results
The dashboard SHALL link the 2026-12-10 attribution working draft and E8 diagnostic record, and show relevant draft findings beside existing task results with a pending independent review label. The 283-7 WorkBuddy and Yuanbao tc1 retries SHALL appear as separate candidate records with official single-case scores, initial delivery failures, and unresolved session associations. DSH step-usage sums SHALL be labeled as having unconfirmed cumulative semantics.

#### Scenario: Review the 283-7 retries
- **WHEN** the user selects 283-7 tc1 for WorkBuddy or Yuanbao
- **THEN** the independent retry pass and the initial delivery issue appear with their evidence and session limitations
- **AND** no result is inferred for tc2 or tc3

#### Scenario: Read a task attribution
- **WHEN** a task has a finding in the attribution draft
- **THEN** the dashboard labels it as a working draft pending independent review and links the source

### Requirement: Navigate overview and evaluation records
The dashboard SHALL provide persistent navigation between a concise project overview and the evaluation records page. The overview SHALL introduce the project and covered datasets, state the key result-reading boundaries, and provide a prominent link to evaluation records; it SHALL NOT duplicate task-by-task or product-by-product result matrices, scores, run details, or evidence listings. The records page SHALL remain the detailed source for curated SpreadsheetBench instance records and TheAgentCompany per-product runs with their explicit sources and score scope, provide dataset/product/text filters, and permit opening the relevant score and run evidence. An additional automated index SHALL be clearly identified as SpreadsheetBench-only and unclassified. Missing records and fields SHALL not be converted to zero or inferred as failed, and the interface SHALL not reproduce private conversations or credentials.

#### Scenario: Find an evaluation record
- **WHEN** the user opens evaluation records and filters by dataset, product, or task text
- **THEN** matching curated records show the task, product, batch or instance, result and source links
- **AND** historical and current batches remain separate
- **AND** transfer connectivity, SSH handshake, and public-key authorization are represented as distinct states when artifact collection is blocked

#### Scenario: Open the project overview
- **WHEN** the user opens the overview
- **THEN** it shows a concise project and dataset scope summary with a prominent link to evaluation records
- **AND** it does not repeat the detailed result matrix or evidence index from evaluation records

#### Scenario: Preserve evaluation records
- **WHEN** the overview is simplified
- **THEN** the existing evaluation records page and its data, filters, details, and evidence links remain unchanged
- **AND** the overview links directly to that page
