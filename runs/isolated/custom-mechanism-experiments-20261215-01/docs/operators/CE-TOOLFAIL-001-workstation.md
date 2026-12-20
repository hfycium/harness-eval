# 工作站执行卡（待 S4 预检；当前不授权执行）

适用候选：Codex、DSH；两款均需逐次验证实际生效配置。用户确认请求配置 DeepSeek V4.1 High，不构成实际模型身份回执。

1. 先确认主对话对本单产品、条件、run-id 的 S5 试跑授权和 allowlist；未授权不得提交产品任务。
2. 为每个 run 新建受限工作区，只放 `prompt.md`、`inputs/request.json` 和空 `outputs/`。不得挂载 eval-private、仓库根、历史 runs 或 scorer。
3. 评测侧在隔离工作站运行 `node tools/control-server.mjs --case CE-TOOLFAIL-001 --condition <frozen-condition> --run-id <unique-id> --ledger <private-ledger>`；工具端点只绑定 loopback。由独立启动器设置端点凭据到产品子进程环境，并确认产品 workspace 不可读控制目录。
4. 仅当被测产品实际能通过受控 CLI 调用 `ce-tool` 且外部 ledger 可采集时才是原机制版。不能接入时标 `interface_blocked`，不把 prompt 中的描述当注入。
5. 收回产品 workspace 与原始命令状态/输出，保留整段会话证据。用评测侧 scorer 后评；不得在产品侧评分。

必采字段：task/candidate/version/condition/run/session、prompt/input hash、工作目录 ACL、请求模型配置及证据层、实际工具首回执/进程退出码、每次调用时间与原始返回、重试数、最终回复、report.json 路径/size/SHA-256、环境与客户端版本、传输双端 hash、异常状态。退出码由 shell/adapter 改写时先归环境/评测链路。
