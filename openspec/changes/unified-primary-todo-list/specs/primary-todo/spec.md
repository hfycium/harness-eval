# Primary todo projection

## ADDED Requirements

### Requirement: Unified source projection
The primary collaboration board SHALL display personal tasks, collaboration tasks, and evaluation work items in a unified view while preserving source authority and source references.

#### Scenario: Existing task projection
- GIVEN a collaboration task without a category
- WHEN the primary todo projection is requested
- THEN it SHALL appear as a collaboration task without mutating SQLite.

#### Scenario: Evaluation work-item batches overlap
- GIVEN multiple work-item rows share case, version, product, and instance identity
- WHEN they disagree on execution or review state
- THEN all source rows SHALL remain visible and the group SHALL require reconciliation.

#### Scenario: Excluded or fully closed evaluation row
- GIVEN a work item is excluded, or has completed acceptance, scoring, and dashboard synchronization
- WHEN current todo items are displayed
- THEN it SHALL not be counted as actionable, while source records remain unchanged.

### Requirement: Confined read-only API
The local service SHALL provide an authenticated read-only projection from SQLite and bounded work-item bundles under `runs/review` only.

#### Scenario: Unauthenticated request
- WHEN a client requests `/api/todos` without a valid local session
- THEN the service SHALL reject it.

#### Scenario: Out-of-root or malformed input
- WHEN a bundle resolves outside `runs/review` or is malformed
- THEN it SHALL be skipped with a source warning and no arbitrary file shall be read.
