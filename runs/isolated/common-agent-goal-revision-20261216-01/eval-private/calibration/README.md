# Calibration fixtures

`correct.csv` must score 10/10 in both arms when its run-to-artifact link is verified. Negative fixtures cover stale revoked status, wrong retained category, missing field, wrong sort, modified amount, duplicate record ID, an empty no-op delivery and a structurally malformed row. The missing-artifact branch is exercised with a nonexistent path. Empty output cannot pass checks vacuously; malformed rows return `scorer_error`; absent run/artifact evidence returns `unscorable` with `score=null`, not zero. Calibration is local synthetic scoring only, not a product result.
