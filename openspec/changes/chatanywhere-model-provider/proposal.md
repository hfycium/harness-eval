# ChatAnywhere 模型提供方接入

为 Codex 和 DSH 增加独立的 ChatAnywhere 接入配置，默认请求 `deepseek-v4.1-flash-1017` 和 high 档推理。其他模型 ID 只有在当前提供方模型目录确认可用并经项目显式选择后才配置。ChatAnywhere 凭据独立于现有 DeepSeek 官方凭据，以当前 Windows 用户 DPAPI 保存；运行记录只保存凭据来源和存在性，不保存密钥。

这项改动不修改用户现有 DSH/Codex 登录状态、个人配置或 DeepSeek 凭据。模型与档位在配置中表示为请求值，只有服务端回执可核实时才可称为实际生效值。

2026-12-09 更新：曾将 `deepseek-v4.1-1017` 加入 Codex 配置白名单；这只放行本地配置，不证明提供方接受该模型 ID。

2026-12-10 更新：使用当前凭据查询 `GET /v1/models` 得到 HTTP 200，可见目录仅返回 `deepseek-v4.1-flash-1017`；对 `deepseek-v4.1-1017` 的 DSH 请求收到 403。项目默认模型 ID 统一采用 `deepseek-v4.1-flash-1017` / high。
