# Records page excluded-history grouping

## ADDED Requirements

### Requirement: Collapse explicitly excluded whole-task history
The records page SHALL place only tasks whose canonical structured disposition explicitly excludes them from the current comparison after all other task groups. The excluded section SHALL be collapsed on a fresh page load and SHALL retain the task's historical runs, scores, reasons, and evidence links.

#### Scenario: Explicit task exclusion
- GIVEN a task record has `comparisonDisposition: excluded`, `excluded: true`, `scope: excluded`, or the exact legacy selection enum `移出核心`
- WHEN the records page renders filtered results
- THEN its task group SHALL appear after all non-excluded task groups inside the collapsed excluded-history section.

#### Scenario: Candidate or pending task
- GIVEN a task is a candidate, pending admission, pending scorer review, or temporarily paused
- AND its explicit `comparisonDisposition` is `candidate` or `pending_review`
- WHEN its title, notes, selection detail, or free-form group mentions exclusion-like wording
- THEN the task SHALL remain in its existing normal group and SHALL NOT be classified by keyword.

#### Scenario: Current disposition overrides stale legacy flag
- GIVEN a task has a legacy `excluded: true` flag but an explicit current `comparisonDisposition: candidate`
- WHEN the records page classifies task groups
- THEN the explicit current disposition SHALL keep the task in the normal group.

#### Scenario: Exclusion applies to a product or instance only
- GIVEN one product run or one instance is stopped, blocked, excluded, or ineligible
- AND the task itself is not explicitly excluded
- WHEN the records page renders the task
- THEN the task group SHALL remain in the normal section and the local exclusion SHALL remain visible only on that run/instance.

### Requirement: Preserve filters and history
The records page SHALL apply dataset, product, and text filters to both normal and excluded groups without dropping matching historical rows.

#### Scenario: Search for excluded history
- GIVEN an excluded task matches current filters
- WHEN results render
- THEN the match SHALL remain in the result count and collapsed section; expanding the section SHALL reveal the matching historical records and evidence.

#### Scenario: Stable order for other tasks
- GIVEN existing groups have a defined source order
- WHEN excluded groups are moved to the final section
- THEN the relative order of all non-excluded groups and the relative order of excluded groups SHALL be preserved.
