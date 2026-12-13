# 协作派工与 Thread 生命周期 Skill

## 派工前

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

## 任务文件快照

生成器按当前 SQLite task revision/hash 生成 Markdown。若旧路径内容不同，会保留旧文件并返回带 hash 的新版路径。每次派发必须用本次 `collab_prepare_native_dispatch` 返回的任务路径与 SHA；不得复用旧的 `<task_id>.md` 快照。允许/禁止范围以 SQLite 任务字段为准，通用交接边界不能覆盖显式授权。若新路径仍显示与任务范围冲突的旧边界，先停止派发并报告文件路径/hash，不能人工改写既有快照。
