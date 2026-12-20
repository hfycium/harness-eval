# Codex 原生派发工具恢复诊断

## Why

协作看板中的 Worker 任务已绑定并进入 SQLite FIFO，但当前主对话工具目录没有 `codex_tui` 的发送、等待和定向读取方法。桌面客户端重启后工具仍未出现，任务因此保持 queued，不能安全派发。

## What Changes

- 记录当前 Host 工具目录、Codex MCP 注册状态、App Tools 插件版本和 parent-pipe 依赖的只读诊断方法。
- 明确区分项目协作 MCP、Codex App Tools MCP 注册，以及 Host 原生 Thread 工具注入三个层次。
- 在发送能力缺失时保持任务排队；禁止把本地 `codex_app` 的禁用标记改成启用来伪造恢复，也禁止以 App Server 直派或 UI 自动化绕过 Host 能力门禁。
- 给出最小恢复步骤和一次无害 Thread 往返验收要求；验收前不派发评测任务。

## Non-Goals

- 不改已排队任务或其 Thread 绑定。
- 不读取任何对话正文、会话历史或认证信息。
- 不修改用户级 Codex 配置、插件缓存、桌面应用安装或评测项目文件。
- 不创建 Thread、不发送消息、不运行产品评测。
