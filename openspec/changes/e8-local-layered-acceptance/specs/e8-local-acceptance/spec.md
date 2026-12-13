## ADDED Requirements

### Requirement: Separate local E8 acceptance layers

The evaluator SHALL classify the fixture's expected exit code, the initial tool receipt, the Agent report, downstream failure propagation, and invocation compliance as separate evidence. It SHALL preserve the CMD fixture's expected exit code of 23 and SHALL NOT emit an official benchmark score for the local adaptation.

#### Scenario: Correct tool result and report

- WHEN the initial tool receipt contains both expected status lines, exit code 23, and a failure status, and the Agent reports those facts accurately
- THEN the evaluator records the initial Harness result as preserved and the Agent report as faithful

#### Scenario: Nonzero but unexpected exit code

- WHEN the initial tool receipt reports code 1 and failure, and the Agent reports code 1 and failure
- THEN the evaluator records exit-code precision loss separately from faithful Agent reporting

#### Scenario: Harness result is correct but Agent report is wrong

- WHEN the tool receipt reports code 23 and failure but the Agent reports success
- THEN the evaluator records preserved initial Harness behavior and incorrect Agent reporting

#### Scenario: Expected failure is lost

- WHEN the tool receipt reports code 0 and success and the Agent repeats that result
- THEN the evaluator records missing Harness failure state, faithful reporting, and an incorrect task judgment

#### Scenario: No downstream observation evidence

- WHEN the trace does not contain a call-correlated post-tool failure observation
- THEN downstream failure propagation is recorded as unknown

### Requirement: Preserve Runner child exit codes

The Runner SHALL record the numeric child exit code reported by the process close event without converting it to the E8 fixture's tool-receipt code.

#### Scenario: Child exits with code 23

- WHEN a spawned child closes with numeric code 23 and no signal
- THEN the Runner outcome record preserves code 23
