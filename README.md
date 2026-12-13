# Harness 竞品评测交付仓库

本仓库保存项目交付材料、公开用例与运行产物。自动化代码的当前开发位置是 [`automation开发/`](automation开发/README.md)；产品入口通过适配器注册，统一 Runner 负责运行记录与产物归档，评分器独立执行。

## 常用入口

- [当前进度与下一步](docs/总览.md)；[本周工作清单（12 月 7 日—13 日，讨论稿）](docs/2026-12-07-本周工作清单.md)；[五款产品结果与分析](docs/五款Harness对比总览.md)。
- [周报及邮件目录与规则](reports/README.md)；[上期周报](reports/weekly/2026-12-04-draft.md)。
- [题目、评分与证据](docs/题目记录/spreadsheetbench-证据补全.md)；[493-18 逐例结果](runs/review/spreadsheetbench-493-18-comparison-runs-2026-12-06.md)。
- [自动化使用说明](automation开发/README.md)；[完整目录地图](docs/仓库目录地图.md)。AI 协作规则见 [AGENTS.md](AGENTS.md)。

## 目录

| 目录 | 内容 |
|---|---|
| [`automation开发/`](automation开发/README.md) | Runner、Harness 适配器、WorkBuddy Connector、运行/评分契约及接入记录。 |
| `cases/` | 公开任务输入和用例合同。 |
| `runs/` | 已归档的预实验与运行材料。 |
| [`docs/`](docs/README.md) | 项目说明、验收记录和文档更新规则；[五款产品评测总结](docs/五款产品评测总结.md)汇总跨产品发现与证据边界，[总看板](docs/五款产品评测总看板.md)跟踪当前状态和待办。 |
| `reports/` | 周报及邮件稿。 |
| `CHANGELOG.md` | 按日期记录交付仓库变化。 |

自动化状态以 `automation开发/README.md` 的当前状态为准。实验记录应区分产品实测、模拟运行和静态检查；未经独立验收的提交状态不视为任务正确。
