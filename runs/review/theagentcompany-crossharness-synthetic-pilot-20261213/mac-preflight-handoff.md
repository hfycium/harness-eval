# Mac GUI 候选预检回传

来源：用户转交的 Mac Codex 预检回报。时间：2026-12-13 01:41:13 Asia/Shanghai。此次仅检查客户端状态和材料哈希；没有产品会话、题目提交、产品输出或评分。

| Harness | SQLite | 会议表格 | 会议反馈 | 设备侧依据 |
|---|---|---|---|---|
| WorkBuddy | blocked_boundary_unverified | blocked_boundary_unverified | blocked_boundary_unverified | UI 显示 5.12.3、“专家·技能·连接器”、资料库和本地文件路径；已有越界读取证据，需提供独立隔离证明。 |
| 豆包工作 | blocked_boundary_unverified | blocked_boundary_unverified | blocked_boundary_unverified | 当前是旧股票分析会话，会话 ID `38459671427291650` 只作阻塞证据；界面可见本地电脑/资料库/插件，需证明本地工具和连接源无法读取未上传文件或旧运行，并确认空白会话和模式。 |
| 元宝专家模式 | blocked_boundary_unverified | blocked_boundary_unverified | blocked_boundary_unverified | 当前是旧股票分析会话，会话 ID `0SmdzW07yR3` 只作阻塞证据；界面可见本地附件、技能、命令和文件读写活动，需证明访问限制在本例附件内，并确认空白会话和模式。 |

Mac Codex 报告称其当时读取的材料目录内 13 项输入/prompt 哈希全部匹配；操作卡引用了根目录 `SHA256SUMS.txt`，而非其提到的 `product-inputs/SHA256SUMS.txt`。网络、模型、token 和 UI 用时 unknown；未提交，因此没有产物哈希。

该状态不代表三款产品失败或 0 分，也不把旧股票会话标成本批 run。由于未完成边界证明，本批 9 个 GUI 组合暂不提交。解除条件：在 Mac 端提供每款 Harness 的独立隔离证据，或使用被限制到仅可读取本例附件的隔离账户/配置；确认新空白会话及本例模型/模式；之后以新 allowlist 执行新 run。

Mac 端来源文件：`/Users/dlp--test/Documents/Codex/2026-12-13/mac-codex-v1-v2-mac-theagentcompany/outputs/mac-pilot-preflight-report.md`（未从 Mac 回收原件；本记录只转述用户提供的内容）。
