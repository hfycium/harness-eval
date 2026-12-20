# Design

All new materials live under `runs/review/teacher-remediation-20261218/`. The package consumes the frozen 15-instance audit and existing review kit as read-only inputs. A script computes six scoring variants from a compact, explicit fixture and writes CSV and JSON. The stage A packet excludes products, outputs, answers, prior scores, and teacher feedback. Stage B carries anonymized filename copies and records source and copy hashes. The mapping and comparator are released only after independent judgments are locked.

The package distinguishes original delivery validity from parser compatibility and diagnostic repair. A repaired copy never replaces the submitted original. No score is assigned when the evidence cannot establish the product artifact's content, unless a pre-registered task rule explicitly classifies the delivery as failed.
