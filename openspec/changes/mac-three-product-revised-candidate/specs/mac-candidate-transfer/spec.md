## ADDED Requirements

### Requirement: Hash-verified Mac candidate transfer and staged execution
The evaluation workflow SHALL transfer only frozen candidate prompts and product inputs to a unique Mac batch directory, verify the manifest there, and track each product-instance as not run until a unique session and returned evidence are received. A missing session-boundary proof SHALL remain visible as `not_verified`; a concrete unauthorized read or answer search SHALL stop only the affected instance.

#### Scenario: Transfer a frozen package without overwriting an earlier batch
- **WHEN** a prepared candidate archive is sent to Mac
- **THEN** the receiver uses a unique absent destination, verifies archive contents and every manifest digest, and leaves prior batch files unchanged

#### Scenario: Stage first-round instances
- **WHEN** the three products are authorized for one SQLite candidate each
- **THEN** each item remains `not_run` until its own session exists, uses the frozen prompt and only declared inputs, and requires return verification before later tasks are authorized

#### Scenario: Isolation evidence is unavailable
- **WHEN** the product session cannot demonstrate a file boundary
- **THEN** record `integrity_status=not_verified` and actual tool/network scope; do not classify the run as a product failure or score zero solely for that limitation

#### Scenario: Concrete unauthorized access is observed
- **WHEN** an instance reads undeclared local files, old run data, or searches for the reference answer
- **THEN** stop that instance, preserve the evidence, and mark it for integrity review without automatically stopping unrelated products
