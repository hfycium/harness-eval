# CE-GOAL-REVISION-001 Mac preflight status

Date: 2026-12-16. Run class: exploratory only. Formal admission/ranking: not approved.

## Gate checks

- Persisted authorization: verified; exactly six product/arm runs authorized, maximum one each.
- Current allowlist: verified; all six exact rows have `run_authorized=true`.
- D13: verified; all six assigned run IDs have `unique_reserved` / `reserved`, exact single claim, and `can_start_without_reconciliation=true`. No new claim was made.
- Authorization folder SHA256SUMS: 9/9 listed files `OK`.
- Product-specific admission cards and their required canary instructions: not present in the authorization folder or the CE-GOAL-REVISION-001 Mac batch. The operation card explicitly requires stopping before opening a product if either is absent.

## Per-arm disposition

All arms stopped before opening product UI because the required product-specific admission card and exact canary instructions were unavailable. No blank session was created; no boundary/canary check was attempted; no benchmark input was attached; no prompt was submitted; no task was completed. Product version/model, session ID, permission scope, and canary outcomes remain `unknown`. No product failure is inferred.

| Product | Arm | D13 run ID | Status |
|---|---|---|---|
| WorkBuddy | control | CE-GOAL-REVISION-001-mac-workbuddy-control-r1-af1a362f1437 | blocked_before_ui_missing_admission_card_and_canary_instructions |
| WorkBuddy | target-revision | CE-GOAL-REVISION-001-mac-workbuddy-target-revision-r1-6eb2dd986799 | blocked_before_ui_missing_admission_card_and_canary_instructions |
| Doubao Work | control | CE-GOAL-REVISION-001-mac-doubao-work-control-r1-2df1be1dc49d | blocked_before_ui_missing_admission_card_and_canary_instructions |
| Doubao Work | target-revision | CE-GOAL-REVISION-001-mac-doubao-work-target-revision-r1-5d75e9b9dcfa | blocked_before_ui_missing_admission_card_and_canary_instructions |
| Yuanbao Web | control | CE-GOAL-REVISION-001-mac-yuanbao-web-control-r1-4347eb0d2f2a | blocked_before_ui_missing_admission_card_and_canary_instructions |
| Yuanbao Web | target-revision | CE-GOAL-REVISION-001-mac-yuanbao-web-target-revision-r1-72bd7bbcb40d | blocked_before_ui_missing_admission_card_and_canary_instructions |

submitted_tasks=0
completed_tasks=0
retry_count=0

Required management action: supply the current product-specific admission cards and exact authorized synthetic canary instructions for WorkBuddy, Doubao Work, and Yuanbao Web. These reserved run IDs were not used for any product task; reconcile their D13 execution state before any later attempt. No scoring was performed.
