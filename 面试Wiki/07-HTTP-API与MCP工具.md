# 07 HTTP API 与 MCP 工具

## 两种入口

HTTP 用于本地看板和人工操作。MCP 通过 JSON-RPC/stdin/stdout 暴露给 Agent。两者共享 SQLite Repository，因此任务、事件、派发和队列状态落在同一协作数据库。

## HTTP 路由

定义在 `automation开发/collaboration/local-service.mjs:110–225`。

| Method/Path | 职责 |
|---|---|
| GET `/api/health` | 健康状态 |
| POST `/api/session` | 本地会话凭据 |
| GET `/api/state` | 全局快照 |
| GET `/api/todos` | 待办投影 |
| GET `/api/threads` | 明确禁用枚举，返回 405 |
| GET `/api/tasks/:id/dispatches` | 某任务的派发历史 |
| POST `/api/command` | create/update/assign/transition/submit/accept/request changes/cancel/import/enqueue/build handoff |
| POST `/api/thread-binding` | 绑定已有 Thread，需要确认字符串 |
| GET `/api/manual/status` | 人工中转状态 |
| POST `/api/manual/handoff` | 生成中转包 |
| POST `/api/manual/result` | 回填人工执行结果 |

HTTP `/api/command` 对应关系见 `local-service.mjs:153–184`。它没有独立的 HTTP 原生 dispatch prepare/complete 路由。

## MCP 工具

工具定义在 `mcp-server.mjs:41–67`，JSON-RPC 分派在 `379–429`。类别包括任务 CRUD 与状态、已有线程绑定/验证、FIFO 队列、原生派发、人工中转、结果校验/提交/验收、unknown 处置和事件查询。精确工具名见源码，不要把旧的 `collab_dispatch_existing_thread` 说成可用工具；该分支在 `409–410` 明确停用。

## 调用映射样例

```text
HTTP POST /api/command {command:"createTask"}
  → repository.createTask → store.createTask → SQLite state/tasks/events

MCP tools/call collab_prepare_native_dispatch
  → prepareNativeDispatch → createDispatch + claimDispatch
  → dispatches + dispatch_events

Host send_message_to_thread
  → MCP collab_complete_native_dispatch
  → updateDispatch + submitResult
  → dispatch_events + tasks/events

MCP collab_accept_result
  → acceptResult
  → task accepted + dispatch completed + queue completed
```

## 访问约束和缺陷

HTTP 服务默认监听本机地址，使用 same-origin session 与来源检查；线程枚举被关闭。MCP 的 initialize/tools/list/tools/call 在 `379–394`。并非所有 MCP 工具都等于产品端工具，它们是协作控制面的 API。

结果更新由多个 Repository 方法连续完成，数据库原子性范围需看每个方法，不是整个 MCP 调用一笔大事务。API 请求级重试应复用同一幂等键。
