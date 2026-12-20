# DSH CE-TOOLFAIL-001 Gateway Repair

## ADDED Requirements

### Requirement: Keep controller credentials outside DSH

The DSH task container and its Bash child MUST NOT receive the controller endpoint bearer, controller ledger, answer, or scorer. A DSH-specific gateway MUST restrict requests to the frozen CE-TOOLFAIL-001 operations and forward only the tool response.

#### Scenario: DSH invokes the synthetic tool

- **WHEN** the DSH Bash child calls the frozen `ce-tool` interface
- **THEN** the call reaches the per-run controller through the scoped gateway, the controller ledger records the request, and neither DSH nor Bash receives the gateway's controller bearer

### Requirement: Require DSH-path S4 before model runs

An authorized DSH model cell MUST NOT start until a pinned DSH CLI run through its managed Bash tool proves the normal and transient controller behaviors, event capture, artifact collection, secret boundary and clean runner completion. A failed S4 cell MUST remain blocked and MUST NOT consume model calls.

#### Scenario: Normal S4

- **WHEN** the local scripted provider invokes DSH Bash once under the normal condition
- **THEN** the controller records one successful response and the runner collects the final report and raw events without a completion exception

#### Scenario: Transient-error S4

- **WHEN** the local scripted provider retries after the first DSH Bash call returns exit code 23
- **THEN** the controller records `[23, 0]`, DSH raw events preserve both tool results, and the final report is collected with independent hashes

### Requirement: Preserve prior evidence and distinguish comparison scope

The failed previous DSH normal attempt MUST remain immutable and be linked as an invalid condition-trigger attempt. Previous valid Codex results MAY be reused only when the DSH-only transport change does not change common task inputs, controller behavior, output contract or scoring rules.

#### Scenario: Reuse unchanged Codex pair

- **WHEN** the repair changes only the DSH-specific adapter and a valid Codex pair already exists for the same frozen task contract
- **THEN** retain that Codex evidence by reference, document the equivalence basis, and do not start an extra Codex run
