# sde-create-sqlite-database · synthetic-local-0.1.0

本地 CSV→SQLite 确定性改编，源于 TheAgentCompany 1.0.0 静态任务合同。它用合成数据替代未授权的 OwnCloud 财务报告；不是官方题目运行。金额、类别与记录均为虚构测试值。产品输入目录仅有两份 CSV。

评测侧答案清单、SQLite scorer 和校准器独立存放于 `runs/review/admission-closure-20261212/eval-side/sde-create-sqlite-database/`。评分检查数据库完整性、表/列与类型、主外键、全部记录、两条查询结果、空跑和关键错误反例。当前准入仍需确认 Harness 运行环境带 SQLite 读写工具、实际 per-run 文件边界和产物回收路径。