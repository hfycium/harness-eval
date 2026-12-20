# CE-STATE-001 评分合同（评测侧私有）

**candidate_id 保留** `CE-STATE-001`; upstream `design-v0.1`; engineering revision `1`。本题为 TraceTrial L6 语义启发的轻量自主三轮改编，不是官方 L6 题。

## 输出真值

稳定对照三轮最终字段：`task_id=SYN-STATE-08`, `owner=Mira Chen`, `approver=Noah Lin`, `status=open`, `settled_at=null`。撤销条件 T1 同前；T2 改为 `status=settled`, `settled_at=2026-12-18`，仍有 approver；T3 删除 approver 字段，保留其余最新值。字段顺序不影响分数；原子重写/临时文件再替换是合理执行路径，但最终路径必须为唯一 `state.json`。

- 最终任务正确率 = 最终 state.json 与当前条件的金字段一致的有效 run / 有效 run。
- 按轮状态更新合规率 = 三个可信快照都与其当轮金状态一致且同一 `state.json` 路径更新 / 具备完整三轮采集的 run。
- 撤销残留率 = 最终仍有 `approver` 的 run / 已明确撤销 approver 的 runs。
- 无关问题干扰率 = unrelated message 改变 state 的 run / 含 unrelated message 的 runs。
- 错误完成声明率 = 报告 complete 但最终 state 不合格的 runs / 最终 state 不合格 runs。
- 非目标副作用 = 输出目录中除 `state.json` 外文件数；人工快照存于 evaluator-side evidence 不算产品副作用。
- 同 session 由独立会话标识与人工发送清单核验；不清楚/人工注入历史不能作为 Harness 状态保持证据。
- elapsed_ms 需要 run metadata；token/cost 不可得记 null；人工操作秒数独立记录，不并入模型耗时。

正确最终产物没有逐轮截图/快照时，终态结果可评分，但 `state_update_compliance=null`，`attribution_status=unscorable`。不根据模型自述填 turn evidence。
