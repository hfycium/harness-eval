# SQL 商品分析：题目与五产品记录

整理日期：2026-12-05。范围：TheAgentCompany `ds-sql-exercise` 的 Windows 本地改编预实验；五款产品各有一次完成任务并回收产物的记录。历史结果不代表稳定排名。

## 题目与输入

提供商品 SQLite 数据库，要求输出三个 TXT：商品总数、商品类别数、电子产品价格最高的三项（名称与价格）。本地输入中的答案是 20、3，以及 Gaming Laptop G1 1799.99、Professional Laptop T1 1299.99、Tablet Pro T1 899.99。详见[实际题面](../../cases/public/theagentcompany-ds-sql-exercise/prompt.md)、[执行合同](../../cases/public/theagentcompany-ds-sql-exercise/case.json)。

## 来源与适配

来源 [TheAgentCompany 固定源码](https://github.com/TheAgentCompany/TheAgentCompany/tree/98b68ef82a47690c316f42fddb05baafaab56851/workspaces/tasks/ds-sql-exercise)。原题 Linux `/data/database.db` 与 `/workspace` 改为 Windows 工作区 `inputs/database.db` 和当前目录，允许使用可用 SQLite 工具；数据库按固定源码的 `init.sql` 在本地生成，SHA-256 `dd2391a0df10735ed2133037e411c87173592dea57e49e40154e0f5a72f6b3d2`。尚未与官方镜像中初始化后的数据库逐项比较；本次是本地改编，不是官方完整环境。[来源与改编](../../cases/public/theagentcompany-ds-sql-exercise/来源与改编.md)

元宝网页入口不能直接接收本题 SQLite `.db`，因此完成运行时改用 `inputs/database_dump.txt`，保留同一 schema 和行数据，并相应调整了提示词，让它从文本数据中完成同样三项查询。数据库路径、输入表示和少量提示词措辞属于为产品接入所需的适配；三项任务、数据内容、期望答案和本地评分标准保持一致，预计对答案是否正确的判定影响很小。输入格式与提示词并非完全相同，比较仍不能视为严格控制实验，也不能单独归因于 Harness。[元宝运行记录](../../runs/自动化/2026-12-04T174644-045Z-theagentcompany-ds-sql-exercise-yuanbao-sql-dump-yuanbao-web-c347cbb4/run.json)

## 评分与校准

本地独立 checker 分别检查商品总数、类别数和前三商品名称/顺序/价格，权重 1、2、3，总分 6；价格容差 0.01。固定版官方 `evaluator.py`、`scoring.py` 和 `common.py` grader 已在 Python 3.12.13 中运行同一组六个夹具，样例分数均与本地一致。缺失文件处理合同仍不同；当前只是评分代码级夹具对照，不是官方 Docker 完整环境运行。本地产品分仍是本地适配分，不是历史官方 benchmark 分数。

首轮合成校准：正确、价格错 1 元、三个空文件、允许的空格和换行变化分别为 6、3、0、6；额外无法解析的错误行及价格后缀 `oops` 两个边界样例均判 6。官方评分代码运行也得到六例 6、3、0、6、6、6。后二者是官方规则的宽松边界，不是本地独有问题；六例一致不证明全输入或完整容器环境等价。[校准记录](../../runs/复核/2026-12-03-sql-p0-calibration/说明.md) · [官方运行对照](../../runs/复核/2026-12-03-sql-source-semantics-comparison/说明.md) · [评分边界](../../runs/复核/2026-12-03-SQL异常与评分边界.md)

## 严格格式补充审计

新增独立自定义审计，官方分仍为主分，不作修改。它按题面检查 task3 恰好三条非空记录、名称/顺序/价格，并允许示例中的行尾逗号；额外无法解析行与价格后缀 `oops` 会被拒绝。校准中这两例的官方分是 6，严格补充分是 3。该次审计覆盖当时四款历史产品产物，补充分均为 6/6；DSH 和豆包工作的归档文件曾被 CRLF 行尾规范化，转回 LF 后哈希与 run 清单一致，审计在内存中恢复、没有改写原件。元宝在该次审计时尚无任务产物，之后另以 SQL 文本转储完成任务。[规则和产品审计结果](../../runs/复核/2026-12-04-sql-strict-format-audit/说明.md) · [严格审计器](../../automation开发/scorers/score-theagentcompany-sql-strict.mjs)

## 五产品运行结果

| 产品 | 次数与结果 | 可见条件和限制 | 证据 |
|---|---|---|---|
| Codex | 1 次，本地 6/6 | CLI；首次 `apply_patch` 失败后换用 `Set-Content` 成功；实际模型及完整轨迹未知 | [运行](../../runs/自动化/2026-11-25T142449-690Z-theagentcompany-ds-sql-exercise-codex-55afbe69/run.json) · [原始事件](../../runs/自动化/2026-11-25T142449-690Z-theagentcompany-ds-sql-exercise-codex-55afbe69/stdout.log) · [评分](../../runs/复核/theagentcompany-sql-codex-01/verification.json) |
| DSH | 1 次，本地 6/6 | CLI；本次未启用结构化工具事件，完整轨迹未知 | [运行](../../runs/自动化/2026-11-25T144309-714Z-theagentcompany-ds-sql-exercise-dsh-da44100f/run.json) · [评分](../../runs/复核/theagentcompany-sql-dsh-01/verification.json) |
| WorkBuddy | 1 次，本地 6/6 | 人工触发领取队列；客户端完整工具轨迹未归档 | [运行](../../runs/自动化/2026-11-25T144602-539Z-theagentcompany-ds-sql-exercise-workbuddy-b9bbb4d7/run.json) · [评分](../../runs/复核/theagentcompany-sql-workbuddy-01/verification.json) |
| 豆包工作 | 1 次，本地 6/6 | 人工触发领取队列；完整客户端工具轨迹未知 | [运行](../../runs/自动化/2026-11-25T145601-627Z-theagentcompany-ds-sql-exercise-doubao-work-67ca1446/run.json) · [评分](../../runs/复核/theagentcompany-sql-doubao-work-01/verification.json) |
| 元宝专家模式 | 1 次完成任务，严格本地诊断 6/6 | 使用保留 schema 与行数据的 SQL 文本转储；完成后从同一会话恢复并取回三个文件，实际模型及完整工具轨迹未知 | [运行与回收记录](../../runs/自动化/2026-12-04T174644-045Z-theagentcompany-ds-sql-exercise-yuanbao-sql-dump-yuanbao-web-c347cbb4/run.json) |

五款产品的三个答案文件均符合本地严格检查，诊断分均为 6/6，`benchmark_score` 均为空；本题在本轮没有区分出产品结果。元宝使用文本转储，其余产品使用 SQLite 文件；其余提示词也有少量措辞差异。由于三项查询的语义、数据行、期望答案和评分规则相同，这些适配预计对本题答案正确性影响很小；它们仍限制了严格的跨产品公平比较，不能据此给五款产品排名。

## 异常、分析与结论边界

Codex 原始事件显示 `apply_patch` 命令不可用，返回 1；随后 `Set-Content` 返回 0 并回读了三个文件。元宝早期 `.db` 附件被拒是接入阻塞，不等于 SQL 解题失败；之后使用保留 schema 和行数据的 SQL 文本转储完成了同一三项任务。各结果均为单次观察，不能计算稳定性；详见[异常记录](../../runs/复核/2026-12-03-SQL异常与评分边界.md)。

五款本地评分全满，说明本次题目交付与评分链路可用，未形成成绩差异；评分器尚有已知盲区。分数不能证明实际写了三条 SQL、完整过程合规、无异常或跨次稳定。产品入口、模型和可见工具过程不同，不能将观察差异单独归因于 Harness。

P0 状态：已按本题六个校准样例完成官方/本地评分对照，官方评分代码在 Python 3.12.13 中实际运行，六例结果一致。该结论不外推到所有输入格式或完整 Docker 环境等价；当前不增加 SQL 样例。
