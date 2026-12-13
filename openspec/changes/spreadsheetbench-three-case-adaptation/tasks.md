# Tasks

- [x] Implement source validation and three-case generation for the official `sample_data_200` layout.
- [x] Ensure generated cases do not contain answer paths or answer bytes; emit evaluator-only answer index separately.
- [x] Implement strict task aggregation from three pinned official per-instance score records for one Harness.
- [x] Validate generator and aggregator with temporary synthetic fixtures, including duplicate case rejection.
- [x] Document exact commands, source revision/hash requirements, formula recalculation, and product-specific admission limitations.
- [x] Generate cases from the downloaded pinned source, with explicit exclusion record for invalid source task 55457; verify generated counts and hashes.
- [x] Record that five-product input admission, execution, recalculation, and result comparison are later evaluation work and are not inferred from static case generation.
