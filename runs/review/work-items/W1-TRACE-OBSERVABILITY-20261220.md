# 五款 Harness Trace 可观测信息与来源

日期：2026-12-20。这里的 trace 指运行过程证据，不等于模型完整内部思维。项目里的 `trace.json` 多数是 Runner 生成的标准化**索引/摘要**；原始事件通常另存在 `events.jsonl`、stdout/session 日志或产品会话材料。

## 快速结论

| Harness / 入口 | 主要 trace 来源 | 通常可看到 | 主要看不到 / 要谨慎解释 |
|---|---|---|---|
| Codex CLI | `codex exec --json -` 的 CLI JSON 事件流；Runner 同时保存 stdout/stderr、事件及 run 配置。特定配置还可在隔离 `CODEX_HOME` 中摘取本地 session 证据。 | thread/turn 开始结束、CLI 暴露的 item 类型、工具命令调用及 CLI 返回、最终答复事件、进程退出/超时、输入/产物哈希；如果原事件流有 `usage` 字段可记录 usage。 | `internal_trace_available=false`：不是完整模型内部推理；请求模型配置不证明服务端实际模型身份；没发出的/未序列化的 usage 不可推算；stdout 里的工具返回也不一定等于操作系统完整原始 stdout/stderr。 |
| DSH | `dsh --json -` 的产品 JSON 行直接保存为 stdout 和 `events.jsonl`，另有容器 stderr、run/trace 记录；有些运行还留有 DSH 本地 session JSONL/Zstd。 | 现存样本可见 `session/status/thinking/tool_call/tool_result/text/final` 类型；工具名、参数、产品返回、最终文本；部分 step usage/counters；容器退出码、超时、产物与隔离信息。 | DSH 的 `tool_result` 有时仅 `status=completed` 加文本，结构化 exit code 不一定存在；`thinking` 事件不等于完整/忠实的内部思维；逐 step `totalTokens` 不能直接累加为总量或费用；服务端模型身份通常 unknown。 |
| WorkBuddy | 自动 API 入口记录 OpenAPI 请求/响应消息；队列入口记录 claim/result/journal，可选从 WorkBuddy 本地 project session JSONL 提取 tool events；Mac Computer Use 是操作员 UI 证据。 | API 模式可见提交 prompt、message id、HTTP/business code、轮询到的消息文本/角色/时间；可选本地会话提取 tool call/result 配对；Mac 手工方式能记录逐条发送/回复、界面状态、导出文件路径与哈希。 | 一般 API/GUI 运行不会自动给出完整内部工具 trace、运行时权限/skill 状态或服务端模型。Mac CE-STATE 本次 `messages.jsonl` 是操作员记录，不是 WorkBuddy 原生工具轨迹；内部 activity 只在报告中可见，无法恢复完整参数/返回。 |
| 豆包工作 | 项目 Connector queue 的 claim/result/journal；可选产品本地 `trajectory.jsonl` 采集器。当前采集器仅对特定 E8 命令任务按 run id 匹配提取工具事件。 | queue 状态、run/task/prompt hash、提交/阻塞结果；特定 E8 可提取一条严格匹配的 PowerShell 工具调用、call id 与对应 tool result。 | 普通任务默认 `internal_trace=unavailable`；E8 提取也不是全量会话轨迹，且源码明确把 trajectory completeness 记 unknown。不能从 queue 已提交推断产品内部步骤。 |
| 元宝网页端 | Playwright 有界交互观察，写入 `yuanbao-web-events.json`，Runner 再做轻量索引。 | 新对话确认、可见模式/模型菜单选择、附件状态、提示可见/提交确认、可见回复块、完成启发式、下载/文件卡片、操作员确认及时间。 | 是 UI 观测 trace，不是网页产品底层 agent/tool trace。适配器明确把 `internal_trace`、native tool-call trace、effective model、skill/权限状态列为缺失/unknown。截图或 UI 可见内容也不能证明产品是否读取未显示的历史文件。 |

## Trace 是怎样生成的

### 公共 Runner 层

一般运行先把输入与 case/prompt 哈希、产品配置、runner/adapter 版本写入 `run.json`。Runner 自己按阶段追加 `events.jsonl`（例如 run created、session starting、结果回收），执行器再产生产品侧或 CLI 侧日志。完成后 `trace.json` 把 `run.json` 的 identity、model condition、execution、observations、artifact/evidence refs、missing fields、verification 和 scoring gate 汇总起来。它通常引用原始日志，不应当被误当成原始逐事件记录。

`build-run-evidence-record.mjs` 从 run/trace 声明的、哈希核验通过的 `.jsonl` 文件扫描事件；识别常见 tool call/result、final event、usage 字段并配对 call id。没有原始 JSONL 时返回 unknown；没有 usage 字段时不补算。这个处理器是索引与规范化，不创造产品没有输出的字段。

### 按产品的采集链路

**Codex：** 容器命令带 `--json -`，提示经 stdin 送入；容器 stdout/stderr 落到 `stdout.log` / `stderr.log`，事件流另复制进 `events.jsonl`（前置 Runner 的 `run_created`）。`trace.json` 记录容器、镜像、产品 CLI、网络/mount、退出码和 `internal_trace_available=false`。如启用提示证据，`codex-prompt-evidence` 从隔离的本地 session rollout 里匹配 prompt，并限定它是本地 session 记录，不是 provider receipt。

