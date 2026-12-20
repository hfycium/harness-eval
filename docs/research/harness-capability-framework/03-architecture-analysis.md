# 03 代表性 Agent 架构分析

以下为公开源码/官方资料能支持的架构事实与研究推导。revision 应在复现实验时冻结；本文不声称这些机制在闭源同名产品中都可见。

| 系统/一手证据 | 机制事实及位置 | 对能力观察的启发 | 证据边界 |
|---|---|---|---|
| OpenAI Codex CLI [仓库](https://github.com/openai/codex)；当前 main 变动快 | Rust CLI、sandbox/approval、MCP、工具/turn 流程可在 `codex-rs/core/`, `codex-rs/exec-server/`, `codex-rs/tui/` 查阅；按研究日取 Git SHA 后使用 `rg` 定位 | 工具执行、权限门、状态/事件、用户审批分别记录 | Codex CLI OSS 不等同 ChatGPT/Codex 云产品；必须报告 revision |
| Claude Code [官方概览](https://docs.anthropic.com/en/docs/claude-code/overview) 与 [安全](https://docs.anthropic.com/en/docs/claude-code/security) | 官方说明终端 agent、代码库读取/编辑/命令、工具权限与审批配置 | 黑盒可操纵权限/模式并记录 UI 与工具结果 | 不公开完整 orchestrator 实现；文档是厂商主张，不能补写内部 loop |
| OpenHands [论文](https://arxiv.org/abs/2407.16741), [backend architecture](https://github.com/OpenHands/docs/blob/main/openhands/usage/architecture/backend.mdx), [SDK 源码](https://github.com/All-Hands-AI/openhands/tree/main/openhands) | Agent、事件流、Runtime 分层；runtime 执行动作并回事件；工具/沙箱适配 | 事件可作完整过程轨迹，事件重放利于归因 | main 分支需固定 SHA；平台设计不自动代表所有部署 |
| SWE-agent [论文](https://arxiv.org/abs/2405.15793), [源码](https://github.com/SWE-agent/SWE-agent) | ACI 将模型动作映射至有限 shell/editor 操作，并格式化 observation；关键实现位于 `sweagent/agent/agents/` | 直接操纵命令 affordance、输出长度、历史压缩，测任务成功和动作效率 | 论文性能受模型、任务和容器设定限制 |
| Aider [架构文档](https://aider.chat/docs/architectures.html), [源码](https://github.com/Aider-AI/aider/tree/main/aider) | repo map、编辑格式、lint/test、git 交互等；入口可在 `aider/coders/`, `aider/repomap.py` 查看 | 文件选择、差异应用、自动 lint/test 是可观察机制 | CLI coding 场景，不代表 GUI办公 Harness |
| Cline [仓库](https://github.com/cline/cline) | VS Code 扩展形态，工具使用/审批/浏览器、MCP 等模块可源码追踪 | 人机审批、工具发现、工作区权限适合做黑盒/灰盒观察 | 分支演进快，源码描述要锁定 tag/SHA |
| Gemini CLI [仓库](https://github.com/google-gemini/gemini-cli) | CLI agent、工具、MCP、审批及 context 配置；可查看 `packages/core/src/` | 指令/上下文、工具路由与 policy 模式实验 | 开源 CLI 不是云端 Gemini 产品内部实现 |

## 生命周期映射

输入装载→指令/上下文；模型调用→状态编排；工具 schema/发现→工具适配；动作执行→环境边界；异常→恢复弹性；核验与完成→验证终止；审批与接管→治理；事件/日志→可观测。成本/超时跨越所有层。多 Agent 不另立一级分数：作为编排子能力，按交接正确率、冲突率、额外 token/时间和可审计轨迹测量。

对五款闭源/混合产品采用统一黑盒协议：记录产品版本、入口、模型/模式显示及其来源、设置、附件送达证据、调用与返回可见范围、用户干预、产物哈希、执行时间。测试同任务在权限/工具返回/故障条件改变时行为是否合理。UI 显示“搜索/记忆”只证明入口显示；实际结果和轨迹才可证明本次动作。对不可见内部提示、检索和服务端工具标 unknown。
