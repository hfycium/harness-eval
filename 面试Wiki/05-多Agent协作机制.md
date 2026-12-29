# 05 多 Agent 协作机制

## 解决的问题

项目通过多 Agent/多 Worker 分担独立工作，例如实验准备、运行、轨迹分析、scorer 复核和综合报告。协作服务把工作项、目标会话、派发身份、回传和验收状态持久化，减少口头交接造成的重复执行和证据丢失。

## 典型流程

```mermaid
sequenceDiagram
  participant P as 主对话/协调者
  participant DB as SQLite 协作库
  participant H as 宿主 MCP
  participant W as Worker 对话
  P->>DB: 创建/分配任务并绑定已有 Thread
  P->>DB: prepare dispatch，带幂等键
  DB-->>P: dispatch_id、提示和 sendAllowed
  P->>H: send_message_to_thread
  H->>W: 发送任务
  W-->>H: 回复/交付
  H->>DB: complete dispatch，回传结果
  DB-->>P: submitted / result_pending_review
  P->>DB: accept 或 requestChanges
```

该图中 `send_message_to_thread` 是宿主能力，SQLite 服务并不自行产生对话消息。

## 交接合同

常见交接至少需要任务 ID、指定 Thread、输入/证据位置、验收标准、输出要求、限制和回复期限。执行 Agent 回传结构化状态、文件路径、验证证据和阻塞；主对话负责接受或退回。真实操作卡还可能要求 S4、D13 和文件哈希。

## 代码实现

- 任务状态和 actor 校验：`dashboard/collaboration-store.js:177–203`。
- 绑定已有 Thread：`sqlite-repository.mjs:522–557`。
- 原生派发准备：`mcp-server.mjs:70–106`。
- 完成/回传：`mcp-server.mjs:131–187`。
- 接受或退回后的派发/队列更新：`sqlite-repository.mjs:451–484`。
- 旧直派工具停用：`mcp-server.mjs:409–410`。

## 强制和非强制部分

【已实现且已验证】任务状态校验、Thread 绑定检查、重复派发防护、结果关联检查、结构化回传和验收状态。测试覆盖见 `collaboration-service.test.mjs:289–415、465–514`。

【部分实现】Worker 的真实执行、回传消息完整性和人工交接。产品会话是否收到/执行，仍依赖宿主与执行产品。

【无法确认】其他 Agent 会话内部如何保留记忆、是否真实阅读全部交接材料；只有外部事件或会话记录能支持具体结论。

## 面试追问

派发成功不等于任务验收成功。派发、执行、提交、主对话接受是不同状态；结果退回会形成关联续办，而不是覆盖历史派发。
