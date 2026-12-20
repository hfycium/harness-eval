# spreadsheet-recalc-scoring Specification

## ADDED Requirements

### Requirement: Recalculated values are a local candidate content score, never an official score

For spreadsheet tasks whose pinned upstream comparator only reads cached values and does not recalculate, the evaluation side MUST be able to produce an independent recalculation-based content judgment. Such a judgment MUST be labelled a local candidate score (非官方), MUST keep `official_benchmark_score` as `null`, and MUST NOT overwrite, replace, or be merged with any official or historical score. A local candidate score MUST NOT by itself promote a task into the five-product comparison set or produce task-level rankings; admission to the shared matrix requires the task's own admission process.

#### Scenario: Comparator cannot distinguish formula semantics

- **WHEN** the pinned comparator reads only cached values and an artifact carries correct formulas without caches
- **THEN** the evaluation side may produce a local candidate score from an independent recalculation while keeping the original comparator result and `official_benchmark_score = null` unchanged

#### Scenario: Candidate result must not reopen admission

- **WHEN** only a subset of products has valid artifacts for the task
- **THEN** the task stays in its current admission state (for example excluded or candidate) and the candidate scores are shown as "本地重算候选（非官方）" until the task is formally admitted

### Requirement: Formula delivery is part of the contract; only accepted formula shapes pass

For a task whose subject matter is a formula, a content pass MUST require a formula whose references cover the same data region as the reference, not merely matching numbers. Structured table references and absolute/relative range references covering the identical data body are both accepted. An artifact with correct numbers but no formula MUST be recorded as `values_ok_formula_needs_review` and MUST NOT be reported as passed. Formulas referencing table headers (for example `[[#Headers]]`), wrong functions, or ranges that do not cover the data body MUST be rejected with the offending shape recorded.

#### Scenario: Values only, no formula

- **WHEN** the graded cells contain the reference values but no formula
- **THEN** the record reports `values_ok_formula_needs_review` and is not counted as a pass

#### Scenario: Equivalent absolute range

- **WHEN** a formula addresses the same data body through absolute ranges instead of structured references
- **THEN** the scorer accepts it as an equivalent shape and records the classification in the score record

#### Scenario: Broken header reference

- **WHEN** the formula resolves to the table header row instead of the data body
- **THEN** the scorer rejects the formula and records the broken-reference verdict with the formula text

### Requirement: Cache state must never decide a content verdict on its own

A missing cache, a stale cache, or a correct-looking cache on top of a wrong formula MUST NOT determine the content verdict. The scorer MUST recalculate in a pinned engine and compare recalculated values against the reference, and MUST record the pre-existing cache state (missing / stale / matching) separately from the content verdict.

#### Scenario: Missing cache with correct formula

- **WHEN** the artifact's formulas are accepted but the graded cells carry no cached values
- **THEN** recalculation supplies the values and the artifact may pass, with `cache_missing_before` recorded

#### Scenario: Stale cache with correct formula

- **WHEN** a correct formula carries cached values that differ from the recalculation
- **THEN** the recalculation decides the verdict and the stale cells are listed under `cache_stale`

#### Scenario: Wrong formula with reference-looking cache

- **WHEN** an unacceptable formula carries cached values equal to the reference
- **THEN** the artifact fails the formula check and the cache cannot produce a pass

### Requirement: Unreadable artifacts and evaluator failures are distinct

When the submitted artifact cannot be read as a valid OOXML workbook, the scorer MUST return a structured `delivery_error` record with the failing phase, exception type, and message; it MUST NOT crash without a record or assign a content score. Failures reading the frozen input or reference answer, and failures in the recalculation engine or runtime, MUST be returned as `evaluation_error`, not attributed to the submitted artifact. Error records MUST preserve available input, answer, artifact, engine, and profile hashes and MUST keep the official score null.

#### Scenario: Corrupt artifact package

- **WHEN** the submitted artifact is not a ZIP/OOXML package or has malformed required OOXML members
- **THEN** the scorer returns `delivery_error` with the artifact package read phase and exception details, and does not raise an uncaught package parsing exception

#### Scenario: Corrupt frozen input or reference answer

- **WHEN** the frozen input or answer workbook cannot be read
- **THEN** the scorer returns `evaluation_error` identifying the failing input role and does not label the product artifact as a delivery failure

#### Scenario: Recalculation engine failure

- **WHEN** LibreOffice, profile restoration, or recalculated output reading fails
- **THEN** the scorer returns `evaluation_error` with the recalculation phase and does not emit a pass/fail content verdict

### Requirement: Input rewrites are separated from formula errors

When recalculated values on the artifact's own data differ from the reference, the scorer MUST run a counterfactual recalculation of the artifact's formulas on the frozen input. If the counterfactual reproduces the reference values, the record MUST attribute the difference to the input rewrite (`fail_input_rewrite`) and MUST NOT report it as a formula error, model inability, or integrity violation. Material input differences MUST be listed cell by cell.

#### Scenario: Month-start cell rewritten

- **WHEN** an input cell that shifts the grading window was changed in the artifact, and the artifact's formulas recalculate correctly on the frozen input
- **THEN** the verdict is `fail_input_rewrite` with the changed cells enumerated, and no cheating or zero-score adjustment is applied

#### Scenario: Differences persist on frozen input

- **WHEN** the artifact's formulas also fail to reproduce the reference on the frozen input
- **THEN** the verdict reports a formula/value failure rather than an input problem

### Requirement: The recalculation engine must be pinned and reproducible

Recalculation-based scores MUST record the engine version string, the engine binary hash, and a reproducible profile fingerprint. The profile fingerprint MUST come from a frozen post-init profile snapshot that pins the "recalculate on load = always" switches; the engine MUST restore that snapshot into the live profile before every run, because the spreadsheet application rewrites its live profile copy during execution. Records MUST also state that recalculated values are validated against reference caches for the calibrated formula class only, and are not a general engine-equivalence claim.

#### Scenario: Engine fingerprint recorded

- **WHEN** a local candidate score is produced
- **THEN** the record contains the engine version, binary SHA-256, frozen profile SHA-256, and the pinned recalc switches

#### Scenario: Live profile drifts during a run

- **WHEN** the application rewrites its live profile file after a conversion
- **THEN** the next run restores the frozen snapshot first, and the recorded fingerprint stays the frozen snapshot hash

#### Scenario: Recalculation is proven, not assumed

- **WHEN** the engine's fitness for a task family is first established
- **THEN** a self-test removes cached values and shows they are reproduced by recalculation before any score relies on the engine

### Requirement: Freezing a recalculation scorer requires spec deltas, a fixed profile, and independent blind review

A recalculation scorer MUST stay labelled candidate until all of the following are complete: spec deltas for the scoring contract are accepted; the engine and profile fingerprint are fixed and reproducible; and an independent reviewer who did not construct the scorer or its calibration has run the calibration samples and the scored artifacts blind, submitted an independent judgment, and the results have been compared with the author's. Until then, panels MUST show "本地重算候选（非官方，独立复核待完成）" and MUST NOT present candidate verdicts as final conclusions.

#### Scenario: Calibration is self-constructed

- **WHEN** the calibration samples were built by the scorer's author
- **THEN** they count as calibration evidence only, and freezing still requires independent blind review

#### Scenario: Review pending

- **WHEN** any freezing precondition is incomplete
- **THEN** the panel label stays "本地重算候选（非官方，独立复核待完成）" with `official_benchmark_score = null`
