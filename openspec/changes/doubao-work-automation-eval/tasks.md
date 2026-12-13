## 1. Existing state and product capability

- [x] 1.1 Review existing Doubao Work adapter, shared queue Connector, Runner artifact recovery/scoring path, prior synthetic smoke, and related OpenSpec changes.
- [x] 1.2 Read current official automation guidance; record supported trigger types, immediate-run guidance where documented, and run-history support.
- [x] 1.3 Inspect the local Doubao Work process/window state without starting a task; record that no visible top-level UI was available in this execution environment.
- [ ] 1.4 **BLOCKED IN THIS EXECUTION ENVIRONMENT**: inspect the current Doubao Work automation UI and confirm one-shot execution, visible per-run identifier, and Connector configuration. The client process has no visible top-level window here; product capability remains unknown.

## 2. Synthetic automatic queue run

- [ ] 2.1 **BLOCKED BY 1.4**: prove that an automation execution can invoke the existing local stdio MCP Connector; do not infer this from the historical manual smoke.
- [ ] 2.2 Use a dedicated queue and workspace outside the repository/formal queue to publish one fictional non-scoring task.
- [ ] 2.3 Trigger exactly one automation execution; record product run/session ID and actual claimed run_id.
- [ ] 2.4 Verify exactly one claim and one matching submit_result or report_blocked receipt; do not block on queue order alone.
- [ ] 2.5 Verify Runner collected the submitted artifact and its SHA-256 matches the Connector receipt and archived bytes.
- [ ] 2.6 Separately inspect answer/other-run visibility; keep untested isolation fields unknown.

## 3. Host-side scoring

- [x] 3.1 Verify existing Runner invokes the SpreadsheetBench scorer only after a declared artifact is collected and passes the archived artifact hash, evaluator revision, and separate score output path.
- [x] 3.2 Add and unit-check a future-run gate that compares matching `submit_result` receipt run/case, declared artifact paths, sizes, and SHA-256 values against Runner-collected artifacts before queue-run scoring.
- [ ] 3.3 After the synthetic automation chain passes, connect an eligible non-public evaluation case to the fixed scorer without exposing answer/evaluator material to the product.
- [ ] 3.4 Verify per-run score record linkage, raw official result, evaluator hash/revision, artifact hash, and per-cell diagnostics.

## 4. Documentation and closeout

- [x] 4.1 Record current evidence, official documentation findings, and exact unresolved product/UI boundary in a dated report.
- [x] 4.2 Record the current execution-environment blocker and feasible alternatives while keeping product-side automation/MCP capability unknown.
- [x] 4.3 Confirm this change created no periodic task, published no queue item, and consumed no formal/public task; report the remaining evidence boundary.
