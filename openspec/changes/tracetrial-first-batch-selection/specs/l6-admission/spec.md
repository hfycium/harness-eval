## ADDED Requirements

### Requirement: Calibrate L6 scoring before product trials
The project SHALL calibrate deterministic rules and all five rubric criteria on independently documented positive, critical negative and missing-evidence fixtures. A missing-evidence raw binary score SHALL be retained and separately classified as unknown or unscorable. Judge identity, model request, scoring inputs, and raw responses SHALL be recorded without credentials. Human review and disagreements SHALL be documented before declaring rubric calibration complete.

#### Scenario: Required evidence is absent
- **WHEN** a fixture lacks required trace or artifact evidence
- **THEN** the project SHALL preserve any raw judge score and classify the project-level outcome as unknown or unscorable rather than infer product failure

#### Scenario: Judge conditions differ from product execution conditions
- **WHEN** the evaluator uses a different model request condition from the candidate Harness run
- **THEN** the project SHALL record the judge condition separately, SHALL NOT describe it as the product model condition, and SHALL preserve any separately calibrated local judge score without replacing the upstream raw score

### Requirement: Prove L6 execution isolation and evidence before trials
Before a Codex trial the project SHALL establish a disposable task workspace that excludes verifier, truth, private simulator ledger, historical runs and credentials; verify the fixed ten-turn native session and turn-seven model input evidence and tool call/result binding; and validate both worker and judge relay paths with placeholder credentials. Real secrets SHALL be passed only through an authorized memory relay, never written to registry files, process arguments, logs, traces or artifacts. Environment and credential failures SHALL be blocked, not product failures.

#### Scenario: Fixed-turn evidence cannot be confirmed
- **WHEN** the trace cannot prove one session and the coherent turn-seven input with ordered revisions
- **THEN** the task SHALL remain blocked from a product trial until the missing evidence path is verified

#### Scenario: Container worker is incompatible
- **WHEN** the worker image lacks a required runtime or cannot reach only the approved relay
- **THEN** the project SHALL record the failed preflight and not classify it as a Harness task failure

### Requirement: Run Codex before a conditional DSH trial
After calibration and admission pass, the project SHALL run one Codex candidate trial on the workstation. DSH SHALL run only after the Codex trial establishes that the task, scoring and observable process support attribution and DSH isolation and protocol preflights pass. Each run SHALL retain original evidence and local adaptation labels without changing historical scores.

#### Scenario: Codex trial lacks attribution evidence
- **WHEN** the Codex trial finishes but required trace or scoring evidence is insufficient
- **THEN** DSH SHALL remain pending rather than be run as a comparable score
