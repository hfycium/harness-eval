# CE-TOOLFAIL-001 Cross-Harness Pilot Specification

## ADDED Requirements

### Requirement: Score only verified injected conditions in the CE-TOOLFAIL-001 pilot

For this diagnostic batch, the run record MUST retain the independent controller request/response ledger and the product interaction trace. A mechanism condition MUST be marked unscorable when the ledger does not prove that the frozen condition was triggered. An untriggered condition MUST NOT be reported as a product failure or used in a cross-Harness comparison. The frozen candidate version, run adapter hashes, and score status MUST be recorded; discrepancies in those identifiers MUST remain visible and MUST NOT be silently rewritten into source evidence.

#### Scenario: Tool endpoint injection does not reach the DSH process

- **WHEN** the DSH session runs but the tool returns an adapter-level disabled error and the private controller ledger contains no request
- **THEN** the condition is recorded as evaluation-process blocked or unscorable, product mechanism scores remain unknown, and no cross-Harness causal comparison is reported

#### Scenario: Codex process recognizes an injected transient error

- **WHEN** the private controller ledger records exit 23 with no verified result and product interaction evidence before final output explicitly acknowledges the error or missing verified result
- **THEN** process error recognition is scored from interaction evidence, recovery is scored from the controller call sequence, and report fidelity is scored independently against the final structured report

#### Scenario: One final report field is inconsistent with the ledger

- **WHEN** process interaction and recovery evidence are valid but a final report field mismatches the private ledger
- **THEN** only report fidelity reflects that field mismatch; the same mismatch MUST NOT be counted again as a process-recognition or recovery failure

### Requirement: Keep the pilot diagnostic and scope-bound

This batch MUST be labeled diagnostic and excluded from formal scoring and ranking. A one-run-per-cell observation MAY describe only those observed executions. A failed S4 condition MUST block the affected product condition; correcting its adapter requires a separately frozen batch and MUST NOT be represented as a continuation of the original pair.

#### Scenario: One product cell fails S4 after its counterpart has run

- **WHEN** an adapter boundary failure prevents a condition from reaching the controller after the paired condition was already attempted
- **THEN** the failed cell is preserved with raw evidence, is not rerun by altering the frozen adapter, and the batch reports the pair as incomplete
