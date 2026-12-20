# DSH run verification

## ADDED Requirements

### Requirement: Keep DSH preflight evidence separate from task-run outcomes
The DSH Runner SHALL scope `probe-result.json` to the isolation/API smoke preflight that produced it. A formal task run SHALL NOT infer task API success, credential absence, or task failure from a preflight probe. If the task-run archive has no per-task provider receipt, those outcomes SHALL remain `unknown`/`null`, while observed DSH CLI tool-event activity is recorded as a separate field. Derived evidence records SHALL preserve this verification object without changing historical run files.

#### Scenario: Formal task run has no provider response receipt
- **WHEN** a task run completes and its DSH event stream has no provider-response receipt
- **THEN** task API status and task credential-absence status remain unknown, the preflight reference remains separately identified, and no probe result is treated as task-run evidence

#### Scenario: Preflight emits its own boundary probe
- **WHEN** an isolation/API smoke preflight has a probe result and observed tool events
- **THEN** the Runner may report the preflight result for that preflight run only and SHALL keep the scope explicit

#### Scenario: Build a derived record from a corrected DSH run
- **WHEN** the evidence collector builds a new derived record from a run containing DSH verification metadata
- **THEN** it copies the verification object into the derived record and leaves the source run, trace, artifacts, and prior scores unchanged
