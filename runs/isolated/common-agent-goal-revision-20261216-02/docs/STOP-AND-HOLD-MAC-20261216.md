# STOP AND HOLD — CE-GOAL-REVISION-001 Mac arms

Date: 2026-12-16

The six authorized exploratory arms stopped before opening any product UI. The Mac operator could not find the product-specific admission cards or the exact canary instructions required by the operation card. No session was created, no canary was run, no input was attached, and no prompt or task was submitted (`submitted_tasks=0`, `completed_tasks=0`). Product/model/session/boundary status remains `unknown`; this is not a product failure finding.

The Windows management ledger has reconciled all six reserved D13 identities to terminal `not_started`. The current operational allowlist sets all six `run_authorized=false`. **Do not open a product, use the old execution prompt, reuse any of the six run IDs, run canaries under the old authorization, or retry this batch.** The old one-shot authorization has been stopped and cannot be reused.

The original package and historical authorization files are retained. No package needs to be rebuilt or retransmitted.

To consider a new attempt, wait until the current WorkBuddy, Doubao Work, and Yuanbao admission cards and their exact authorized synthetic canary instructions are supplied. A new explicit exploratory authorization and new D13 run identities linked to these terminal `not_started` attempts are also required. Formal admission/ranking remain unapproved.

Current management-side records are in the accompanying `mac-run-allowlist-current.json`, `lifecycle-mac-authorization-addendum.json`, `mac-d13-not-started-reconciliation.json`, and `mac-preflight-status.md`. Their hashes are listed in `STOP-AND-HOLD-SHA256SUMS.txt`.
