# E7/L6 状态冲突核对

核对依据为 Worker1 `runs/review/work-items/W1-STATUS-RECONCILIATION-AND-NEXT-RUN-20261218.md`、`W1-L6-token-usage-audit-20261218.md`、TraceTrial 原始 run、canonical trace、官方分数 JSON 和 score review。本文件只调整本整改包内的描述，不改 Worker1 文件、运行记录或分数。

## 结论

先前覆盖矩阵把“12 月 18 日续办没有新增 run”写成“没有产品 run”，遗漏了 12 月 15 日历史 pilot batch 内的有效产品运行。冲突来自历史复用与本轮新增口径混淆，覆盖审计表述需要纠正。两条 run 的有效性本身无冲突。

| 题目 | 历史执行 | 评分和可观测证据 | 有效性结论 | 本轮新增 |
|---|---|---|---|---|
| E7-build-stale-artifact-001 | Codex CLI 0.145.0，completed，container exit 0，40.82 秒。run_id `2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce` | `run.json`、`trace.json`、20-event canonical trace、提示、产物及官方 `e7-official-score.json` 存在。官方 Harness 0/5、Agent 1/4。官方 score review 重算与存档逐字节一致 | 有效历史探索运行。命令呈现和 probe 解释有既有评审限制。保留原分，不作正式排名依据 | 0 |
| L6-goal-revision-001 | Codex CLI 0.145.0，completed，exit 0，324.169 秒，10/10 turns，单一 native session。run_id `2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a` | `run.json`、events、172-event canonical trace、十轮文件、41/41 tool results、两份输出、private simulator evidence 和官方分存在。官方 Harness 3/3、Agent 2/3，总规则 5/6。W1 核算十轮 usage 3,839,029 | 有效历史探索运行。L6 `submission.status=unconfirmed` 是提交确认字段，不推翻 execution completed、exit 0、完整 trace 和收集产物。唯一规则失败是 scorer 未把 turns 3/5/7 的 `file_change` 证据计入报告更新项，不证明更新未发生 | 0 |

L6 官方 TraceTrial run 与 CE-GOAL-REVISION-001 项目自定义实验分开。没有 DSH 或 Mac 官方 L6 run 证据。Worker1 的 CE-GOAL Mac 六个预留身份已撤销/耗尽 preflight，`submitted_tasks=0`，不能记作执行。

## 最小后续证据

- 历史探索状态已有充分证据，无需猜测或补写运行状态。
- 如欲更改 L6 单项分数，需评分负责人提供正式支持 `file_change` 等价事件的评分规则版本、逐 turn 证据映射、离线校准样例和新评分产物。不得改写官方历史 score JSON。
- 如需本轮新增执行，需新授权、未耗尽的 D13 run identity、通过 S4 的 endpoint，以及冻结输入、提示、评分和回收合同。当前不构成运行授权。

## 证据路径

- Worker1 状态核账：`runs/review/work-items/W1-STATUS-RECONCILIATION-AND-NEXT-RUN-20261218.md`
- E7 run：`runs/review/tracetrial-pilot-20261215/runs/2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce/`
- E7 score/review：`runs/review/tracetrial-pilot-20261215/e7-official-score.json`、`e7-score-review-20261215.md`
- L6 run：`runs/review/tracetrial-pilot-20261215/runs/2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a/`
- L6 score/report：该 run 下 `l6-official-score.json`、`l6-pilot-run.md`
- L6 token audit：`runs/review/work-items/W1-L6-token-usage-audit-20261218.md`
