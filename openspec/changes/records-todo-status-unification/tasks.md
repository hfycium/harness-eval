# Tasks

- [x] Audit the records page and todo view with a real browser before changing anything; record row counts, status wordings, blank-cell density, duplicate run ids, encoding hits, console errors and broken links (`audit-before.json`).
- [x] Replace the text-regex summary pill with one main status (通过/失败/未运行/未评分), additive qualifier tags, and grey 失败 styling.
- [x] Fix scored-but-unscored records: 269-43 元宝 single-instance passes carry `rawScore`, and unscored workflow entries no longer inherit a sibling's scored label.
- [x] Collapse TheAgentCompany matrices to one row per task, derive run ids from `run.json` evidence, number multi-run cells, order runs scored → unscored → not run, and render no-run tasks as one task-level block.
- [x] Merge groups that lack a task id into the same titled task, remove the duplicate stock-analysis group, and normalise placeholder run ids.
- [x] Flag encoding-damaged evidence (`impairedEvidence` + evidence reader banner) and repoint the 565-19 WorkBuddy preparation rows to `MAC-RUN-CARD-v2.md` without editing the damaged files.
- [x] Add favicon links so the records/index/collaboration pages stop producing 404 console errors, and route the index nav to the unified `./collaboration.html` entry.
- [x] Rework the todo view: waiting categories, object/next action/owner/current blocker/acceptance per card, separate historical attempts, collapsible evidence, and a traceable cross-batch conflict section.
- [x] Verify with Edge headless at 1440×1000 and 390×844: status vocabulary, grey fail pill, group order, disclosure state, filters, product columns, evidence links, encoding banner, navigation, console errors, todo categories and conflicts (`verify-final.json`, 34/34 checks).
- [x] Keep both existing smoke suites green (`records-page-smoke.mjs`) and record before/after counts, screenshots and remaining gaps in `runs/review/records-todo-audit-20261214/README.md`.
- [x] Reconcile the 24 TheAgentCompany rows with missing parseable run metadata; link the three recoverable canonical `run.json` files, surface trusted session/local-run IDs with explicit prefixes, and preserve unarchived, stopped, and not-run states without synthesizing raw records.
