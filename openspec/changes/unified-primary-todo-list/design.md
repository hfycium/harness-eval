# Design

The service builds the todo response on demand from two existing authorities: the SQLite collaboration snapshot and bounded `runs/review/**/work-items.json` bundles. The response is not persisted. Every evaluation item includes source file and batch ID. Items sharing case/version/product/instance are grouped; divergent run, stage, scoring, or next-action state is labeled `reconciliation_required` and all source rows remain visible.

The scanner rejects paths outside the repository, symbolic-link escapes, oversized bundles, and malformed JSON. It does not expose arbitrary file reads. The endpoint is GET-only and uses the existing local browser session.

Collaboration task records gain an optional `todoCategory` property (`personal` or `collaboration`) through the existing JSON task payload; old rows without it project as `collaboration`. No SQLite schema change is needed. The board's Todo view is a projection; existing collaboration task management and evaluation records navigation remain intact.

Task handoff generation must not reintroduce a blanket read-only instruction. Existing already-materialized task files remain immutable historical snapshots; only newly generated/revisioned handoffs use the current scope-aware template.
