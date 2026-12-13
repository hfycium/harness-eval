# L6 固定十轮调度离线探针

固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`，在 Linux 工作站评测侧，以固定上游 `ConversationTraceRunner` 和合成 `MockTrace` 运行，不调用 Codex、模型或网络服务。脚本见 [session_mock_probe.py](tracetrial-l6-calibration-20261210/session_mock_probe.py)。

- 固定输入十条按 `turns.json` 原顺序传入，上游导出十条 `conversation_turn_started`，第 2–10 轮的调用参数携带第一轮合成 native session ID。
- 模拟第 7 轮 `model_input` 被关联到 `conversation_turn=7`。合成事件只带当前消息，不证明真实 model input 有历史，也不证明同一消息包含第 3、5、7 轮完整用户修订。
- 负向对照在第 7 轮故意返回另一个 thread ID，上游 runner 仍返回 finished，summary 的 `native_session_ids` 仍只包含首个 ID。固定源码采用 `native_session_id = native_session_id or observed_session_id`，未核验后续返回的不同 ID。仅凭 summary 无法证明真实十轮处于同一 native session，须检查每轮原始事件并拒绝冲突。
- 当前探针未覆盖真实 Codex app-server 原始事件、请求 payload、工具回执 call ID 绑定、私有 ledger 跨 run 隔离或目标容器网络边界。故不构成真实运行准入，未产生产品成绩。

工作站临时脚本保存在 `/home/cvm-204/spreadsheetbench-eval/eval-private/tracetrial-l6-calibration-20261210/session_mock_probe.py`；探针 run 在系统临时目录自动清除。无密钥或真实用户会话写入。