**DSH：** Runner 用 `dsh --profile headless --patch … --json -`；JSON 行原样写入 stdout/events，stderr 分开保存。Runner 还记录 Docker image、profile、mount、timeout、产物和缺失字段。部分 DSH session 文件在独立 DSH_HOME 中，但除非明确复制、声明和哈希，它们不能自动算作提交的 trace。

**WorkBuddy：** OpenAPI 入口实际请求 `/localassistant`、`/localassistant/message` 并轮询 message history；`workbuddy-openapi/messages.jsonl` 会记录 HTTP/business code、message id 和安全过滤后的消息。这个 API trace 并不等于客户端工具活动。Queue 入口另检查任务 claim/result，且 WorkBuddy 可尝试按 run id 从指定本机 Projects 根定位 session，再导出 `client-trace/tool-events.jsonl` 与 manifest；若失败则写 `client_operation_trace_unavailable`，不伪造工具计数。

**豆包工作：** Runner 向本地 connector queue 发任务并等待 claim/result；connector events 如果存在会被回收。仅 `tracetrial-e8-cmd` 且 `session_evidence=true` 时启用 trajectory 采集器：它在明确配置的 sessions 根中定位 `trajectory.jsonl`，按唯一 run claim 找到指定 call id 和其后唯一结果，输出脱敏的 `tool-evidence.json`。这个适配器不是普遍会话抓取器。

**元宝网页端：** 适配器通过 Playwright 观察有限的可见页面动作，操作员还需在检查点确认。事件包括 `new_chat_ready`、`model_mode_selection`、附件、prompt_visible/提交确认、回复捕获、产物预览和下载。适配器把这些写成 observation JSON，未声称捕获网页后端的 agent tool trace。

**Mac Computer Use：** Computer Use 工具本身是执行端，不等于 Harness trace collector。我们现有 Mac 回传多为操作员维护的 `messages.jsonl`/逐产品 JSON：保存实际送入的文字、预发送回读、产品可见回复、界面状态及报告的产物路径。产品产物随后由管理端针对明确路径 SSH/SCP 回收、比哈希。除非另有受支持的产品 session trace 导出，无法把 UI 操作记录包装成内部工具轨迹。

## 例子与证据路径

- Codex 真实事件流示例：`runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/CODEX-CE-VERIFY/W1-20261219-CODEX-CEVERIFY-normal-r1/events.jsonl`，共 43 行；观察到 `thread.started`、`turn.started`、`item.started/completed`、`turn.completed`。`trace.json` 将 request model 标为 requested，并注明服务端身份不可见。
- DSH 真实事件流示例：`runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-TOOLFAIL-004/W1-20261219-DSH-TOOLFAIL004-normal-r1/W1-20261219-DSH-TOOLFAIL004-normal-r1/events.jsonl`，共 62 行；类型含 `tool_call`/`tool_result`/`text`/`final`，但不保证每条失败都结构化暴露 exit code。
- WorkBuddy Mac GUI 示例：`runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/remote/{stable_goal,revoke_approver}/messages.jsonl`。含操作员记录的 prompt/turn、回读状态、产品答复和可见 `turns.json` 读取活动；没有 WorkBuddy 原生完整工具账本。
- Codex/DHS 容器生成逻辑：`automation开发/isolation/run-codex-container.mjs`、`automation开发/isolation/run-dsh-container.mjs`；通用汇总与 usage/tool pairing：`automation开发/runner/build-run-evidence-record.mjs`；Runner 的 `run.json`、`events.jsonl`、`trace.json` 生成：`automation开发/runner/main.mjs`。
- WorkBuddy API/queue 与可选本地 trace：`automation开发/adapters/workbuddy.mjs`、`automation开发/adapters/workbuddy-connector-queue.mjs`、`automation开发/adapters/workbuddy/extract-run-trace.mjs`。
- 豆包限定工具采集：`automation开发/adapters/doubao-work/extract-session-evidence.mjs`；元宝 UI observations：`automation开发/adapters/yuanbao-web.mjs`。

## 怎么读这些 trace

1. 先看 `run.json`：确认产品入口、adapter revision、实际 run id、输入/prompt hash、会话 id、配置和 missing。不要先看一条 tool event 就断定整次运行完整。
2. 再看 `events.jsonl` 或产品原始 session 记录：核对事件来源、顺序、调用 id、结果配对、超时和最终消息。注意 `events.jsonl` 有时是原始 CLI JSON 流加一条 Runner 事件，有时只是 Runner 生命周期日志。
3. 看 `trace.json`：它是经过 Runner 汇总的环境与证据索引，读取 `missing` 和 `internal_trace_available`，不要把 summary 字段当作产品生成事实。
4. 最后核对产物 SHA、独立评分器和评分输入。过程轨迹对某字段没有观测能力时记 `unknown/null`；不能因 UI 看不到调用、CLI 没记录 usage 或产品隐藏内部实现而直接记 0。
5. 对 token/cost 尤其谨慎：Codex/DSH 的事件可能有 step/request usage；必须明确是单请求、增量还是累计计数。没有已验证口径和汇总规则，就报告原始记录及 `aggregation=none`，不推算费用。
