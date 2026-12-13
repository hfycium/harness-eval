Purpose: Define a reusable, versioned task registry and run contract for preparing full benchmark suites, starting with TheAgentCompany 1.0.0's 175 task image directories: 174 scored tasks plus one example image. Static preparation and runtime validation are separate states.

## ADDED Requirements

### Requirement: Fixed benchmark task inventory

The evaluation project SHALL maintain a versioned inventory for every task in a selected benchmark release or source revision.

#### Scenario: Inventory a fixed TheAgentCompany release

- **WHEN** TheAgentCompany 1.0.0 is registered
- **THEN** the inventory SHALL contain one unique entry per task image directory from the fixed source revision
- **AND** SHALL distinguish official scored tasks from example/support images
- **AND** each entry SHALL identify its source revision and source task paths
- **AND** an unavailable or unverified field SHALL be represented as `unknown`, not inferred as fact

### Requirement: Per-task environment and scoring contract

Each task entry SHALL describe its task instruction, inputs, expected outputs, task image, service dependencies, initialization command, official evaluator identity, scoring shape, and runtime requirements when those facts are available.

#### Scenario: Task-specific details differ within a suite

- **WHEN** tasks use different services, files, tools, or evaluator rules
- **THEN** each task entry SHALL preserve its own contract
- **AND** the shared registry SHALL not imply that scoring rules or environment requirements are identical across tasks

### Requirement: Reusable evaluator invocation

The runner SHALL provide a shared invocation and result-capture contract for benchmark evaluators while preserving benchmark-specific evaluator behavior.

#### Scenario: Official task evaluator is available

- **WHEN** a task image exposes an official initialization and evaluation entrypoint
- **THEN** the runner SHALL invoke the pinned official entrypoint in the isolated task environment
- **AND** SHALL archive evaluator identity, invocation parameters, environment configuration identity, raw output, and per-checkpoint results
- **AND** SHALL keep project-supplemental checks in a separately identified score record

### Requirement: Static readiness is distinct from runtime admission

The registry SHALL distinguish metadata preparation, environment smoke, Harness admission, task execution, and scoring states.

#### Scenario: Task has only been statically prepared

- **WHEN** task metadata and evaluator references have been collected but no environment or product run has occurred
- **THEN** the task SHALL be marked `static_ready` or `unvalidated`
- **AND** SHALL NOT be marked runtime-admitted, passed, or scored

#### Scenario: Runtime dependency prevents evaluation

- **WHEN** an image, service, credential, product connection, or evaluator cannot be prepared
- **THEN** the run SHALL be marked `blocked` or `not_admitted` with its cause
- **AND** SHALL NOT be converted to a product task failure or zero score

### Requirement: Local adaptation score scope

The registry SHALL identify local adaptations and SHALL keep local structural checks, manual semantic review, and official benchmark scores as separate outcomes.

#### Scenario: A local checker covers only artifact structure

- **WHEN** a local adaptation checker validates file presence or document structure but does not reproduce the official semantic evaluator
- **THEN** the result SHALL report the covered structural checks and remaining manual review explicitly
- **AND** SHALL leave the official benchmark score `null`
- **AND** SHALL NOT label structural readiness as task success or an official score

#### Scenario: Evaluator has multiple checkpoints and some judges are unavailable

- **WHEN** a local adaptation reproduces only part of a fixed task evaluator
- **THEN** each checkpoint SHALL retain its own earned points, maximum points, and execution status
- **AND** unexecuted LLM or visual checkpoints SHALL remain unscored rather than being counted as zero
- **AND** the aggregate score SHALL remain incomplete until every required checkpoint has an evaluator result
- **AND** the record SHALL distinguish a local reproduction from a full official benchmark result

#### Scenario: A user selects a substitute local judge

- **WHEN** a substitute model or human reviewer evaluates a checkpoint instead of the pinned official judge
- **THEN** the score record SHALL identify the actual judge for each checkpoint
- **AND** SHALL report the result as a local reproduction or manual review
- **AND** SHALL NOT label it as the official evaluator score

#### Scenario: The evaluator checks a narrower condition than the task requires

- **WHEN** a chart predicate passes but the task also requires readable labels or other quality criteria that the evaluator does not inspect
- **THEN** the raw predicate result SHALL be retained
- **AND** any stricter quality gate SHALL be recorded separately with its own reason and score
- **AND** the project-facing quality-adjusted result SHALL reflect the unmet task requirement without rewriting the raw evaluator result

### Requirement: Harness entrypoint identity

The evaluation record SHALL identify the product and execution entrypoint separately.

#### Scenario: A product family has multiple execution routes

- **WHEN** a product is run through a CLI, desktop application, browser, or API route with different tools or control flow
- **THEN** each materially different route SHALL have a distinct Harness condition ID
- **AND** its result SHALL NOT be silently attributed to another route in the same product family

### Requirement: Evidence and score provenance

Every scored run SHALL link the task record, product condition, environment instance, artifact manifest, evidence manifest, and evaluator result by stable run ID and content hashes.

#### Scenario: Result lacks required evidence

- **WHEN** the evaluator cannot establish a result because an artifact or required evidence is missing or invalid
- **THEN** the score status SHALL remain `unknown`, `blocked`, or the evaluator's explicit invalid status
- **AND** SHALL NOT be represented as a confirmed task failure

### Requirement: Cross-suite reuse

Shared run, artifact, evidence, status, and reporting schemas MAY be reused across benchmarks; task contracts, environment launchers, and evaluator plugins SHALL remain benchmark-specific.

#### Scenario: A new benchmark is added

- **WHEN** a benchmark other than TheAgentCompany is registered
- **THEN** it SHALL declare its own source/version, task inventory, environment adapter, evaluator contract, and scoring rules
- **AND** SHALL reuse shared infrastructure only where its semantics match
