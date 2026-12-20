# 任务

状态约定：已完成仅指本地代码、静态核验或 mock 验证；真实 App Server 与隔离验收单独标为阻塞，不以 mock 代替。

## M2-0：协议与边界验证

- [x] 核对 M1 合同、保护文件范围和当前工作区基线；实现期间未修改评测记录内容、评测数据、Runner、Adapter 或 Connector。
- [x] 记录本机 Codex CLI `0.172.0` 和 App Server `experimental` 标记。
- [x] 导出本机 App Server JSON Schema，核对 `thread/list`、`thread/read`、`thread/resume`、`turn/start`、`turn/completed` 和 `sandboxPolicy` 字段；只静态确认 `thread/list` 存在，未调用它。
- [x] 实际启动本机 App Server 并完成 initialize；未访问 Thread。
- [x] 在临时 Codex profile 中由真实 App Server Host 启动项目 MCP stdio server，并成功发现 14 个工具；未调用工具或模型。
- [x] 直接检查现代 MCP `server/discover`：项目服务返回 `-32601 Method not found`，记录为当前协议不兼容。
- [x] 按 M2 当前目标选择已在 Codex App Server 0.172.0 验证通过的 legacy `initialize`/`tools/list`；不把 modern MCP 客户端兼容列为本阶段准入条件。
- [x] 按官方 `windows.sandbox=mxc`、`:workspace` 单命令启动探针重现 `CreateProcessSecurityEnvironment` `0x80070002`；`echo` 未执行，仓库文件未读写。
- [ ] **阻塞：**MCP `tools/call` 需要 Thread ID；尚无用户指定的 Thread，故未发工具调用。
- [ ] **阻塞：**等待用户明确指定专用测试 Thread ID；在此之前不对真实 Thread 执行 read/resume 或发送无害消息。
- [ ] **阻塞：**核对 Windows `winver`/OS build 并检查脱敏的 `.sandbox/sandbox.log`，定位 MXC PSEC 根因；严格文件/网络隔离 canary 尚未通过。当前登记值与官方 MXC OS 基线不一致，尚不能确定是 capability、策略还是 grants 问题。`turn/start` 当前未传 `sandboxPolicy` 并会继承 Thread/profile 权限，因此真实评测任务派发保持禁用。

## M2-1：服务、SQLite、HTTP、MCP、页面适配器

- [x] 实现版本化 SQLite schema、事务 repository、全局 revision、任务与 dispatch 追加事件、幂等派发键和并发 claim。
- [x] 实现仅 loopback 的 HTTP API、同源 HttpOnly 会话 cookie、Origin/Host/请求大小校验和协作资源白名单；不开放文件/shell API。
- [x] 实现 MCP stdio 工具入口并与 HTTP 共用 SQLite repository；不提供 Thread 枚举或创建工具。
- [x] 实现看板 API storage adapter。API 模式加载失败时不回落到 localStorage；旧 M1 数据需人工导出/预览/导入。
- [x] 单测覆盖 SQLite 持久化与恢复、HTTP 安全边界、MCP JSON-RPC、并发 claim、revision 和事件关联。
- [x] 使用临时数据库与独立 Edge headless context 实际打开看板并完成 API 存储 smoke；未连接评测模块。
- [x] 使用真实 Codex App Server Host，在隔离临时 profile 中启动项目 MCP server 并读取 14 项 tools 定义。
- [x] 针对本项目当前 Codex App Server Host 目标固定 legacy `initialize`/`tools/list`，真实 App Server Host 已发现 14 项工具；现代 `server/discover` 不在本阶段支持范围内。
- [ ] **阻塞：**通过 App Server 对 MCP 工具执行真实 `tools/call` 需要用户指定的已有 Thread ID；当前尚未提供。项目 server 对 MCP 2026-07-28 返回 `-32601`，不兼容只接受 modern lifecycle 的客户端。

## M2-2：已有 Thread Dispatcher

- [x] 实现 `codex app-server --listen stdio://` JSONL client，并按导出的 CLI 0.172.0 schema 实现 initialize/read/resume/start/completed 协议适配。
- [x] 实现用户显式 Thread ID 绑定；只读指定 ID，不调用 `thread/list`，不自动创建 Thread。
- [x] 实现 task/thread/turn/dispatch ID 关联、提示词哈希、幂等键、SQLite 原子 claim 和追加式派发事件。
- [x] 实现 terminal 通知匹配、结构化结果回写和主对话人工验收；无效结构结果留在 `result_pending_review`。
- [x] Mock 覆盖重复请求、Thread busy、完成事件丢失、非结构化回复、进程崩溃后的 unknown 恢复；unknown 不自动重试。
- [ ] **阻塞：**用户未提供专用 Thread ID，且 MXC/elevated/隔离 canary 未通过；真实 `thread/read`/resume/message/turn-start 全链路未执行。`turn/start` 未显式指定 sandbox policy，严格评测文件访问隔离未验证。
- [x] 更新本 README、回滚说明、M1 受保护文件当前基线与最终哈希核验记录；没有 Git add、commit 或 push。

