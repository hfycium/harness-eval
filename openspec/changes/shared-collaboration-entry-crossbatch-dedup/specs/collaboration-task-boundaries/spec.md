# collaboration-task-boundaries Specification

## Purpose

Keep generated task documents consistent with each task's explicit write authorization.

## ADDED Requirements

### Requirement: Generated handoff preserves task-specific modification scope

The task generator SHALL NOT label every task read-only by default. Generated documents SHALL enforce the intersection of task goal, allowed modification scope, and forbidden scope. Explicit read-only requirements or conflicting/unrecorded scope SHALL fail closed for writes.

#### Scenario: Authorized implementation task

- **WHEN** a task requests implementation and lists an allowed modification scope
- **THEN** its generated handoff permits changes only inside that scope
- **AND** it does not append a contradictory blanket read-only rule

#### Scenario: Explicit read-only task

- **WHEN** a task goal or scope explicitly requires read-only review
- **THEN** the generated handoff preserves that restriction
- **AND** the generic write authorization does not override it
