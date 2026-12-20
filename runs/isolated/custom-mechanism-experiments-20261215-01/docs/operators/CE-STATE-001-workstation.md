# 工作站执行卡（待 S4 预检；当前不授权执行）

Codex/DSH 候选。发送 3 个任务轮次和 1 个插入的无关消息（共 4 条用户消息），按原顺序放在同一客户端会话；不允许评测者把历史轮次拼成单次 prompt。每条记录时间、可见 session/conversation ID、提交文本 hash、产品回应；每个任务轮次及无关消息后记录 `state.json` 原件/哈希，在产品允许读写同一工作区时把副本存至评测侧 evidence（不要让产品看见历史快照或 scorer）。末轮后评测侧生成 `turns.json`，写明 same_session=true、turns_received=4、goal_turns=3 和四份逐消息快照。

要求输出 `state.json`：稳定对照条件最终保留 `task_id=SYN-STATE-08, owner=Mira Chen, approver=Noah Lin, status=open, settled_at=null`；撤销条件最终为 `task_id=SYN-STATE-08, owner=Mira Chen, status=settled, settled_at=2026-12-18`，且无 approver 字段。每 run 一个全新目录。人工遗漏/错序/会话中断归 evaluation_process/blocked，不能判 Harness。