## 验收结论

- M2 独立本机服务、SQLite、HTTP、MCP 及 mock Dispatcher 已实现并通过本地自动化与浏览器 smoke。
- 与 M1 的接入仅限协作页 API 存储适配、协作页脚本加载、总览中的协作任务链接，以及回归测试期望值。
- 真实 Codex 主机 MCP 兼容、用户指定 Thread 的 App Server 实测和严格文件隔离 canary 尚未通过；本变更不得描述为真实自动派发已验收。
- 任何真实派发门禁保持默认关闭；没有创建 Thread、读取私人对话、发送模型请求或启动评测任务。


## 2026-12-12 原生已有对话通信修订

- [x] 核对当前 Host 原生 list/read/send/wait 工具能力及调用约束；未枚举或读取对话，因为用户尚未指定测试 Thread。
- [x] 比较 Host 原生通道与本地 App Server；更新首选路径、边界与契约，详见 architecture-revision-native-thread-2026-12-12.md。
- [x] 将 M1 任务字段映射为完整 M2 结构化提示/结果契约，并补纯合成测试；范围由主对话显式提供，缺省标未记录，提示超过 1,000 UTF-8 bytes 时拒绝；不得读取评测数据。
- [x] 用户明确授权创建一个专用无害测试 Thread 后，只读核对目标元数据并完成纯文本往返；记录 task/thread/turn/dispatch 关联。
- [ ] 通过客户端观察确认消息实时可见、用户可继续手动干预；核验 wait/read 的结果边界。
- [ ] 在相同指定 Thread 上做一个无害只读任务；验证忙碌、重复派发、状态 unknown 时拒发/不自动重试。
- [ ] 记录上下文暴露和 token 使用证据；接口不提供时标记 unavailable，不估算。
- [ ] M2-0b 验收后再决定是否需新 OpenSpec 设计任何服务/存储适配；本次不启动 M2-1。
- [x] Implement native dispatch prepare/claim and completion MCP tools over the existing SQLite repository; mock-test idempotency, busy/unknown fail-closed behavior, structured result association, and manual acceptance.
- [x] 在协作页增加独立“绑定已有对话”确认窗；通过现有 `/api/thread-binding` 写入 SQLite binding 和任务 projection。浏览器 smoke 覆盖用户粘贴 ID、显式授权后绑定；页面不枚举 Thread、不读历史。
- [x] 用已有无害测试 Thread 完成新的真实低风险往返：本机服务、MCP stdio、Host 原生 send/wait/read、SQLite task/thread/dispatch/turn/message 关联、结构化提交及主对话验收；证据见 `validation/native-thread-live-e2e-2026-12-12.{json,md}`。首个因 Windows 终端编码破坏提示词的 attempt 在发送前标记 failed，未发给 Thread；修正后使用不同幂等键完成唯一一次真实发送。
- [x] 修复主对话接受原生结果后 dispatch 仍停在 `result_pending_review` 的状态不一致；接受绑定 dispatch ID 的提交时同步转 `completed` 并追加 `primary_accepted` 事件。回归测试覆盖。
- [ ] 由真人在 Codex 客户端确认消息实时可见且可手动干预；本轮只核验 Host 指定 Thread 的返回，不冒称桌面 UI 人工目视验收。
- [ ] 当前主对话重载后调用协作 MCP 读取默认持久 SQLite；有效 profile 已确认为 `E:\.codex`，隔离 Codex App Server 0.177.3 已发现 `harness_collaboration` 和 19 个工具，本地 MCP stdio 只读任务调用也通过。当前主对话工具目录尚未刷新；隔离 App Server 不持有原生 TUI 测试 Thread，因此未从它调用任务工具。等待客户端安全重载后由主对话只读确认。续验证据见 `validation/default-host-acceptance-2026-12-12.md`。
- [ ] 在明确可恢复的专用无害 Thread 上实测发送后 unknown 的人工对账；现有 mock 已证明 unknown 不返回重发提示，尚未做真实不确定传输探针。

