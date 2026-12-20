# Teacher remediation requirements

## ADDED Requirements

### Requirement: Preserve and compare scoring rules
The remediation record SHALL preserve official raw scoring and any retrospective project scoring as separately versioned rules with provenance, and SHALL compute predeclared sensitivity variants from per-instance data.

#### Scenario: Retrospective scoring
- **WHEN** a project rubric is frozen after historical runs
- **THEN** record the actual freeze time and label the analysis retrospective without changing historical scores

### Requirement: Blind review stages
The packet SHALL separate task interpretation, anonymous artifact judgment, and official comparator reconciliation. Reviewer identity and approval SHALL remain blank until supplied by the independent human reviewer.

#### Scenario: Reviewer has locked stage A
- **WHEN** the reviewer records and timestamps task interpretation criteria
- **THEN** release stage B artifacts, and withhold official answers and existing conclusions until stage C

### Requirement: Artifact validity
The methodology SHALL distinguish delivery failure, content not applicable, not run, evaluation exception, and unresolved evidence. A parser-blocked original SHALL retain its original status, and a repaired diagnostic copy SHALL NOT substitute its score.

#### Scenario: Original cannot be parsed
- **WHEN** the product-submitted original is preserved but the evaluator cannot parse it
- **THEN** report the original as evaluation-blocked or N/A under a predeclared rule, investigate parser compatibility, and report any repaired-copy diagnostic separately

### Requirement: Staged independent review release
The package SHALL release task interpretation, anonymous artifact judgments, and official score reconciliation in separate stages. Product identity mappings and historical project conclusions SHALL remain management-only until independent judgments are locked.

#### Scenario: Release stage A
- **WHEN** the reviewer begins the review
- **THEN** provide only the task prompt, inputs, and independent judgment form

#### Scenario: Release stages B and C
- **WHEN** prior-stage judgments are timestamped and hashed
- **THEN** release anonymous artifacts and their itemwise form, followed by official answers, fixed comparator, reproduction script, and score comparison form

### Requirement: Evidence coverage audit
The remediation SHALL distinguish candidate inventory, engineering preparation, and actual product executions across H1–H7, with evidence-backed counts, scoring, observability, controls, repeat status, cross-product comparability, discrimination, evidence gaps, and follow-up recommendations.

#### Scenario: Candidate is not executed
- **WHEN** an experiment appears only in the candidate inventory or prepared package
- **THEN** report zero product executions for it and do not count it as empirical coverage
