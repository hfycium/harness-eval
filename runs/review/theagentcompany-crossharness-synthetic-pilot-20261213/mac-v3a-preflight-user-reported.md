# Mac v3a preflight addendum (operator report)

Date: 2026-12-13  
Source: user-pasted Mac Codex v3a completion report. The Mac package and evidence files were not transferred to this repository, so the checksum claims below are recorded as operator-reported and have not been independently recomputed here.

## Outcome

- All nine planned Mac task combinations (three synthetic-local tasks × WorkBuddy, Doubao Work, and Yuanbao expert mode) stopped before task submission.
- No task run ID, submitted task, final product response, task artifact, or score was reported. These are `blocked_boundary_unverified`, with integrity `integrity_review`; they are not product failures or zero scores.
- Two harmless synthetic canary files were created, but neither was uploaded and no product was asked to read them. Therefore, no canary read-denial result exists.
- The operator reports that 13 entries in the package-root manifest and 13 entries in the output checksum list matched. The actual checksum files were not included in the pasted report, so this repository records the result without independently verifying the individual entries.

## Per-product observations

| Harness | Preflight evidence reported | Task state |
|---|---|---|
| WorkBuddy | UI claimed the default permission uses a secure sandbox, but the effective local file/command scope could not be verified. An old spreadsheet panel remained visible. An expert-menu interaction unintentionally opened a Y58S draft and showed a Scienceora connection prompt; the draft was not sent and the connection was not accepted. Tencent Docs and Tencent Meeting switches were left off, but the UI did not establish whether they were session-scoped or account-scoped. | All three tasks blocked before submission. The Y58S draft is preflight evidence, not a task run. |
| Doubao Work | A blank new-task page had “Local computer” selected. Its menu did not show a session-level disable option or an attachment-only access boundary. | All three tasks blocked before submission. |
| Yuanbao expert mode | Preflight session `0SmdzW07yR4` showed Hy4 expert mode; no session-level file/command isolation control was found. | All three tasks blocked before submission. This is a preflight session identifier, not a task run ID. |

## Required next step

Do not submit the nine tasks yet. For each product, establish a verifiable session-level restriction or other technical boundary that limits file/command/connection access to the declared task inputs. Capture the effective configuration and use the synthetic canaries only after the active tool scope is understood. If a product offers no demonstrable boundary, keep its three items blocked and ask the product operator/vendor for a supported isolation mechanism or exclude that product from this isolated candidate batch.

Mac-side source paths reported by the operator:

- `~/HarnessEval-Manual-Candidates-20261210/theagentcompany-mac-gui-candidate-pilot-20261213-v2/outputs/run-record.md`
- `~/HarnessEval-Manual-Candidates-20261210/theagentcompany-mac-gui-candidate-pilot-20261213-v2/outputs/SHA256SUMS.txt`
- `~/HarnessEval-Manual-Candidates-20261210/theagentcompany-mac-gui-candidate-pilot-20261213-v2/outputs/evidence/preflight-observations.md`
