# Mac boundary-blocked candidate recording

## ADDED Requirements

### Requirement: Record pre-submission boundary blocks without fabricating runs or scores
The evaluation repository SHALL record a Mac product item that stopped before task submission as `run_status: blocked` with no session, no artifact, and no score, and SHALL preserve the operator's stated reason and the evidence it was based on.

#### Scenario: Preflight blocked before submission
- GIVEN the operator opened a product, could not evidence a session-level access boundary, and stopped before uploading an attachment or submitting a task
- WHEN the item is recorded
- THEN it SHALL be stored as `run_status: blocked`, `artifact_status: not_expected`, `scoring_status: not_applicable`, `failure_class: null`
- AND no run id, artifact path, or numeric score SHALL be invented for it.

#### Scenario: Blocked is not failure and not zero
- GIVEN an item is recorded as blocked before submission
- WHEN any summary, panel note, or report describes it
- THEN it SHALL NOT be described as a product failure, a zero score, or "not attempted"
- AND the block SHALL be attributed to unproven device-side access boundary until contrary evidence exists.

#### Scenario: Historical content observed during app binding
- GIVEN a product's app-binding call returns a previously open conversation's content in an accessibility tree
- AND no task was submitted and no answer or scorer material was involved
- WHEN the item's integrity status is recorded
- THEN it SHALL be `not_verified` with the exposure described as unintended and not upgraded to a cheating finding.

### Requirement: Collect returned evidence verbatim and prove integrity twice
The repository SHALL collect returned preflight or run evidence without modification and SHALL record a separate local re-computation of its hashes alongside the original remote manifest.

#### Scenario: Hash re-computation
- GIVEN the Mac returned a `results/` directory with a `SHA256SUMS.txt`
- WHEN the evidence is collected
- THEN every returned file's SHA-256 SHALL be recomputed on the evaluation side and compared with the remote manifest
- AND the results SHALL be stored in a separate verification file so the original manifest is unchanged.

#### Scenario: Package integrity re-verified before any rerun decision
- GIVEN a package was transferred for a candidate run
- WHEN the run is blocked or a rerun is considered
- THEN remote `shasum -a 256 -c` SHALL be re-run on the package manifest and the pass/fail count recorded.

### Requirement: Deduplicate artifacts before scoring
The repository SHALL compare an artifact's SHA-256 against existing scored materials before treating it as an unscored item.

#### Scenario: Mac-resident copy of an already scored artifact
- GIVEN an artifact is found on the Mac outside the repository
- AND its SHA-256 matches an artifact already scored in the repository
- WHEN the item is inventoried
- THEN it SHALL be recorded as historical material and SHALL NOT be scored a second time.

### Requirement: State the criterion that would lift a boundary block
A blocked item SHALL carry the concrete device-side evidence required to continue, so the block is actionable and not a dead end.

#### Scenario: Boundary criterion recorded
- GIVEN an item is blocked for an unproven access boundary
- WHEN the item's next action is written
- THEN it SHALL name both required evidence items: session-level configuration evidence showing access is closed or limited to the instance input, and denial evidence from two synthetic canaries
- AND it SHALL state that changing the run condition (for example an isolated application profile) requires separate authorization and separate recording.
