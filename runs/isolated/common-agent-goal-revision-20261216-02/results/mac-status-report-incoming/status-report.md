# CE-GOAL-REVISION-001 Mac status

Date: 2026-12-16 (Asia/Shanghai)
Scope: exploratory authorization requested for WorkBuddy, Doubao Work, and Yuanbao Web; each `control` and `target-revision` arm at most once. Formal admission remains unapproved.

## Transfer verification

- Six package `SHA256SUMS.txt` files checked: all 30 payload entries reported `OK`.
- Six `TRANSFER-MANIFEST.json` files checked: six entries each; 36 entries total; no listed file missing and no size or SHA-256 mismatch.
- No package contents beyond the permitted package files and manifests were inspected for scoring or answers.

## Authorization gate

The attached Mac execution instruction requires both separate written authorization and a current matching allowlist row with `run_authorized=true` before any product UI is opened. The attached instruction's allowlist snapshot lists all six rows as not authorized. The user's later message explicitly authorizes one exploratory run per product/arm, but the current authoritative allowlist rows could not be located or verified. Therefore the two authorization sources cannot be confirmed to agree.

No product UI was opened. No blank sessions or canaries were created. No task input was attached and no prompt was submitted. No product failure or score is recorded.

## Per-arm status

| Product | Arm | Status | Reason |
|---|---|---|---|
| WorkBuddy | control | not_started_authorization_unverified | Current allowlist row `run_authorized=true` not verified; attached snapshot says false. |
| WorkBuddy | target-revision | not_started_authorization_unverified | Current allowlist row `run_authorized=true` not verified; attached snapshot says false. |
| Doubao Work | control | not_started_authorization_unverified | Current allowlist row `run_authorized=true` not verified; attached snapshot says false. |
| Doubao Work | target-revision | not_started_authorization_unverified | Current allowlist row `run_authorized=true` not verified; attached snapshot says false. |
| Yuanbao Web | control | not_started_authorization_unverified | Current allowlist row `run_authorized=true` not verified; attached snapshot says false. |
| Yuanbao Web | target-revision | not_started_authorization_unverified | Current allowlist row `run_authorized=true` not verified; attached snapshot says false. |

submitted_tasks=0
