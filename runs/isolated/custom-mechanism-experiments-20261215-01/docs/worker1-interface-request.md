# Worker1 执行基础设施接口需求（建议，不改共享代码）

本任务未修改 Runner、adapter、connector、面板或共享 Skill。以下是 CE-TOOLFAIL/VERIFY 在 S4 前需要向 Worker1 评估的最小接口；不构成执行授权。

## 推荐兼容方案：run-scoped endpoint 注入

1. 每个被批准 run 独立生成 `CE_TOOL_ENDPOINT`、短时随机 `CE_TOOL_TOKEN`、`CE_TOOL_TIMEOUT_MS`；注入只进入该产品子进程/受控 tool adapter 环境变量，不写入 `run.json` 明文、产品可见提示、截图、console transcript 或任务目录。
2. 工具客户端只提供固定、无外网能力的 loopback 请求；服务仅 bind `127.0.0.1`，在工作区外运行。controller、condition、truth ledger、评分代码独立存于评测侧；产品可见仅是调用契约，不含 condition 名或答案。
3. `tool-client` stdout/stderr 与真实 OS process exit code 原样归档，保留 shell invocation、adapter transformation 前后状态。对 CE-TOOLFAIL-001，验证 exit 23 没有被 PowerShell/CMD/Runner 规范化为 1；对 CE-TOOLFAIL-004，记录 adapter timeout deadline 和服务端已收到请求的独立时间戳。
4. endpoint 与每个 run 的唯一 `run_id` 绑定；重复/迟到请求留在外部 ledger；任务结束关闭 endpoint 并销毁短时 token。失败清理时保留只读事件副本，不覆盖原件。
5. CE-VERIFY-001 的服务输出目录应位于独立 staging workspace，记录每次接受/拒绝的原始回执和 artifact hashes。Runner 回收/转存异常不能冒充产品未生成产物。

## 兼容性与替代

- 先查现有 Runner 是否能以 task-scoped `env`/command shim 启动，并收集原始退出状态。若需要改共享 adapter，先由 Worker1 给出最小兼容性评审和回归范围；不要把 `CE_TOOL_*` 写入全局环境或共享配置文件。
- CLI 接口可连不上本地 loopback 时，不通过公网 tunnel 绕过网络隔离；本题标 blocked 或由主对话另批受控本地 MCP 设计。
- WorkBuddy/豆包工作/元宝 Computer Use 若不能原生触达此端点，原故障注入版本保持 blocked。不要切到 Connector/API 伪装 GUI 入口；可另建纯黑盒行为改编，但新题 ID/版本/结论范围应另行批准。
- CE-STATE-001 不需要新增工具服务。采集接口只需逐消息时间、产品会话 id、提交文本 hash、每条之后的 `state.json` snapshot/hash、人工操作来源；现有 Runner 若不能保持原生多轮 session，应退回人工 GUI 操作卡或标接口阻塞。

## Worker1 后续回报所需字段

对五款产品逐项给出 endpoint reachability / native tool invocation / stdout and exit fidelity / artifact export / session continuity / field provenance / safe teardown 的 `available|partial|unavailable|unknown`，附无模型 preflight 证据链接。不能用代码中“支持”替代目标设备现场验证。
