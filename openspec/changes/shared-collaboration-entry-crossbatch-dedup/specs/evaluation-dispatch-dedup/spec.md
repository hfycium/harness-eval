# evaluation-dispatch-dedup Specification

## Purpose

Prevent unmarked duplicate evaluation runs across batches while retaining explicit, auditable reruns.

## ADDED Requirements

### Requirement: Canonical evaluation identity

The dispatcher SHALL derive a stable identity from case ID/version, product, instance, input content hashes, prompt hash, and scorer policy/content hash. Wrapper paths and batch IDs SHALL NOT change content identity.

#### Scenario: Same package under a different wrapper path

- **WHEN** another batch points to byte-equivalent inputs, prompt and scoring policy for the same case/version/product/instance
- **THEN** it resolves to the same canonical identity

### Requirement: Unknown identity fails closed

The dispatcher SHALL mark incomplete or unreadable identity `identity_unknown` and SHALL NOT start a product process automatically.

#### Scenario: Required hash cannot be derived

- **WHEN** an identity field or source material is missing
- **THEN** the job is blocked before spawn with a precise missing-field reason
- **AND** it is not classified as a duplicate or unique

### Requirement: Duplicate runs are atomically blocked

The dispatcher SHALL atomically check and append a claim before starting any product process, across concurrent and prior batches.

#### Scenario: Existing exact identity without rerun authorization

- **WHEN** a prior run with the same canonical identity exists and no explicit rerun authorization is supplied
- **THEN** the new product process is not started
- **AND** the prior run ID is returned in the block reason

### Requirement: Authorized reruns preserve history

The dispatcher SHALL permit an exact-identity rerun only with a non-empty reason, authorizer, and `rerun_of` prior run ID matching the identity. It SHALL append a new ledger record linking the rerun to its predecessor.

#### Scenario: Authorized exact rerun

- **WHEN** all authorization fields validate
- **THEN** one new run claim is appended with the authorization and predecessor reference
- **AND** the prior run record remains unchanged
