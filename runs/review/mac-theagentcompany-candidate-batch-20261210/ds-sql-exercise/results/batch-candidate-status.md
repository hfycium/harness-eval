# SQL 本批候选状态汇总

本汇总只记录工具可用性与运行状态，不含 SQL 答案或评分。附件 `prompt.md` 和 `database.db` 没有在下列工具阻塞会话中上传；WorkBuddy 取消运行除外，其两附件已在独立空白会话中确认并提交。

| 产品 | 本批状态 | 依据 / 记录 |
| --- | --- | --- |
| Codex | 工具检查阻塞；未提交任务 | [codex-exploration/record.md](codex-exploration/record.md)：Computer Use 无法打开 Codex 客户端；没有运行 SQL。 |
| DSH | 环境阻塞；未提交任务 | [dsh-exploration/record.md](dsh-exploration/record.md)：应用/浏览器清单中没有 DSH 或可验证的 SQL 工作区。 |
| WorkBuddy | 提交后取消；结果不确定 | [workbuddy-cancelled-run/record.md](workbuddy-cancelled-run/record.md)：意外读取未上传的 `MAC-RUN-INSTRUCTIONS.md` 后立即取消；不读取/回收短暂显示的部分产物。 |
| 豆包工作 | 新建任务阻塞；未提交 | [doubao-work-exploration/record.md](doubao-work-exploration/record.md)：新工作任务控件不可用，无法建立空白独立会话。 |
| 元宝专家模式 | SQL 工具阻塞；未提交 | [yuanbao-exploration/record.md](yuanbao-exploration/record.md)：新空白会话可见专家模式，但未发现 SQLite/终端/SQL 执行工作区。 |

本批未产生可回收的 `task1.txt`、`task2.txt` 或 `task3.txt`，不推断或补写查询答案。所有状态均为候选探索，不代表正式评测或题目准入。
