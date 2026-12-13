# M2-0 Host 原生 Thread 通道验证（2026-12-12）

## 状态

| 项 | 状态 | 证据/说明 |
|---|---|---|
| Host 原生工具与 App Server 对照 | PASS（接口发现） | 当前 Host 注入 `list_threads`、`read_thread`、`send_message_to_thread`、`wait_threads`。此前验证 App Server CLI 0.172.0 schema 含 thread/list/read/resume、turn/start/completed；初始化通过，项目 MCP legacy handshake 发现14工具，modern server/discover 返回 -32601。 |
| 原生纯文本 ping | PASS（新建测试 Thread） | 用户明确授权“自己建一个”后，仅创建专用 harmless test Thread；收到精确 nonce。Thread `01a26a93-ad02-7b10-87fc-6bdd84a0c99a`，turn `01a26a93-afe7-75e2-8cdb-b1c777611fe7`，响应 `PING-20261212-A7F3`，Host duration 114406 ms。 |
| 原生 follow-up 只读小任务 | PASS（新建测试 Thread） | `task_id=d5e0d488-72e7-4dd7-8e79-65d7fd5fd530`；读取消息内合成值 `red=alpha; blue=beta`，返回两值且修改文件为空。turn `01a26a9b-023e-7963-a326-4c7ab2a9e345`，response message `msg_01fa0ed2696de749016b1d56cc125c87d2b320e760b7ebffee`，Host duration 4189 ms。 |
| SQLite 写入与结果回看板 | PASS（临时隔离库） | SQLite task、thread binding、dispatch attempt、turn/message IDs、结构化结果与 append-only 事件均已写入；任务 `submitted`，dispatch `result_pending_review`，没有自动验收。DB：`D:/temp/harness-native-clean-e2e-JIAg85/tasks.sqlite`。默认 `%LOCALAPPDATA%/HarnessEval/collaboration.sqlite` 不存在，本地服务未运行，因此没有写入默认用户库或声称默认面板已更新。 |
| Host 原生 Thread read 回收 | PASS（限定目标） | 仅对该新建 Thread 调用 `read_thread(turnLimit=1, includeOutputs=false)`，取回最新完成 turn/assistant JSON；未调用 list_threads，未读其他 Thread 或批量历史。 |
| 现有日常 Thread 的客户端同步/人工干预 | BLOCKED / 未核验 | 本次是用户授权新建的专用测试 Thread；没有验证用户日常已打开 Thread 的实时同步。Host read API 可见消息，但当前没有可用桌面自动化工具进行独立 UI 截图/观察，也未让用户手动干预。 |
| busy、重复派发与 uncertain 保护 | PARTIAL | 真实 ping 等待期间观察到 `active/inProgress`，没有向忙碌 Thread 发送第二条消息。MCP 合成测试覆盖 idle 新鲜度、busy/stale 拒绝、重复 idempotency 无 prompt、unknown 不重发、结果关联与人工验收；没有尝试真实重复发送。 |
| token/额外上下文开销 | UNAVAILABLE | TUI 工具返回不含 token usage 字段；不估算。只向测试 Thread 发了 nonce 和合成只读任务；没有读取此前历史上下文。 |
| MXC 与评测隔离 | 不适用普通对话测试；评测 gate 仍关闭 | 未读写评测数据、未运行评测或评分。Thread 不构成文件隔离证明。 |

## IDs 与结果

完整机器可读记录：`native-thread-roundtrip-2026-12-12.json`。任务、thread、dispatch、turn 和 response message 均按 Host 实际返回值关联；原生 send 返回 threadId，turnId 来自 wait/read，未伪造 send 直接返回 turn id。

## 实现和测试

新增 `collab_prepare_native_dispatch`（SQLite 幂等 claim，fresh idle gate，唯一赢家才获得 prompt）、`collab_complete_native_dispatch`（校验 task/thread/dispatch/turn/result 并写入待验收）、`collab_mark_native_dispatch_unknown`（不确定发送 fail closed）；原生 prompt 限制为1000 UTF-8 bytes。当前 Host 工具本身由主对话调用，MCP 服务不直接调用 Host TUI 工具。

`node --test .\\automation开发\\collaboration\\collaboration-service.test.mjs`：17/17 passed；覆盖 duplicate、busy/stale、unknown、关联冲突、结果提交/重复 completion 不重复写入。OpenSpec strict validation 通过。

## 仍待验收

1. 在 Codex 客户端 GUI 确认该 Thread 可见、用户可继续手动交流。
2. 用用户日常已有空闲 Thread 做受控测试，确认真实的可见性/干预体验；本次未擅自读取或选择日常会话。
3. 将 MCP 工具接入当前实际服务配置并在 Host tools/list 确认新工具，随后用默认用户 SQLite 库建立一条真正可在面板查看的任务。当前默认库不存在，服务未运行。
4. 原生工具没有 token 用量字段；需要 Host 额外 telemetry 才能量化开销。
5. 不以本次无害通道测试为依据开放评测派发；真实评测任务仍需独立权限/隔离验收。