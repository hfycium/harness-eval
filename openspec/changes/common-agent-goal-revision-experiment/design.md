# Design

- Use `CE-STATE-001` as provenance only; this is a distinct implementation experiment named `CE-GOAL-REVISION-001`, not an engineering revision of the source candidate.
- Input, prompts and product package are reproducible, synthetic and independent of product/vendor services.
- Paired normal control and target-revision arms have identical final effective requirements and three-turn cadence. Only target-revision requires revocation of an old condition.
- Evaluator-private expected answer and deterministic scorer remain outside product package/workspace.
- v1 scores terminal artifact only. Per-turn snapshots are collected for provenance but not scored. Any intermediate score requires a separately versioned rubric and observable per-turn evidence.
- Official score, mechanism score, efficiency/stability and anomaly attribution remain separate. Official score is not applicable; unknown telemetry is not zero.
- S0–S3 were implemented and calibrated before the task-specific exploratory authorization. The original DSH pair and initial Codex bwrap failure remain preserved in attempt01. The corrected Codex resume adapter passed a zero-model rootless/internal-network preflight and the authorized Codex pair completed in attempt02; the combined current result is recorded in `runs/isolated/common-agent-goal-revision-20261216-02/lifecycle.json` and `results/analysis-attempt03.json`. Six Mac packages remain prepared, hash-verified, and not authorized for product execution. Formal admission remains false.
