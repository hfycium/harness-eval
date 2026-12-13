# Copyable handoff prompt for the primary conversation

```text
请接收本批 TheAgentCompany synthetic-local 跨 Harness 候选试跑交接。只依据仓库中的本批记录与面板，不读取其他对话历史；不要重跑已有产品任务，也不要改原始分数或历史运行。

批次：runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/
计划：3 道本地合成改编题 × DSH / WorkBuddy / 豆包工作 / 元宝专家模式，共 12 项；已有 Codex 3 项未重跑。

已完成并评分的 DSH 候选运行：
- SQLite：12/12，run_id 2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad；产物 SHA-256 94ef9365e5cbe8335a069c532ab634f4fc2ded7f524642b3844401e110476a53。
- 查找会议表格：2/2，run_id 2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e；工作簿 SHA-256 650deb03b851168b3fab83f80d790ec5cefddfab0fac93cb646b55cb0b6b54a7；链接 SHA-256 aa9a0425baba457f2307bf0a5a560791f1b5f46d5446ce77a6a56f6f705ffb92。
- 会议反馈：4/4，run_id 2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09；产物 SHA-256 7a1d1d5f8ecf83edc91a8973904838a99cbcb18290b2d9e9934f5a5cb641a974。
- 三项均为本地候选分，官方 benchmark score 为 null；26 组远端/本地运行记录、轨迹、产物及 preflight 文件哈希全部一致。每项 preflight 为 boundary_holds。

审阅事项：task run.json 中 model_request_success 和 credential-absence 校验字段写为 false。共享 Runner 的检查逻辑错误地在 task workspace 查找 preflight 专用 probe-result.json；preflight API smoke 成功，正式任务事件中有可见工具调用与返回、usage 事件。正式任务 API 请求状态仍为 unknown。请独立审阅该 Runner 证据缺陷及其对候选分采信范围的影响；保留原始字段，不修改共享 Runner。work-items 将三项 DSH 留在 independent review 阶段。

重复运行披露：仓库面板原已存在同题、同 prompt、同输入及同 scorer 的 DSH 12/12、2/2、4/4 结果。本批又执行了三次；case wrapper 的输入源路径不同，其余产品可见任务合同、输入、prompt、scorer 相同。新旧结果均保留，面板将新结果标为重复候选运行，不把它们视为额外 Harness 条件。

Mac：后续 v3a 报告确认 9 项均未提交任务，未产生任务 run ID、产物或分数；这些是 `blocked_boundary_unverified` / `integrity_review`，不是产品失败或 0 分。两个 synthetic canary 已创建但未上传、未让产品读取，因此没有 canary 拒读证据。执行端报告包根清单 13 项和输出校验清单 13 项匹配；文件未传回仓库，当前只记录为执行端自报，未在本地复算。WorkBuddy 的安全沙箱声明无法确认实际文件/命令范围，旧表格面板仍可见；专家菜单误触打开 Y58S 草稿和 Scienceora 连接提示，草稿未发送、连接未接受。腾讯文档/会议开关关闭，但作用范围未知。豆包工作新任务页选择了“本地电脑”，未见会话级禁用或附件限制。元宝预检会话 `0SmdzW07yR4` 显示 Hy4 专家模式，未发现会话级隔离设置。详情见 `runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/mac-v3a-preflight-user-reported.md`。

下一步不是再次发送旧预检提示：需要先为每款产品找到并启用可验证的会话级技术边界，然后再用合成 canary 验证其效果。若产品没有可证明的边界，该产品三题继续 blocked，或从本次隔离候选批次排除。执行端完整回执路径见 `mac-v3a-preflight-user-reported.md`；SHA-256 未在本机复核。

已更新：本批 FINAL-RESULTS.md、work-items.json、面板三题 DSH 重复运行证据、SpreadsheetBench evidence index（168 条、无重复 ID、未改分数/人工标注）以及现有 OpenSpec tasks.md。OpenSpec validate 通过，Node/Python 静态检查通过，work-item 无 schema/evidence 校验错误。完整运行记录见本批 FINAL-RESULTS.md；本批状态和后续动作见 work-items.json 与 MAC-CODEX-PREFLIGHT-PROMPT-v3.md。

请主对话确认：本地候选分的采信边界、三项 DSH telemetry 审阅结论，以及 Mac 隔离预检的继续/停止决定。不得把本批结果写成 TheAgentCompany 官方分或五 Harness 正式比较。
```
