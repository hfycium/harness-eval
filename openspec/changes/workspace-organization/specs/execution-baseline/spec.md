## ADDED Requirements

### Requirement: Fingerprint and isolate execution baselines
Each supported execution endpoint SHALL have one machine-readable baseline that records project SSH configuration reference, fixed work root, owner/permissions, host runtime, product image digest, CLI version, runner path and SHA-256, model request/profile evidence levels, credential interface without secret values, input/output/trace contracts, and network/workspace isolation. A required experiment-specific version override MAY be used only when its reason and exact per-run fingerprint are recorded. Runner revisions SHALL be installed in new versioned paths and SHALL NOT overwrite historical runs or another worker's checkout.

#### Scenario: Select a versioned experiment override
- **WHEN** an experiment requires a product or Runner version different from the shared baseline
- **THEN** the run records the exact image digest and launcher hash, the baseline comparison, and the selection reason before execution

#### Scenario: Install a runner correction
- **WHEN** a Runner fix is deployed to an execution endpoint
- **THEN** it is placed in a new versioned directory, transferred with a SHA-256 manifest, verified remotely, and self-checked without a product/model request before it becomes eligible for an authorized run

#### Scenario: Preserve credential boundaries
- **WHEN** the baseline documents or uses a credential loader
- **THEN** only the secret name and loading interface are recorded; secret values are not copied to run packages, arguments, logs, or product-visible environments
