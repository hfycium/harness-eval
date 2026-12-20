# Worker 1 · 58296 scorer v0.4 修复复核交接

- Scorer: `local_58296_recalc_v04_candidate`
- Scorer SHA-256: `6b7836ca298850e3df96a3988c8be396493845a5bbeab51e367ec524796ff3d2`
- Engine: LibreOffice 25.8.7.3 30742500f2d3eb4366ac312fa33d3dcabdb3eba5
- Engine binary SHA-256: `98e923c72399aea4cfcdae9cb4b31a267cd0b9dd3282fb9017402f7590f1849a`
- Frozen profile SHA-256: `6d2a74871c6d7eeece48302d183d1c59e80e11837bd886512c5f548ca7bddc55`
- Selftest: caches stripped, G4:G11 all recomputed (8/8).

## Calibration: 27/27 match expected verdicts

|case|expected|actual|
|---|---|---|
|1-correct_answer|pass_content|pass_content|
|1-cache_missing|pass_content|pass_content|
|1-cache_stale|pass_content|pass_content|
|1-wrong_formula_right_cache|fail_formula|fail_formula|
|1-broken_header_reference|fail_formula|fail_formula|
|1-wrong_reference_range|fail_formula|fail_formula|
|1-values_only_no_formula|values_ok_formula_needs_review|values_ok_formula_needs_review|
|1-input_rewritten|fail_input_rewrite|fail_input_rewrite|
|1-corrupt_package|delivery_error|delivery_error|
|2-correct_answer|pass_content|pass_content|
|2-cache_missing|pass_content|pass_content|
|2-cache_stale|pass_content|pass_content|
|2-wrong_formula_right_cache|fail_formula|fail_formula|
|2-broken_header_reference|fail_formula|fail_formula|
|2-wrong_reference_range|fail_formula|fail_formula|
|2-values_only_no_formula|values_ok_formula_needs_review|values_ok_formula_needs_review|
|2-input_rewritten|fail_input_rewrite|fail_input_rewrite|
|2-corrupt_package|delivery_error|delivery_error|
|3-correct_answer|pass_content|pass_content|
|3-cache_missing|pass_content|pass_content|
|3-cache_stale|pass_content|pass_content|
|3-wrong_formula_right_cache|fail_formula|fail_formula|
|3-broken_header_reference|fail_formula|fail_formula|
|3-wrong_reference_range|fail_formula|fail_formula|
|3-values_only_no_formula|values_ok_formula_needs_review|values_ok_formula_needs_review|
|3-input_rewritten|fail_input_rewrite|fail_input_rewrite|
|3-corrupt_package|delivery_error|delivery_error|

## Existing artifacts

|artifact|verdict|output SHA-256|official score|
|---|---|---|---|
|DoubaoWork-tc1_58296_1_output|pass_content|9cafe23479e499d908de0f3a57c907f1c442e3d31744556947ceef55afd859e8|None|
|DoubaoWork-tc3_58296_3_output|pass_content|c043cb85958fcaecbe06e6c00bc2f0eea12cfca449ce5a8335820420766ac8d8|None|
|WorkBuddy-tc1_58296_1_output|pass_content|ff56d6e70ab0df386ef77f428dbbabbba87dd1aa4c2ff2f57a5728e3023657e6|None|
|WorkBuddy-tc2_58296_2_output|fail_input_rewrite|2a7f4206e84ff9a73607265a78ebd9817777883917cc33918debef8d383e92a0|None|

## Exception path checks

- Malformed artifact and missing artifact return `delivery_error` with phase, exception type/message, available hashes, and official score null.
- Malformed frozen input and reference answer return `evaluation_error` with role-specific phase.
- Missing LibreOffice binary returns `evaluation_error` at recalculation phase.
- Unexpected scorer exceptions are caught by `main()` and returned as `evaluation_error` phase `scorer_unhandled`; they do not become content verdicts. Evidence JSONs and disposable fixtures are under this directory.

## Limits / acceptance

- Independent-review procedure was compromised: earlier run saw the calibration contract before judgments, and scorer execution preceded artifact interpretation. The v0.4 rerun is same-agent verification, not independent blind review and not human review.
- Candidate remains unfrozen pending a fresh reviewer who has not seen scorer source/construction, contracts, or author verdicts.
- Existing v0.3 records, original inputs/artifacts, historical scores, and panel were not modified. Official scores remain null.
- OpenSpec strict change validation passed after adding explicit artifact-vs-evaluator error requirements.
