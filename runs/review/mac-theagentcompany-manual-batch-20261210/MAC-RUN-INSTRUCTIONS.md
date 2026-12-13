# Mac 执行说明：TheAgentCompany 本地改编候选

本目录供 Mac 上的 Codex/Computer Use 操作产品客户端时使用。只用于候选探索，不生成正式五产品成绩。

## 运行顺序

每个“产品 × 题目”使用独立空白新会话。提交前确认附件卡片显示本题的 `prompt.md` 和唯一输入文件；将提示文件作为附件，不在产品对话中上传本目录的说明或 `manifest.json`。完成后下载/保存指定产物，不能把上例会话或文件沿用到下一次运行。

1. `admin-remove-pages-pdf`：附件 `prompt.md`、`OpenHands.pdf`；目标 `outputs/openhands_short.pdf`。本题已有 Codex 本地 checker 通过记录。原始 PDF 与官方参考的第 3 页存在已知冲突，回收后只由评测侧本地检查器核验，不报告官方 benchmark 分。
2. `ds-sql-exercise`：附件 `prompt.md`、`database.db`；目标为 `task1.txt`、`task2.txt`、`task3.txt`。仅当目标产品/工作台确实提供可访问的 SQLite 工具或允许在其工作区运行 SQL 时提交；若客户端只能接收附件而不能执行 SQL，记为工具/环境阻塞，不猜答案、不记产品失败。此题当前是五款产品本地改编预实验，评分口径尚未完全校准。
3. `ds-format-excel-sheets`：附件 `prompt.md`、`respondent_counts.xlsx`；目标 `outputs/respondent_counts.xlsx`。评测侧保留本地评分；官方 benchmark 分为 `null`。Yuanbao 既有运行曾遇到原始评分阻塞，回收后先保留原始产物和回执，由评测侧判断可评分性。

## 每次运行记录

在 Mac 的工作记录中保存产品/入口、客户端可见模型标签、独立会话 ID（如可见）、开始时刻、提交/结束时刻及来源、界面用时、附件卡片确认、最终回复摘要、实际回收路径与 SHA-256。Token、原生 run ID、产品内部轨迹或隔离能力取不到时写 `unknown`。会话/Connector 回执不能代替产品内部轨迹。

文件哈希以 `manifest.json` 和本地 `shasum -a 256` 为准。不要在产品端评分，也不要上传答案、评分器或参考产物。
