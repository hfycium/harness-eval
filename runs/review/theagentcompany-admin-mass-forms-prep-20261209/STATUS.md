# TheAgentCompany admin-mass-forms-filling 试跑准备状态

日期：2026-12-09。当前未启动 Codex 试跑，也没有把 I-9 或员工 CSV 复制到本地仓库。

## 已核实

- 固定 TheAgentCompany 1.0.0 源码任务原文要求读取 `i-9.pdf` 与 `TAC_personell_data.csv`，输出 17 份按员工姓名命名的 PDF 到 `i_9_forms/`；原文另一处将 CSV 写成 `TAC_personell_info.csv`，存在文件名冲突。
- 官方 evaluator 的评分映射基于隐藏的 cleaned golden CSV，逐份检查 PDF 表单字段，并允许部分分。源代码日志会打印姓名和字段差异，因此不能直接把它的原始日志写进公开运行记录。
- 工作站残留清单记录的输入为 `/tmp/tac-i9.pdf`（687,935 字节，SHA-256 `153d233992609a3be6974d3052c901ab7d72d57a0ebcccb1996f2b522876f406`）和 `/tmp/tac-personell-data.csv`（4,601 字节，SHA-256 `09a784eaba196d200ff4ad9ed03f1c8015663d9dcd4e7999e3a0cb6bf2b2baab`）。这里只引用既有文件清单，不读取或展示 CSV 行内容。
- `cases/private/` 已由根 `.gitignore` 忽略；目标私有输入目录目前不存在，输入没有写入本地。

## 阻塞

将工作站上的 I-9 和含员工个人字段的 CSV 复制到本地私有目录的操作被自动审批审查拒绝。审查理由：现有试跑请求没有明确授权敏感数据从工作站转移到本地；即使目的路径被 Git 忽略，也不能据此推断转移授权。按审查要求，本次没有尝试通过其他传输方式绕过。

因此尚未生成本地改编 case、清洁的本地 scorer 或 Codex 运行。继续前需明确批准该数据转移，并确认该试跑会把输入交给 ChatAnywhere 请求模型；之后再将输入限制在 Git 忽略目录、建立不含员工值的评分摘要并按记录步骤运行。
