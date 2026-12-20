# 协作派工与 Thread 生命周期 Skill

## 派工前

0. Host 状态词判读（2026-12-15）：`codex_tui.read_thread` 返回 `notLoaded`（未加载进任何会话，无写入者）或 `active`；协作闸门把 `notLoaded` 与 `idle` 等价接受，原始状态词会记入 `thread_observation` 派发事件。`read_thread` 的 `turnLimit` 必须为 1-10；它会附带最新消息正文——正文约束只适用于非目标对话，目标对话的最新回复本来就是回传验收材料。

1. 用 `collab_get_task` 检查目标任务、Thread 绑定、revision 与 dispatch 历史。
2. 先确认同一 Thread 是否已有活动、状态未知、待回传、待验收或退回修改的任务。SQLite 的 `collab_prepare_native_dispatch` 在事务内执行最终闸门；工具返回 `THREAD_TASK_PENDING` 时，保留该阻塞原因，不改用另一个 task ID 试发。
3. 只有 `accepted` 或已按显式流程取消/对账的旧任务，才释放 Thread 给无关任务。幂等键重试只读回原 attempt，不重复发送。

## 回传和验收

1. 只将与当前 task ID、dispatch ID、Thread ID、当前 turn ID 和 response message ID 全部匹配的结果交给 `collab_complete_native_dispatch`。
2. completion 只进入 `submitted` / 待主对话验收。主对话先核证据，再 `collab_accept_result` 或 `collab_request_changes`。
3. 退回后仅续办同一任务：先在任务页明确恢复到执行中，再重新 materialize handoff 并派发。新 dispatch 有新的 ID/turn，并记录 `continuationOfDispatchId`；旧提交与事件保留。新版任务文件会包含上一轮摘要、产物和退回意见。
4. 不得将旧 result、其他 task、其他 turn 的结果贴到当前 task。发现冲突时停止提交并保留异常事件；不能以成功的工具响应代替匹配校验。

## Unknown、超时、重启和取消

- `unknown`、`interrupted` 或重启恢复出的 unknown 都保持 Thread 闸门；不得自动重发，也不得仅因客户端显示 idle 就猜测上次未执行。
- 只有主对话针对绑定的精确 Thread 重新核实为 `idle`，在 120 秒内传入 observation 时间、确认串 `CONFIRM_THREAD_IDLE_AND_CANCEL` 和具体理由，才可调用 `collab_cancel_unknown_native_dispatch`。取消只记录 fail-closed 终态，不发送消息。
- 被阻塞的原 task 可按看板显示的 `resumeStatus` 恢复。其他 task 在原任务验收或显式对账前不能接管该 Thread。
- 服务启动会将已死亡 owner 的非终态 dispatch 追加恢复事件并标为 unknown；先对账，不重发。

## 主对话默认连续推进

用户要求推进一批工作时，进入回合、收到结果、验收或退回、等待超时、恢复会话后均重新读取当前任务、派发事件和相关评测 work-item。状态询问只作进度更新，继续既定工作，除非用户要求暂停。执行对话只回传本项，不递归派工。

1. 先回收已完成回合，按 task、dispatch、Thread、turn、message 核对结果和证据。主对话逐项检查 submitted 的验收条件，满足则接受，缺项则写明原因退回原任务。保留指定真人裁决，禁止执行方自验。
2. 已发送且仍运行时，用 wait_threads 的 cursor 续等。超时后定向核对原回合，不重发。完成却缺结果时记录缺失并对账。状态不明按上文保护，仅阻塞相关 Thread。
3. 除非用户明确另行要求，同一 Thread 先回传、验收再发下一项。退回只续办原任务。已授权且绑定的任务按队列顺序处理，每次确认空闲并取得唯一可发送的 claim。缺队列工具时保留已有队列顺序，不绕过队列。草稿不自动转为授权。
4. 每次状态变化后重新扫描其他可推进项。评测工作按 advance-work-items.mjs 的建议核对证据和实际授权，优先处理可离线完成的回收、复核和评分。单项阻塞不结束整批。没有新任务但有可等待的执行时继续等待。
5. 全部完成、用户叫停或没有可安全继续的动作且无法继续等待时才收尾。记录未结任务 ID、最后确认状态、等待游标（如有）、阻塞依据、恢复条件与下一动作。恢复后先对账。没有已验证的后台触发器时，不承诺回合结束后自动运行。

## 手动通道（没有 Host 原生 Thread 工具时）

1. 先确认当前工具目录确实没有 send/wait/read；有原生工具时优先原生路径，手动通道只是替代。
2. `collab_prepare_manual_handoff` 需要 `CONFIRM_MANUAL_HANDOFF`、Worker 名称、新近 idle 观察；它复用同一个事务 claim 与 FIFO 队首校验，不发送消息。
3. 把返回的短提示词交给 Worker；完整要求留在 `runs/collaboration/manual/<dispatch>.handoff.md` 与任务文件里。
4. 回填用 `collab_submit_manual_result`（RESULT 块或 JSON，`CONFIRM_MANUAL_REPLY`），或写 `<dispatch>.result.md` 后 `manual-relay-cli.mjs submit`。
5. 回填只产生 `submitted`。主对话核验证据后再验收/退回；退回须先恢复原任务再生成新派发包（自动带 `continuationOfDispatchId`）。
6. 不要用人工回填伪造 turn/message，不要因为回填成功就跳过匹配与证据核对，不要自动验收。
7. 状态对账用 `collab_scan_manual_relay` 或 `manual-relay-cli.mjs scan --settled`；unknown 保持冻结，不重发。

## 任务文件快照

生成器按当前 SQLite task revision/hash 生成 Markdown。若旧路径内容不同，会保留旧文件并返回带 hash 的新版路径。每次派发必须用本次 `collab_prepare_native_dispatch` 返回的任务路径与 SHA；不得复用旧的 `<task_id>.md` 快照。允许/禁止范围以 SQLite 任务字段为准，通用交接边界不能覆盖显式授权。若新路径仍显示与任务范围冲突的旧边界，先停止派发并报告文件路径/hash，不能人工改写既有快照。