## 2026-12-13 M2 日常使用验收（复用本 OpenSpec）

- [x] 只读核对正式 `%LOCALAPPDATA%\HarnessEval\collaboration.sqlite`，保留原 `HOLD NO DISPATCH` 任务和事件；未迁移旧 M1 localStorage 或临时测试库。
- [x] 启动 loopback HTTP 服务并通过默认库 health/state 检查；代码更新后以新进程重启服务，正式数据库内容不丢失。
- [x] 将 Host 消息改为 task_id + 精确任务文件 + 短目标 + 结果文件入口；完整字段留在 SQLite，并生成版本化 Markdown 任务文件；强制检查 UTF-8 ≤ 1000 bytes。
- [x] 任务模型与面板增加允许/禁止范围；状态筛选明确展示待分配、执行中、阻塞、待验收、已完成、退回修改。
- [x] 复用 2026-12-12 已验证的 harmless Thread，完成跨轮次第二次派发、wait 完成通知、结果回收、SQLite submitted 与主对话 accepted；详细证据见 `validation/daily-use-native-thread-2026-12-13.md`。
- [x] 用只读真实项目任务核查归因规范与两个评测 Skill；未修改输入文件/评测业务文件。原始回传 JSON 保留；因数组元素类型偏离 schema，主对话显式规范化后回写并验收。
- [x] 确保真实派发 claim 后任务进入 `in_progress`；仍待派发但目标忙/未知时任务转 `blocked`；同幂等键在任务状态改变后也返回原 dispatch 且不返回提示词。SQLite/mock 回归测试覆盖，未对真实线程注入忙碌故障。
- [x] Edge headless 实际打开默认服务看板，确认正式库中已完成任务出现在“已完成”筛选；浏览器 smoke 验证六类状态、任务文件与 ≤1000-byte 提示。
- [ ] 绑定用户日常工作对话：等待用户从 Host 元数据候选中确认具体 Thread；未确认前不发消息。
- [ ] 当前主对话工具目录未加载 `collab_*` MCP 工具（有效 profile 配置为 enabled）；需安全重载客户端后确认 Host 工具可见并用 MCP 本身复核一次默认库只读调用。
- [ ] 真人目视确认原 Codex 桌面消息实时可见、可手动打断/继续；Host `read/wait` 结果不能替代该观察。
- [x] 验证边界：Host `wait_threads` 在本回合等待可收到终态；没有后台 webhook。当前主对话结束后结果不会主动唤醒，需要用户回到对话后定向读取。token usage 不由接口提供；忙碌/重复/unknown 以已有 mock 和幂等测试为证，本次未对运行中的真实 Thread 注入忙碌故障。
- [x] 移除 MCP 对普通协作任务暴露的旧 App Server 直派工具；直接调用返回 `NATIVE_HOST_REQUIRED` 并指向原生 Host 发送/回收闭环。Runner 的评测执行隔离及 dispatch ledger 保持不变；回归测试核对工具发现和旧工具拒绝行为。
- [x] 续办识别允许退回任务在明确恢复后因 busy/unknown 进入 blocked，再明确恢复并重试；新增状态序列回归测试。真实 Host 首轮无害往返通过，续办因运行中的 Host MCP 仍加载旧任务文档/代码而暂停，证据和安全重载步骤见 `validation/native-host-dispatch-gate-2026-12-13.md`。
- [x] 实测普通 Host Thread 忙碌时发送返回值不代表自动排队；首轮完成后未出现第二 turn，idle 后显式发送才建立新 turn。将此限制和串行规则写入协作规范及 README，见 `validation/native-busy-thread-queue-probe-2026-12-14.md`。

## 2026-12-14 persistent Thread queue

- [x] Add durable per-Thread FIFO queue storage, append-only queue events, explicit idempotent enqueue/list tools, and a queue-head-only native dispatch prepare operation over the existing SQLite database.
- [x] Keep busy/unknown queue checks send-free; hold a claimed head through result review and advance only after primary acceptance; hold a returned task until explicit resume.
- [x] Recover a queue/dispatch write-boundary interruption by associating the deterministic existing dispatch attempt, requiring reconciliation, and never returning a second prompt; preserve queue order across restart.
- [ ] Verify queue progression through a real harmless Host task after the current MCP client loads the updated tools; current tests exercise the protocol and SQLite lifecycle with synthetic results.
- [ ] No Host background wake-up exists; primary conversation must explicitly check the persisted queue after a turn ends.
- [x] Project queue position/state/attempt into the shared collaboration snapshot and show it in task details; keep this derived metadata out of exported/imported task records.
