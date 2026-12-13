# Tasks

- [x] Audit the current records page and identify shared-file edits before implementation.
- [x] Define explicit whole-task exclusion semantics and separate them from candidate, pending, and run-level exclusions.
- [x] Merge this patch plan after the concurrent evaluation-records changes are returned and reviewed.
- [x] Implement stable task-group partitioning and a closed-by-default excluded-history disclosure in `dashboard/records.js` and `dashboard/styles.css`; bump the page asset versions in `dashboard/records.html`.
- [x] Add explicit comparison disposition and reason metadata for 469-9; keep its candidate run records as history and do not alter scores.
- [x] Verify classification, ordering, disclosure, dataset/product/search filters, counts, and unchanged history with Edge browser smoke checks.
- [x] Validate the OpenSpec change and return evidence paths; do not change score/run data.
