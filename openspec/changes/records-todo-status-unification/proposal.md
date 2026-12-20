# Proposal: Unify records-page statuses and make the todo view actionable

The evaluation records page and the unified todo view describe the same work at two levels,
but their presentation had drifted: one cell could report 30 different status wordings, some
scored runs read as “未评分”, TheAgentCompany matrices were mostly empty because every product
batch became its own row, and the todo view listed items without waiting category, acceptance
state, or traceable cross-batch conflicts.

## What changes

- One main status per record, limited to 通过 / 失败 / 未运行 / 未评分. Scope and anomaly labels
  (候选, 本地 x/y（非官方）, 题面歧义, 诚信未验证, 已中止, 原件产物格式阻塞, 已提交未完成) move to
  additional tags so they never replace the main status. 失败 keeps the neutral grey pill.
- Scored records keep their score even when the task is excluded or the product batch is old;
  a record is never rendered as 未运行/未评分 while it carries a pass/fail result.
- TheAgentCompany tasks render one row per task instead of one row per product batch, and each
  run surfaces the run id taken from its `run.json` evidence path. Tasks with no linked run at
  all show one task-level status block instead of five identical placeholders.
- Runs inside a cell are numbered (运行 1/2) and ordered scored → unscored → not run, with the
  historical preflight last, so repeats and cross-batch entries stay distinguishable.
- Excluded tasks stay at the bottom in a closed `<details>`, unchanged in classification.
- Totals show the four status counts, which makes the vocabulary verifiable at a glance.
- The todo view groups open work into 等待验收 / 等待Mac手动操作 / 等待评分 / 等待异常处理
  (+ 待执行), shows object, next action, owner, current blocker and acceptance state per card,
  keeps historical attempts in a separate disclosure, and lists cross-batch conflicts with
  both sources instead of picking a winner.

## Out of scope

- No changes to runs, scores, artifacts, task dispositions, or the collaboration service,
  SQLite schema, and dispatcher. Evidence files with lost characters are not rewritten.
