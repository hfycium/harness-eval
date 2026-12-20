# Proposal: Record Mac boundary-blocked candidate outcomes without inventing runs or scores

Record the 2026-12-14 SpreadsheetBench 565-19 WorkBuddy preflight outcome as a first-class, evidence-backed evaluation record: three instances blocked before submission, package integrity re-verified, returned evidence collected and hash-checked, and no run, artifact, or score created. Also re-verify that the six TheAgentCompany meeting-task Mac items and the other admitted-but-unrun / unscored material states are still correctly classified, so the main conversation can decide the next device-side action without re-running anything.

## Why

- The Mac operator ran a WorkBuddy preflight on 2026-12-14 14:01–14:02 CST and stopped at `blocked_boundary_unverified` for tc1–tc3. That outcome existed only on the Mac and in a chat, not in the repository.
- A blocked-before-submission outcome is neither a product failure nor a zero. Without a repo record it is easy to read the three empty cells as "not attempted" and queue a duplicate run of the same package.
- The batch needs a work-item state that machines and humans can both read, and a written statement of what evidence would lift the block.

## What changes

- New record directory `runs/review/mac-workbuddy-565-19-blocked-20261214/` holding the returned preflight evidence, a local SHA-256 re-computation, three schema-valid work items, and a README that states scope, root cause, and next action.
- Re-verification of remote package integrity for the 565-19 package (7/7) and the cross-harness synthetic package (12/12), recorded with the verifying command and time.
- A duplicate check on the Mac-resident `respondent_counts.xlsx` files proving they are the already-scored 2026-12-13 materials, so they are not scored twice.
- New OpenSpec change `mac-boundary-blocked-collection-20261214` with its own spec deltas and tasks.

## Out of scope

- No product task is launched, no session is created, no attachment is uploaded, no setting is changed on the Mac, and no retry of a blocked instance happens here.
- No score is produced, adjusted, or removed; `official_benchmark_score` stays `null` for 565-19 WorkBuddy.
- No dashboard, shared Runner, collaboration-service, or main-conversation coordination file is edited.
- No decision is taken on whether an isolated-profile run condition would be acceptable; that is the main conversation's call.
