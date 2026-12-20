## ADDED Requirements

### Requirement: Isolated custom Harness mechanism experiment preparation

The research repository MUST be able to prepare and locally calibrate custom Harness mechanism experiments without exposing evaluation truth to a product or starting a product/model run.

#### Scenario: Product and evaluator materials are separated

- GIVEN a custom mechanism candidate with prompt, synthetic input, deterministic controller, truth, and scorer
- WHEN a product staging package is built
- THEN only explicit prompt/input allowlist files and their content hash manifest are copied
- AND controller configuration, truth, scorer, calibration cases, and historical evidence remain evaluator-side
- AND staging into an occupied or evaluator-private directory is refused.

#### Scenario: Fault injection is externally confirmed

- GIVEN an experiment claims tool failure, timeout, or artifact denial
- WHEN the synthetic condition is calibrated
- THEN the independent controller ledger MUST confirm request arrival, condition result, and event timing
- AND an untriggered or missing controller event MUST be classified blocked/unknown rather than a product failure.

#### Scenario: Scorer calibration distinguishes product and evaluation failures

- GIVEN deterministic outputs for correct, no-op, wrong, partial, missing, false-completion, alternate-path, repeated-action, malformed product artifact, malformed evaluator evidence, and missing-evidence conditions
- WHEN the independent scorer runs
- THEN it MUST separate task result from status fidelity, recovery, verification, retries, side effects, time/resource evidence and attribution status
- AND product artifacts that are malformed MUST NOT be mislabeled scorer errors
- AND absent/invalid evaluator evidence MUST NOT be converted to product score zero.

#### Scenario: Lifecycle and real execution remain gated

- GIVEN local S0–S3 preparation and calibration are complete
- WHEN the experiment work-item is written
- THEN S4 endpoint preflight MUST remain pending/blocked until actual target-device evidence is recorded
- AND S5+ MUST remain unstarted without separate approval
- AND `run_authorized` and formal admission MUST remain false.

#### Scenario: Product-specific mechanism equivalence is disclosed

- GIVEN the product is a GUI-only entry without access to the controlled tool endpoint
- WHEN readiness is assessed
- THEN a toolfault condition MUST be marked blocked or receive a separately versioned black-box adaptation
- AND prompt text that merely describes a failure MUST NOT count as fault injection.
