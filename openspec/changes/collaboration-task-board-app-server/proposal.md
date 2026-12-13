# 协作看板本机服务与已有 Thread 派发

## 背景

M1 协作看板已实现浏览器 localStorage 持久化和手动交接。该存储不能供 MCP 与多个对话共享，也不能可靠地将派发任务绑定到已有 Codex Thread。本变更增加本机 SQLite/HTTP/MCP 服务，并为经用户明确选择的已有普通 Codex 对话提供可恢复、可审计的派发流程。

## 目标

- 以独立本机服务和 SQLite 作为协作任务的权威存储，并通过版本化 HTTP API 和 MCP 工具操作。
- 保留 M1 的任务状态机、追加式事件、人工验收和 JSON 迁移能力。
- 使用当前 Codex profile 的 App Server 核验、恢复并向用户指定的已有 Thread 发送任务；只有用户明确要求时才创建 Thread。
- 把 task ID、thread ID、turn ID 和派发 attempt 关联起来；在重复派发、运行中、崩溃恢复或状态不明时 fail closed。
- 仅用合成 Thread 和 mock 测试验证协议；隔离 canary 与用户选定 Thread 未确认前禁止真实评测任务派发。

## 阶段

- **M2-0 协议与边界验证：**检查本机 Codex CLI/App Server 版本及实验性接口；只读取用户明确给出的 Thread；核验 `thread/read`、`thread/resume`、`turn/start` 与 `turn/completed` 事件关联。不得枚举或导出私人对话。真实消息发送须由用户指定专用无害 Thread，且不得包含评测文件任务。
- **M2-1 本机数据服务：**实现独立 SQLite store、HTTP API、MCP stdio server、鉴权与 M1 看板 API storage adapter。该阶段可完全用合成数据测试。
- **M2-2 Dispatcher：**实现已有 Thread 绑定、resume、带幂等键的 turn 派发、完成通知收集、结构化回报解析和恢复流程。实现可先对 mock App Server 验证；真实评测任务受 App Server 实测和文件隔离 canary 双重门禁控制。

## 不在范围

- 不改评测记录页面及其组件、样式、交互、数据查询或存储；不改评测数据、评分器、Runner、Adapter、Connector、历史证据与既有评测流程。
- 不默认创建 Worker 或 Thread，不读取用户未指定的 Thread，不复制私人会话全文。
- 不声称 Thread 隔离文件权限；不因提示词、工作目录或会话 ID 声称完成文件隔离。
- 不实现跨设备端点通信。App Server 仅限当前本机 Codex profile。
- 不自动验收任务，不自动重试不明状态的派发。

## 验收

- 合成任务在 SQLite 中可创建、更新、追加事件、重启恢复，M1 页面/API 可读取同一 revision。
- HTTP API 仅监听 loopback、用同源 HttpOnly 本机会话 cookie 鉴权、限制来源与请求大小；非法路径、越权状态迁移和冲突 revision 被拒绝。
- MCP 可通过 stdio 暴露列表、详情、创建、更新、交接提示生成、提交结果和人工验收/退回工具；MCP 与 HTTP 共用同一服务层。
- Mock App Server 验证既有 Thread read/resume/start/completed 的 ID 关联、幂等派发、防重复、运行中保护、超时/崩溃 unknown 与人工恢复；没有模型端到端声称。
- 没有用户指定 Thread 或隔离 canary 通过时，真实派发被拒绝且不创建新 Thread。
- 评测记录保护文件与实施前基线一致；变更不调用产品运行/评分流程。

## 回滚

停止独立服务并移除 MCP 注册即可停止自动化。保留 SQLite DB 和 JSON 导出备份；回滚看板 API adapter 后可通过 M1 JSON 导入恢复到 localStorage。不得删除或覆盖用户任务历史。此变更的代码可单独移除，不涉及评测记录文件。


## 2026-12-12 架构调整

真实普通 Codex 对话的首选通信路径调整为当前 Host 原生既有 Thread 工具；项目内 App Server Dispatcher 降为可选协议适配。理由、权限边界和分阶段验收见 [架构修订](architecture-revision-native-thread-2026-12-12.md)。本次不新增 M2-1 服务/存储实现，也不改评测模块。
