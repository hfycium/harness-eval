# M2 架构修订：原生已有对话通信优先

日期：2026-12-12

## 背景与决策

当前 Codex Host 提供原生 `mcp__codex_tui` 能力：按页列出活动任务元数据、读取指定 Thread 的最近状态、向指定已有 Thread 发送 follow-up、等待目标 Thread 状态。`send_message_to_thread` 明确作用于已有 Thread，不创建 Thread，提示词上限为 1,000 UTF-8 bytes。该接口由当前 Codex Host 托管，最符合“用户可在原客户端观察和手动干预”的目标。

本地 App Server 实现仍保留作协议实验/可选适配，不再作为真实普通对话通信的默认路径。MCP/SQLite 看板负责任务记录、结构化提示构造、状态与人工验收；主对话通过 Host 原生工具将结构化提示发给用户明确绑定的 Thread，再将终态结果写回看板。不得让 Dispatcher 绕过 Host 权限或启动额外权限上下文。

## 范围与安全边界

- 只可查询足以定位用户指定测试 Thread 的活动任务元数据；不批量读 Thread 正文、历史消息、输出或私人内容。
- 仅在用户指定一个已有、空闲测试 Thread 后，先发送纯文本往返，再进行一个只读小任务。未指定 Thread 前，不调用列举/读取/发送工具。
- 不创建 Thread、不向未绑定 Thread 派发、不自动重试；Thread 忙、状态未知、Host 返回不确定或服务崩溃时记录 `blocked`/`unknown` 并要求人工核对。
- 保留当前 Codex 权限、审批、沙箱配置；不把 Thread 隔离误认为文件权限隔离。不新增 MXC 前置条件，也不以此改变评测任务的容器隔离要求。
- 评测任务真实派发仍保持关闭；不访问评测数据、不调用 Runner/Adapter/Connector/评分器。
- 每次消息都使用 `task_id`、`thread_id`、Host 返回的 turn/response 标识（若提供）、本地 dispatch attempt ID 关联。若原生工具不暴露 turn ID，则显式记为 unavailable，以 Host 调用 ID/时间/任务 nonce 保持关联，不伪造 turn ID。
- 每条任务消息限制为结构化交接字段，不附带目标 Thread 既有上下文。读取结果只取指定任务终态的有限输出；不把完整私人历史复制到 SQLite。
- 结果先进入 `submitted`/待主对话验收；只有主对话显式验收后才能完成任务。

## 与 App Server 路径比较

| 维度 | Host 原生 TUI 工具 | 项目内 App Server Dispatcher |
|---|---|---|
| 复用当前普通对话 | 直接 send follow-up 到指定 Thread | 需 thread/read/resume/start 协议适配 |
| 客户端可见性 | 工具语义是在当前 Codex Host 的现有任务 Thread 发送；仍需实测 UI 实时同步 | App Server 恢复的 Thread 是否实时同步尚未实测 |
| 任务结果回收 | 按 Thread wait/read；需验证对应关系和截断行为 | 可消费 turn/completed，但 CLI 0.172.0 App Server 标记 experimental |
| 操作复杂度 | 较低；不额外运行 App Server 子进程 | 较高；单独协议客户端、生命周期和 unknown 恢复 |
| 决定 | **首选最小真实通信验证路径** | 保留实验能力；当前不作为普通对话真实派发路径 |

原生工具的上下文/token增量、客户端可见性、等待时延、忙碌检测精度、重复保护能力均尚未真实 Thread 验证，不标记为已通过。工具 schema 未暴露明确 token 用量字段，需记录为“当前接口未提供/待验证”，不得估算。

## 任务/结果契约

交接提示包含：`task_id`、目标、输入、输出、允许修改范围、禁止修改范围、验收条件、当前阻塞。未填写的范围或阻塞明确写“未记录”，不得推断为允许任意修改/无阻塞。

结构化提交包含：`task_id`、执行状态、完成内容、修改文件、验证结果、证据路径、剩余阻塞、建议下一步。缺必填项时不自动转为成功；保留原始有限回复供主对话核验，但不回存整段对话历史。

## 分阶段验收

### M2-0a 原生通道发现与边界

- 已核对 Host 工具定义；真正 Thread 元数据查询仅在用户给出定位线索后进行。
- 确认既有 Thread 的状态字段、send/wait/read 返回标识及错误语义，不创建 Thread。

### M2-0b 无害真实闭环（需用户指定 Thread）

1. 主对话在 SQLite 建立带唯一 `task_id` 的纯文本 ping。
2. 绑定用户指定 Thread；仅获取用于确认目标和忙闲状态的最少元数据。
3. 原生工具发送一次简短 nonce 回复指令；记录 Host 返回标识与本地 dispatch ID。
4. wait/read 只读取该次结果；对照 nonce 和 task_id，写回结构化提交。
5. 在 Codex 客户端确认用户可观察消息、能手动继续，主对话执行人工验收。
6. 做一个不读取/修改评测数据的只读任务；验证 busy 时拒发、相同任务去重、不重复发送、超时/状态 unknown 的人工恢复。

M2-0b 完成前不声称真实闭环通过。若 Host 原生工具缺少可靠 busy/turn 关联或幂等保障，继续由本地 SQLite 在发送前 claim；发送结果不确定时 fail closed，不自动重发。

### M2-1/M2-2 边界

本次不新增服务、SQLite schema、MCP Host 插件或新的 Worker 池；复用当前 M1/M2 看板与 Host 原生工具。只有无害真实闭环揭示必须的存储字段时，先以独立 M2 变更/迁移设计补 OpenSpec，再实现。现有 App Server Dispatcher 保持可测试，但不得在真实普通对话路径上与原生工具同时发送同一任务。

## 回滚

本修订只增加 M2 设计/契约材料及独立的通信提示构造/结构校验；不改评测模块或评测记录页。停用原生工具编排即可回到当前手动 M1 交接；已有任务与事件保留，不删除数据库或历史记录。

## 2026-12-13 日常验收调整

Host 原生消息固定为短指针：完整任务仍保存在默认 SQLite projection；派发前生成版本化 `runs/collaboration/tasks/<task_id>[-<hash>].md` 和版本化 JSON 结果路径。消息只含 task ID、短目标、准确入口和结果位置，UTF-8 计数超过 1000 bytes 时拒绝。任务文件摘要和哈希随 dispatch event 保存；结果文件原样保留，主对话读取、校验后再提交到 SQLite。页面任务表单现在同时维护允许/禁止范围，筛选器按六个日常状态分组，不改变原状态机。

日常客户端会用 Host `list_threads` 元数据给出少量候选并由用户确认，网页只接收显式 Thread ID，不做枚举。Host `wait_threads` 只在调用它的主对话回合内等待；本地 SQLite 不是外部事件推送器。回合结束后须在下次主对话读取目标任务/Thread 继续回填。详见 `validation/daily-use-native-thread-2026-12-13.md`。
