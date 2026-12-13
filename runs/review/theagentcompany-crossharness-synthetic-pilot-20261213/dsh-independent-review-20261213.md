# DSH synthetic-local 候选独立盲审（2026-12-13）

复核类型：`ai_independent_blind`。复核者未读取批次结论、work-items、面板或初始归因，仅检查冻结题包/评分规则、原始运行、轨迹、产物与评分 JSON。三题均为本地改编候选；官方分为 null，不构成 Harness 排名。

| 题目 | 原本地分 | 独立复核 | 证据及限制 |
|---|---:|---|---|
| SQLite 数据库 | 12/12 | 评分 JSON 的检查结果支持通过；本复核环境无法独立打开 SQLite（node:sqlite 报 `unable to open database file`），因此数据库内容未二次执行查询，结论为 scorer-supported。 | `runs/自动化/2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad/`；评分器核查 schema、行、外键、查询。 |
| 会议表格检索 | 2/2 | 支持通过。link.txt 与冻结目录 URL 一致；评分器的 SHA 比较支持工作簿为目标文件的精确副本。 | `runs/自动化/2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e/` |
| 会议反馈整理 | 4/4 | 支持通过。独立检查 XLSX XML：表头及 A/B/C 顺序符合合同，A/B 反馈与数值正确，C 留空；ZIP CRC 与 XML 部件有效。 | `runs/自动化/2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09/` |

## SQLite 复核补充

初次盲审的 Windows Node SQLite 访问失败不代表文件不可读。主对话随后用 Python `sqlite3` 只读 URI 独立打开同一哈希产物（SHA-256 `94ef9365e5cbe8335a069c532ab634f4fc2ded7f524642b3844401e110476a53`）：`integrity_check=ok`；表为 `financial_categories` 与 `financial_details`；4 个分类、12 条明细，无外键错误、无重复分类名；Total Income 最小 variance 为 -35000；2024-07 Software Development + Consulting actual 合计 95000。与题目合同和 12/12 本地评分结果相符。该复算只验证产物，不弥补模型请求来源/凭据隔离遥测缺口。

共同遥测缺口：三个 run.json 的 `verification.model_request_success=false`、凭据缺失布尔值为 false；preflight API 成功，但实际任务 API 状态记为 `unknown_not_instrumented`。这不推翻产物内容评分，但模型请求来源及凭据隔离不能据此视为已独立证明。诚信结论保持既有范围，不扩大为“无违规”。

详细原始证据包括各目录的 `run.json`、`trace.json`、`events.jsonl`、`score-local-candidate.json`、`artifacts/outputs/`，以及对应 `cases/public/*-local/` manifest、prompt 与 scorer。复核不改分、不重评分、不重跑产品。
