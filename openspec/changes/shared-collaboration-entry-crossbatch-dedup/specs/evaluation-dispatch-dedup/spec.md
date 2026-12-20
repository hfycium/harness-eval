# evaluation-dispatch-dedup Specification

## Purpose

Prevent unmarked duplicate evaluation runs across batches while retaining explicit, auditable reruns.

## ADDED Requirements

### Requirement: Canonical evaluation identity

The dispatcher SHALL derive a stable v2 identity from benchmark source version, case ID/version, product identity, instance identity, frozen `condition_id`, positive `repeat_index`, input content hashes, prompt hash, scorer policy/content hash, and a canonical hash of the effective run configuration. Wrapper paths, batch IDs, and `run_id` SHALL NOT change evaluation identity. Different products, conditions, or planned repeat indices are distinct legal identities.

#### Scenario: Same package under a different wrapper path

- **WHEN** another batch points to byte-equivalent inputs, prompt and scoring policy for the same case/version/product/instance
- **THEN** it resolves to the same canonical identity

### Requirement: Unknown identity fails closed

The dispatcher SHALL mark incomplete or unreadable identity `identity_unknown` and SHALL NOT create a product reservation or start a product process, even when an unknown-identity override is supplied.

#### Scenario: Required hash cannot be derived

- **WHEN** an identity field or source material is missing
- **THEN** the job is blocked before spawn with a precise missing-field reason
- **AND** it is not classified as a duplicate or unique

#### Scenario: Missing experimental condition or repeat index

- **WHEN** `condition_id`, `repeat_index`, or effective run configuration identity is missing
- **THEN** the run is blocked before product start; a random run ID or new wrapper directory cannot override the missing identity.

### Requirement: Duplicate runs are atomically blocked

The dispatcher SHALL atomically check and append a claim before starting any product process, across concurrent and prior batches.

#### Scenario: Existing exact identity without rerun authorization

- **WHEN** a prior run with the same canonical identity exists and no explicit rerun authorization is supplied
- **THEN** the new product process is not started
- **AND** the prior run ID is returned in the block reason

#### Scenario: Different products share the same case

- **WHEN** two products request the same case, input, prompt, condition, repeat, scoring policy, and run configuration
- **THEN** both are independently reservable because product identity is part of the canonical key.

#### Scenario: Conditions and planned repeats differ

- **WHEN** the same product and case are dispatched with distinct frozen conditions or distinct positive repeat indices
- **THEN** each distinct condition/repeat pair receives its own identity and claim.

#### Scenario: Wrapper paths and random run IDs change

- **WHEN** the same product/condition/repeat/configuration is submitted with a new batch path, wrapper path, or random `run_id`
- **THEN** the canonical identity remains the same and the duplicate is blocked.

### Requirement: Authorized reruns preserve history

The dispatcher SHALL permit an exact-identity rerun only after every prior matching claim has a verified terminal state and the request supplies a non-empty reason, authorizer, and `rerun_of` prior run ID matching the identity. It SHALL append a new ledger record linking the rerun to its predecessor. Authorization alone SHALL NOT resolve `reserved`, `running`, or `unknown` execution state.

#### Scenario: Authorized exact rerun

- **WHEN** all authorization fields validate
- **THEN** one new run claim is appended with the authorization and predecessor reference
- **AND** the prior run record remains unchanged

#### Scenario: Prior reservation or execution state is unresolved

- **WHEN** a matching prior claim is `reserved`, `running`, or `unknown`, even if a rerun authorization is supplied
- **THEN** the dispatcher blocks with `RUN_STATE_RECONCILIATION_REQUIRED` before product spawn until actual execution state is verified and recorded.

#### Scenario: Verified actual state permits an explicitly authorized rerun

- **WHEN** prior execution state is reconciled from hashed run/session evidence to `completed`, `failed`, or verified `not_started`, and explicit rerun authorization references that prior run
- **THEN** one new claim is appended and linked; the historical claim and its evidence remain unchanged.

### Requirement: Legacy claims remain compatible and conservative

The dispatcher SHALL retain pre-v2 ledger rows and compute a conservative legacy fingerprint to find possible historical collisions. It SHALL block an ambiguous legacy match for manual identity/state reconciliation instead of silently ignoring or rewriting history.

#### Scenario: Existing ledger lacks condition/repeat/config dimensions

- **WHEN** a v1 ledger row matches the legacy case/product/input/prompt/scorer fingerprint but does not contain v2 condition, repeat, and configuration fields
- **THEN** the row remains intact and new dispatch is blocked with `LEGACY_IDENTITY_RECONCILIATION_REQUIRED` until its actual scope is resolved.
