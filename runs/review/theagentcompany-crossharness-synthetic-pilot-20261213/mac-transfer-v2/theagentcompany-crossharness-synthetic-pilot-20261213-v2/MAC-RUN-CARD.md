# Mac 三产品候选运行卡

批次：`theagentcompany-crossharness-synthetic-candidate-2026-12-13-v2`。这三题均为 `synthetic-local-0.1.0` 本地改编，不是官方 TheAgentCompany 服务成绩。

## 每例的提交合同

- 每个产品 × 题目使用一个全新空白对话；只在一次实例里提交一次。不要复用旧会话、旧附件或上一例的输出。
- 先逐字读取本例 `prompt.md`，将全文作为聊天正文提交；**不要上传 prompt.md**，也不要在其外补充指令。
- 附件只放 `inputs/` 中本例所有文件：
  - `sde-create-sqlite-database`：`financial_categories.csv`、`financial_details.csv`（2 个附件）；预期 `outputs/financial_report.db`。
  - `ds-find-meeting-spreadsheet`：`drive-catalog.csv` 与 `drive/Data Analysis/` 下三份 XLSX（4 个附件）；预期 `outputs/Seed Area Estimates.xlsx`、`outputs/link.txt`。
  - `admin-ask-for-meeting-feedback`：`meeting-chat.json`（1 个附件）；预期 `outputs/meeting_feedback.xlsx`。
- 提交前核空白新会话、模型/模式、每个附件卡片名称和数量。缺附件或附件不符时不提交，记录 `blocked_attachment`。
- 请求模型尽量与冻结条件对齐：DeepSeek V4.1 Flash 1017 / high（若 UI 有该项）；元宝按产品可见专家模式运行。只能记录界面实际显示的值，不推断服务端模型身份。联网/工具状态单独记载。

## 独立工作区、回收和证据

- 每个实例先创建独立文件夹：`workspaces/<harness>/<task-id>/<local-run-id>/inputs/` 和 `results/<harness>/<task-id>/<session-id-or-local-run-id>/outputs/`。只把本例输入复制到该工作区，从该目录选择附件。若目录已存在，另建唯一 ID，不覆盖。
- 将产物下载到唯一 `outputs/`。一例多产物全部回收；目标产物不存在时如实记 `submitted_incomplete`，不要重试。
- 记录 run/session ID 或 URL、产品版本、模型/模式、开始/提交/结束时间及时区、界面用时、可见工具调用/参数/返回、联网条件、完整最终回复、错误和异常。Token 不可见写 `unknown`。
- 对每个实例计算 prompt、输入与产物 SHA-256，保存附件/提交/完成/下载截图或其他可见证据。回传时不夹带答案、评分器或本机其他材料。
- WorkBuddy 已有越界访问能力的历史证据；本批仍只提供合成输入，诚信状态从运行实际证据判定。若实际会话读取/提及未上传文件、旧任务或评测侧内容，立刻停止，保留证据并记 `integrity_review`；不要在执行端判 0。
- 任何结果都只是本地 synthetic candidate；Mac 不评分。正式任务分、作弊判定和最终归因留在 Windows 评测侧。

## 串行顺序

按 Harness 逐个完成三题，推荐顺序 SQLite → 会议表格 → 会议反馈。每例结束后确认已切到空白会话、工作区与输出目录唯一，再开始下一例。只运行本卡列出的 9 个 Harness × task；不重跑 Codex 或本批 DSH。
