# evaluation-attribution Specification

## ADDED Requirements

### Requirement: Explain evaluation outcomes with evidence-based attribution

Every material score difference, execution anomaly, integrity decision, and report-critical case MUST record the earliest evidence-supported deviation, evidence references, responsibility category, competing explanations, confidence, and disposition. Harness attribution MUST require direct call-chain evidence or a reproducible targeted test. When evidence cannot distinguish causes, the result MUST remain undetermined and identify a discriminating follow-up check.

The responsibility category MUST be one of `model`, `harness`, `product_overall`, `tool_environment`, `task`, `scorer`, `evaluation_process`, or `unknown`. A record MAY include multiple contributing factors with primary/secondary roles. Integrity status MUST be recorded separately. A case record MUST state expected and actual behavior, direct and possible deeper causes, ruled-out and unresolved factors, and a suggested control-variable test. A score alone or a shared model name MUST NOT establish Harness causality.

#### Scenario: A scoring anomaly may come from the evaluator

- **WHEN** the returned artifact is valid but the scorer rejects or misreads it
- **THEN** the review records the scorer as a candidate cause, preserves the original score, and determines whether to rescore the same artifact or rerun based on run validity

#### Scenario: Evidence does not identify the responsible layer

- **WHEN** multiple explanations remain plausible after reviewing available logs and artifacts
- **THEN** the attribution remains undetermined, lists unresolved explanations, and specifies the smallest next check that can distinguish them

### Requirement: Track independent evidence review accurately

Material attribution and integrity conclusions MUST distinguish machine verification, independent AI review, and human review. A review MUST identify reviewer type, evidence scope, whether the review was blind to the initial conclusion, the independent conclusion, disagreements, and adjudication. Planned reviews MUST NOT be reported as completed, and AI review MUST NOT be represented as human review.

Independent AI review MUST use a context that does not inherit the initial analysis. The reviewer MUST receive only the task, run conditions, scoring rule, and necessary raw evidence references; the initial attribution and dashboard summaries MUST be withheld until the reviewer submits an independent judgment. Machine checks MUST cover run/session identity, input/prompt/artifact hashes, scorer revision/hash, and score-to-artifact linkage. Human review MUST remain separately recorded when explicitly required by an official evaluation rule or assigned by the primary conversation to resolve a material dispute; this change MUST NOT impose a blanket human-review gate for every cheating status, report-critical case, or AI disagreement.

#### Scenario: No blanket human-review gate

- **WHEN** a supported integrity conclusion has complete machine evidence and applicable independent AI/source cross-checks, and no official rule requires a human reviewer
- **THEN** the work item proceeds to dashboard synchronization and primary acceptance without waiting for an additional human-review step

#### Scenario: An official rule requires a human reviewer

- **WHEN** the cited official evaluation rule explicitly requires human review
- **THEN** the work item records the rule reference and remains pending until a human reviews the source evidence

#### Scenario: Independent reviewer assesses a report-critical case

- **WHEN** a reviewer who did not produce the initial attribution receives the task requirements and source evidence without the initial conclusion
- **THEN** the reviewer records an independent assessment before the assessments are compared

#### Scenario: Blind review cannot be guaranteed

- **WHEN** the reviewer has seen the original conclusion or the evidence package exposes it
- **THEN** the review is marked non-blind and is not described as blind validation

#### Scenario: Initial materials are missing

- **WHEN** a requested legacy case is represented only by a prior conclusion and the original run evidence cannot be located
- **THEN** the reviewer records the claim as unconfirmed, cites the missing source material, and does not adopt the prior conclusion as independent evidence

#### Scenario: Multiple causal layers remain plausible

- **WHEN** a product artifact differs from the expected result but internal call-chain evidence is incomplete
- **THEN** the record may identify a product-level observation while leaving model, Harness, environment, and task causes unresolved, and proposes a test that changes only a discriminating variable
