## Context

历史记录 `doubao-work-connector-smoke-2026-11-23` 证明一次人工启动的豆包工作客户端能够调用本机 stdio 队列 Connector，领取一个合成任务、提交文本产物，并由 Runner 回收及精确验收。它不证明产品自动化执行上下文与桌面客户端共用 Connector 配置。

飞书帮助资料显示豆包工作伙伴自动化包含定时、飞书事件和 Webhook 触发；旧版帮助资料还描述任务创建后可点击“运行”并查看该自动化的运行日志。公开资料未说明当前客户端的具体界面、每次运行的独立会话 ID、自动化环境是否支持本地 stdio MCP，亦未说明运行文件系统边界。当前本机 DoubaoWork 进程存在，但没有可见顶层窗口；本轮未观察到可操作的自动化界面。

Runner 已支持 Connector 队列任务和 SpreadsheetBench 宿主评分。评分代码在产物复制进 run archive 后，仅在目标 artifact 标为 `collected` 时，把归档文件、答案、比较器 revision 和哈希交给独立评分进程；评分输出必须位于 run 和产品工作区之外。

## Goals / Non-Goals

**Goals:**

- 用豆包工作当前真实支持的单次自动化入口完成一个虚构、非计分任务。
- 验证每次运行可区分、只领取一次、使用实际返回的 run_id、终结提交一次，并将 Connector 回执与 Runner 产物回收关联。
- 自动化链路通过后才使用固定官方评分器，并保存 run_id、评分器版本/hash、原始分数和逐格诊断。
- 对未验证的上下文独立性、答案文件可见性及内部轨迹明确记录 unknown。

**Non-Goals:**

- 不创建周期任务、不运行公开 Benchmark、不消费现有正式队列。
- 不将普通豆包 API 或人工单聊描述成豆包工作自动化入口。
- 不将 WorkBuddy UI 自动化选择器、会话语义或本机 Connector 能力外推到豆包工作。
- 不声称单独会话意味着文件隔离、容器隔离或盲测成立。

## Decisions

1. **先实测产品入口，再写触发器。** 只有观察到当前 UI 中的一次性运行控件或取得官方支持的调用合同后，才实现专属触发桥。旧版文档里的控件名称不能当作当前客户端 selector 或接口。
2. **保留本机 stdio Connector 作为待验证边界。** 自动化执行上下文必须实际完成 synthetic `claim_next_task` 与 `submit_result` 才算可达。若自动化是云端且不支持本机 stdio，记录该边界并停止该链路；替代方案优先使用产品明确支持的 MCP/远程 Connector，或退回已验证的人工客户端启动加宿主自动评分。未经安全审查不建立公网反向隧道。
3. **沿用 Runner 的回收后评分顺序。** 不在 Connector 提交回执前评分；不向产品提供答案、比较器路径或历史 run 目录。若 Runner 归档哈希与 Connector 返回哈希不符，评分不得启动。
4. **任务身份按证据区分。** Runner `run_id`、产品自动化配置 ID、自动化单次运行/会话 ID 和 MCP request ID 分开保存。缺产品单次运行 ID 时不以 Runner run_id 冒充。
5. **不配置 recurring trigger。** 仅使用产品当前支持的“运行一次”或单次 Webhook 触发。若必须创建持久 Webhook 任务，先禁用其重复触发用途，且不能设置定时周期。

## Risks / Trade-offs

- [自动化运行不能访问本机 stdio 服务] → 先在独立队列用一次合成任务验证；失败时不改用普通 API 冒充，记录支持的替代接入方式。
- [UI/日志只显示自动化定义 ID而不显示单次 run ID] → 只有能关联唯一日志项、Connector request 和 Runner run 后才验收独立运行；否则保持 unknown。
- [新上下文仍可读取答案或其他 run 文件] → 评分与答案保持宿主侧，明确将文件隔离标为 unknown，直到独立边界探测通过。
- [评分发起过早或评错 artifact] → Runner 仅在 archive entry collected 且 SHA-256 已记录后调用；输出使用新目录并引用同一 run_id。

## Migration Plan

不迁移历史 run 或旧分数。链路验证使用仓库外的专用临时队列和工作区；通过后才为新的产品自动化 run 启用现有固定评分器。任一步失败时保留该新 run 的原始证据，不自动重发、不复用 run_id、不触碰正式队列。

## Open Questions

- 当前豆包工作伙伴自动化界面在哪里，是否仍有立即运行控件？
- 自动化每次执行是否产生可见且唯一的 run/session ID？
- 自动化执行环境能否启动/访问用户配置的本机 stdio MCP Connector？
- 自动化运行是否使用桌面客户端的隔离工作区，答案/其他运行文件是否可达？
- Webhook 自动化能否使用一次性 POST 触发而不设置周期任务？
