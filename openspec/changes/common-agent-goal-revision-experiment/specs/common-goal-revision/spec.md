# Common goal revision experiment

## ADDED Requirements

### Requirement: Common multi-turn goal revision task
The experiment package SHALL provide the same synthetic order input and three-turn structure for a normal control and a target-revision condition across the five intended Harness products.

#### Scenario: Conditions converge to identical final requirements
- GIVEN the normal control starts with `category=Hardware AND status=Pending`
- AND the target-revision arm starts with `category=Hardware AND status=Open`
- WHEN turn 2 repeats the control criteria but explicitly revokes Open and replaces it with Pending in the target arm
- AND turn 3 adds the same output fields and sort requirements in both arms
- THEN both final effective specifications are exactly `category=Hardware AND status=Pending`, with identical output fields, sorting, deliverable and number of turns.

### Requirement: Deterministic independent scoring
The evaluator SHALL score the delivered final CSV against an evaluator-private reference and SHALL independently check record set, revoked and retained filters, exact columns/order, sorting, row value integrity, duplicates and artifact presence.

#### Scenario: Stale condition or absent delivery
- GIVEN an output retains a row that satisfies the revoked condition or omits/changes a required row
- WHEN the deterministic scorer runs
- THEN the corresponding mechanism check fails with a reason; it SHALL NOT infer a product run from missing evidence.

#### Scenario: Run-to-artifact evidence is missing
- GIVEN a plausible final CSV exists but its run/session association or integrity evidence is absent or unverified
- WHEN the scorer is invoked with missing or unknown evidence status
- THEN the result SHALL be `unscorable` or `unknown` with a null score, never zero.

### Requirement: Observable intermediate evidence
Turn-1 and turn-2 snapshots SHALL be retained if produced. v1 SHALL NOT score intermediate behavior or infer it from the final artifact. Any future intermediate scoring SHALL require versioned expectations and observable per-turn snapshots.

#### Scenario: Intermediate snapshots are missing
- GIVEN an endpoint cannot expose a turn-1 or turn-2 artifact copy
- WHEN the final output is evaluated
- THEN the unavailable intermediate behavior is recorded as unknown and SHALL NOT be inferred from the terminal artifact.

### Requirement: Separate result layers and lifecycle gates
Official score, mechanism score, efficiency/stability and anomaly attribution SHALL be recorded separately. S0–S3 completion SHALL NOT imply endpoint preflight or authorize a product run; S4 status SHALL be tracked per endpoint, and each endpoint must pass its applicable session, isolation and collection checks before an authorized product run.

#### Scenario: Local calibration completes before endpoint preflight
- GIVEN S0–S3 package and scorer calibration have completed
- AND no S4 endpoint evidence or run authorization exists
- WHEN lifecycle status is recorded
- THEN S4 remains pending, official score is not applicable, and no product score or run is created.

### Requirement: Distinct experiment identity and provenance
The implementation SHALL use the stable ID `CE-GOAL-REVISION-001` and preserve `CE-STATE-001` only as a source-candidate reference. It SHALL NOT overwrite or claim to revise Worker2's candidate.

#### Scenario: Candidate IDs overlap thematically
- GIVEN an existing candidate named `CE-STATE-001` measures related state behavior
- WHEN this experiment's goal-revision materials and records are created
- THEN they use `CE-GOAL-REVISION-001` and record `CE-STATE-001` as provenance only, leaving the source candidate intact.

### Requirement: Separate product errors from evaluator faults
Verified missing delivery SHALL be `product_delivery_error` with score 0. A malformed or structurally invalid product artifact SHALL be `product_output_invalid` and retain only the delivery-presence point. Evaluator-owned failures SHALL be `scorer_error` with a null score. Missing run-to-artifact evidence SHALL remain `unscorable` or `unknown` with null score.

#### Scenario: Product emits malformed output
- GIVEN the product run is verified and a final artifact is present but cannot be parsed as the required CSV
- WHEN the deterministic evaluator checks the artifact
- THEN it records `product_output_invalid` and awards only the delivery-presence point, without reporting `scorer_error`.

#### Scenario: Evaluator fails internally
- GIVEN the product artifact is available but the evaluator encounters an implementation exception
- WHEN scoring stops before producing a valid result
- THEN the outcome is `scorer_error` with a null score and is not attributed to product behavior.

### Requirement: Avoid duplicate rubric penalties
The rubric MUST avoid duplicate penalties. Record identity is scored in the record-set dimension; final category/status predicates are scored once in the final-predicate dimension; quantity/amount integrity excludes independently scored ID, predicate, header and sort behavior. Revoked-condition residual is a zero-point diagnostic so the same stale status is not charged twice. The denominator remains 10 for scoreable artifacts.

#### Scenario: One row violates multiple related checks
- GIVEN a row is present with an incorrect ID, wrong status and modified amount
- WHEN each score dimension is evaluated
- THEN each defect is charged only to its assigned dimension, while the revoked-condition diagnostic adds no points and the scoreable denominator stays 10.
