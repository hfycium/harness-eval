# M2 原生 Thread 真实低风险往返

日期：2026-12-12。目标是验证“普通 Codex 对话 + 当前 Host 原生 send/wait/read + 项目协作 MCP/SQLite + 看板状态”这一条最短路径。没有使用 App Server 派发、MXC Sandbox、评测 Runner 或产品任务。

## 实际步骤与关联

1. 复用先前获授权创建的无害测试对话 `Harness collaboration harmless channel test`（Thread `01a26a93-ad02-7b10-87fc-6bdd84a0c99a`）。只对该 ID 做 targeted `read_thread`，发送前看到状态 `idle`；没有读取该线程无关历史正文。
2. 在临时本机服务/SQLite 中创建 task `2210de08-2162-427f-a21a-cc6c52548235`，经 HTTP 状态迁移到 `assigned`，显式绑定 Thread ID。绑定页的确认交互另由 Edge browser smoke 真实点击验证；当前端到端 task 绑定通过同一服务端 API 完成。
3. 通过本机协作 MCP stdio 调用 `collab_prepare_native_dispatch`。服务核对绑定和新鲜 idle 观察，写入 claim、幂等键、prompt hash，并只向首个 claim 返回提示词。有效提示 902 UTF-8 bytes；hash 与 SQLite dispatch 记录核对一致。
4. 当前 Host 原生 `send_message_to_thread` 返回目标 Thread ID；`wait_threads` 收到对应完成事件，`read_thread` 只取最新 task 结果。Host 返回 turn `01a26abc-5237-74e1-a869-c0ab583e5193` 与回复 message `msg_01fa0ed2696de749016b1d5f536ab887d285308d9dcf59e314`，turn 状态 `completed`、Host 报告时长 4378 ms。回复中的 task ID 匹配，并含 `red=alpha`、`blue=beta`、空修改列表。
5. `collab_complete_native_dispatch` 按 task/thread/dispatch/turn/message 关联结果，任务进入 `submitted`。主对话核对合成输入和回复后调用 `collab_accept_result`，任务进入 `accepted`。
6. 对同一幂等键重复调用 prepare 返回 `sendAllowed=false`、`IDEMPOTENCY_KEY_ALREADY_CLAIMED`、同一 dispatch ID，没有再次发送。随后修复了实际发现的状态不一致：验收任务后 dispatch 从 `result_pending_review` 同步转为 `completed`，并记录验收事件。

## 发送前失败 attempt

第一笔 `native-e2e-20261212-c87e-01` 在 `prepare` 后、Host send 前发现 PowerShell 终端把中文测试字段转换成 `?`，对应 dispatch `6ac735bf-dee4-4504-9485-bc3f04dd0d58` 记为 `failed`。损坏提示没有发给 Thread。随后将测试任务字段修正为 ASCII 合成输入，以新的幂等键 `native-e2e-20261212-c87e-02` 完成一次真实消息发送。该记录保留在临时 SQLite 中，未清理或覆盖。

## 证据边界

- 真实验证支持：复用已有 Thread、用户确认后的 UI 绑定流程、Host send/wait/read 往返、任务/Thread/dispatch/turn/message 关联、SQLite 提交与主对话验收、重复 claim 拒发。
- 超时/忙碌/unknown 自动 fail-closed 已有项目 mock 测试覆盖，未在真实 Thread 上注入中断；unknown 后人工恢复仍需要专门裁决路径。
- Host 返回了指定 Thread 与完成结果，但没有真人在桌面客户端目视确认实时消息/人工中断能力；该项保持未验证。
- 使用临时 SQLite `D:/temp/harness-collab-m2-native-e2e-20261212-c87e.sqlite`，不是用户默认 `%LOCALAPPDATA%\HarnessEval\collaboration.sqlite`。本机默认数据库尚不存在，Codex Host 也尚未注册项目 MCP；因此此次不是“用户每次从主对话自动派工”的持久日常配置验收。
- 原生工具没有暴露 token 使用量；记为 unavailable。没有读取/复制目标对话无关历史，没有访问评测数据或启动产品评测。

结构化机器记录见同目录 `native-thread-live-e2e-2026-12-12.json`。
