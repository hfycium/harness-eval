# TheAgentCompany Mac 候选预检交接复核

日期：2026-12-10。范围仅为 Mac 上的候选预检尝试；本批没有任何产品任务提交或有效运行。仅回收了 `results/` 下的脱敏 Markdown 概览和产品级记录，没有复制产物、会话正文、凭据或 Mac 原始工作目录。

## 结果分类

| 题目 | 本批观察 | 评测侧结论 |
|---|---|---|
| PDF 截取与文件交付 | Codex 按已有运行跳过；Mac Codex 桌面入口被 Computer Use 安全层拒绝。元宝附件按钮未打开文件选择器；WorkBuddy 可进入新建页/添加文件菜单，但附件未确认；豆包工作停在旧项目工作区，“新工作任务”禁用。 | 未启动新产品任务；无产物、无本批评分。既有 Codex 记录未改动。 |
| SQL 查询与文本文件交付 | Codex 桌面入口安全拒绝；未发现 DSH 客户端；WorkBuddy 无可见 SQLite/SQL 工作台；豆包工作新任务入口禁用；元宝无 SQLite/终端入口。历史 SQL 会话没有复用。 | 工具/环境阻塞；未上传输入或提示，无 `task1.txt`、`task2.txt`、`task3.txt`，不能算产品失败。 |
| Excel 内容与格式编辑 | 元宝可见空白新会话和专家模式，但附件控件没有弹出选择器，也没有出现双附件卡片。 | 未提交；无产物，无评分。 |

本批所有产品提交时间均为“未提交”。会话 ID、产品原生 run_id、token、内部轨迹和隔离状态均 unknown/N/A。观察时段约为 16:07–16:15（Asia/Shanghai），是界面探索时间，不是任务用时。Mac `results/` 文件清单只有概览和 `record.md`，没有运行产物。

## 原始交接记录

- [探索概览](overview.md)
- PDF：[元宝](pdf/yuanbao-exploration.md)、[WorkBuddy](pdf/workbuddy-exploration/record.md)、[豆包工作](pdf/doubao-work-exploration/record.md)
- SQL：[Codex](sql/codex-exploration/record.md)、[DSH](sql/dsh-exploration/record.md)、[WorkBuddy](sql/workbuddy-exploration.md)、[豆包工作](sql/doubao-work-exploration/record.md)、[元宝](sql/yuanbao-exploration/record.md)
- Excel：[元宝](excel/yuanbao-exploration.md)

未运行评分器，未修改面板、既有 Codex PDF 成绩或题目历史。以上是工具和附件预检状态，不是五产品成绩。
