# Product automation triggered queue runs with host-side scoring

## Why

WorkBuddy and Doubao Work already have local queue connectors and Runner artifact collection, but their existing smoke runs were started manually. The WorkBuddy Open API route is unavailable for the current account because the required application access requires enterprise certification. The remaining WorkBuddy candidate is the client's one-shot local scheduler, but its controls and run-scoped status have not been verified. Doubao Work's automation entry and MCP availability within an automation execution have not been tested. There is also a Runner path for host-side SpreadsheetBench scoring, but it must be verified with these automation-triggered sessions before claiming the end-to-end flow.

## Scope

Implement and validate a one-run-at-a-time flow, in order: WorkBuddy, then Doubao Work. For WorkBuddy, use the local one-shot scheduler UI as the trigger; do not depend on the Open API for the current account. The trigger must start one independent run for the published task without requiring per-run Connector path edits. Each run may claim exactly one queue item, must use the actual returned `run_id`, and must end after `submit_result` or `report_blocked`. Runner collects declared artifacts; only after successful collection may the host invoke the pinned official scorer. Product automation must not be given answer or scorer paths.

First validate with an unscored synthetic task in a dedicated queue/workspace that is separate from the formal queue and benchmark data. Do not configure recurring schedules or run a public benchmark for this change. Record product run/session identifiers, connector receipts, artifact paths and hashes, Runner status, and scoring boundary.

## Non-goals

- No recurring or periodic schedule.
- No public benchmark task or modification to existing formal queue items.
- No claim that a new product conversation is a filesystem or Docker isolation boundary.
- No claim of blank-context execution or answer-directory isolation without direct evidence.
- No Open API integration or account-certification work in this change.
- No changes to historical records, scores, or artifacts.

## Acceptance

- WorkBuddy is completed and assessed before Doubao Work is started.
- Each product automation launch creates a verifiable independent run record/session identifier and can use the existing local MCP queue connector.
- The WorkBuddy local scheduler creates a distinct product run/session for each one-shot task and exposes run-scoped status and evidence; otherwise the scheduler path is not admitted for this flow.
- The synthetic run records one claim and one terminal submit/blocked receipt for the same returned `run_id`; Runner collects any submitted artifact and records its SHA-256.
- Scoring is host-side only, follows successful artifact collection, uses the fixed evaluator revision and a new score output directory, and links its dispatch/result to the run ID. The synthetic smoke itself remains explicitly unscored.
- No periodic task is left enabled; no public benchmark or formal queue task is consumed.
- Context isolation, filesystem access to answers/other runs, and complete blank-context behavior remain unknown unless independently verified.
