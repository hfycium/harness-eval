# M2 日常使用验收（2026-12-13）

## 范围

复用既有 OpenSpec `collaboration-task-board-app-server`；不启动产品、不访问/修改评测业务文件，不改 Runner/Adapter/Connector 或评测记录页。真实任务只读核对 `docs/归因与独立复核规范.md` 与两份评测 Skill。

## 默认服务与正式 SQLite

- SQLite：`%LOCALAPPDATA%\HarnessEval\collaboration.sqlite`。
- 写入前只读检查：revision 3，1 条既有任务 `M2 default SQLite acceptance 2026-12-12 - HOLD NO DISPATCH`，0 dispatch；没有合并 M1 localStorage 或临时 SQLite。
- 本次创建 task `cb45b922-0820-4b74-8171-38f938d021c2`。正式库最终 revision 10，2 条 task；旧 HOLD 任务仍 ready 且无 dispatch，本次 task accepted。
- 服务在 `127.0.0.1:8787` ready，最终代码变更后仅重启经命令行核实为本项目 `local-service.mjs` 的服务进程；最终 PID `33244`，HTTP health 为 `ready/sqlite`。正式数据库 revision/task 数未变化。
- Edge headless 打开正式服务页面并读取正式库 revision 10；“已完成”分组中能看到本 task。浏览器 smoke 在临时库中验证六个分组、范围字段、任务文件及短消息长度。

## 原生 Thread 跨轮次派发

- 重用既有 harmless Thread `01a26a93-ad02-7b10-87fc-6bdd84a0c99a`（`Harness collaboration harmless channel test`）；定向 Host read 显示 idle，cwd `F:\大学\大三上`，可访问仓库绝对路径。没有创建 Thread。
- 同一 Thread 此前已完成 2026-12-12 无害 ping/只读轮次；本次为新的只读项目任务，验证跨轮次恢复与再次派发。
- Host 发出的消息为 518 UTF-8 bytes，字段只有 task_id、短目标、版本化任务文件绝对路径、结果 JSON 路径和边界提醒；没有附任务全文或其他对话上下文。
- 任务 Markdown：`runs/collaboration/tasks/cb45b922-0820-4b74-8171-38f938d021c2.md`，SHA-256 `f23110446ebdfd9a24b72fd955151387f8c63dae4cde5acb8456ac885443bd11`。
- 结果 JSON：`runs/collaboration/results/cb45b922-0820-4b74-8171-38f938d021c2-c5e5077e70ee.json`，SHA-256 `D79B78CC1CAF6F15ADE9A7306D1C3877461A67C0FD45755B5D8D46EB61167A73`。
- task/thread/dispatch/turn/message：task `cb45b922-0820-4b74-8171-38f938d021c2`；thread `01a26a93-ad02-7b10-87fc-6bdd84a0c99a`；dispatch `182ff6c4-1719-4a02-9b54-1c3571776d10`；turn `01a26b1d-c549-75e1-9a9b-b258ade5ec5f`；response `msg_01fa0ed2696de749016b1d789414a887d2a6db46a70ddf451a`。
- `send_message_to_thread` 接受并返回相同 thread ID。首次 wait 60 秒超时，读取状态为同一 turn `inProgress`；使用返回 cursor 继续 wait，收到 `turnCompleted`，完成耗时 84,325 ms。没有重发。Token usage：Host 接口未提供。
- 收到的报告指出两个 Skill 已包含部分归因/复核要求，但均缺复核抽样覆盖规则；启动 Skill 还缺统一责任分类、单例记录合同及盲审/真人复核的细节。主对话用 `rg` 对照规范第22、24、39、47、57行及 Skill 原文核对缺口，未改三份输入文件。
- 原始结果的 `validation_results` 是对象数组，不符合服务要求的 string 数组。原 JSON 未覆盖；主对话读取后显式将各项转成字符串，并在提交摘要记录该转换。task 进入 `submitted` 后主对话调用验收，最终 task `accepted`，dispatch `completed`，dispatch event 5 条。该输出格式偏差作为结果合同验收提示保留。
- 形式上 task/dispatch/提交/验收调用了共享 SQLite repository 与同一 MCP handler contract；本会话工具目录没有 `collab_*` Host MCP 工具，因此通过一次性本机 Node helper 调用 repo/handler；**这次没有从 Codex Host 本身调用已注册 MCP 工具**。`E:\.codex` 的 CLI 配置显示 `harness_collaboration` enabled，需安全重载客户端后再验 Host MCP 的实际可见性/调用。

## 验收矩阵

| 项目 | 结果 |
|---|---|
| 默认服务与正式库 | 通过；旧任务保留，未迁临时数据 |
| 短消息 / 1000 UTF-8 限制 | 通过；本次 518 bytes，长任务内容在任务 Markdown |
| 同一 Thread 跨轮次及再次派发 | 通过；当前任务完成并回写 |
| wait 主动完成通知 | 当前回合内收到；首个 wait 超时后凭 cursor 续等 |
| 忙碌/重复/unknown 拒绝 | Mock/SQLite 幂等测试已覆盖；本次未对真实正在运行 Thread 注入忙碌状态 |
| 主对话结束后的通知 | 没有后台 webhook；必须等用户再次进入主对话后定向 read |
| 原客户端实时可见、真人中途干预 | 未经真人目视/中断验证；Host read/wait 可见性不能替代桌面验证 |
| 结果回看板/主对话验收 | 通过；submitted → accepted；dispatch result_pending_review → completed |
| 日常工作 Thread 绑定 | 等用户确认目标 ID；未向候选工作 Thread 发送任何内容 |
| MCP Host 实际工具调用 | 当前会话工具目录缺 collab_*，待安全重载后复验 |

## 日常选择与绑定方法

主对话先 Host `list_threads` 仅按标题/状态/工作目录展示少量候选；用户确认一个后，在任务详情点“绑定已有对话”，粘贴其 Thread ID 并确认。浏览器不枚举、不读取内容。当前 Host 元数据存在多个候选；唯一明显 Harness 相关 idle 候选标题为“对话三：高分经验落实与结果分析”，但尚未得到用户明确选择，因此未绑定或派发。
