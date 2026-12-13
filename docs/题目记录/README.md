# 题目记录索引

这里按测试题和评测方法保存题目来源、输入、评分方式、运行结果、异常与证据边界。先从[评测总览](../总览.md)看当前结论；需要核对某道题时，打开对应档案。具体 run_id、产物哈希和原始过程记录留在档案引用的 `runs/` 记录中。

## SpreadsheetBench

| 记录 | 内容 |
|---|---|
| [证据补全与题目状态](spreadsheetbench-证据补全.md) | 题目筛选、逐例结果、评分差异和历史结果状态 |
| [59196：Codex、DSH](spreadsheetbench-59196-codex-dsh.md) | 两款 CLI 产品的运行与评分记录 |
| [59196：WorkBuddy](spreadsheetbench-59196-workbuddy.md) | WorkBuddy 的运行与评分记录 |

## TheAgentCompany 本地改编题

| 记录 | 内容 |
|---|---|
| [SQL 查询题](theagentcompany-ds-sql-exercise.md) | 本地改编方式、五款产品结果与本地评分范围 |
| [Excel 格式题](theagentcompany-ds-format-excel-sheets.md) | 输入与评分器校准；产品运行状态见档案 |
| [股票分析演示文稿](theagentcompany-ds-stock-analysis-slides.md) | Codex 本地改编题包、固定输入、结构评分边界与待试跑命令 |

## Harness 专项检查与准入

| 记录 | 内容 |
|---|---|
| [TraceTrial E8 退出码题](tracetrial-e8-exit-code.md) | 命令退出状态、工具回执与 Agent 报告的核对 |
| [其余三款隔离与证据准入](其余三款隔离与证据准入盘点.md) | WorkBuddy、豆包工作、元宝的接入、隔离和过程证据状态 |
| [提示词契约](探针与正式题的提示词契约.md) | 探针与正式题提示词的使用规则 |
| [网络搜索准入与关闭方法](网络搜索准入与关闭方法.md) | 联网检查方法和各产品的验证状态 |

## 阅读和更新规则

- 对比结果先看[五款 Harness 对比总览](../五款Harness对比总览.md)；单题结论以对应题目档案和原始运行证据为准。
- 新结果先记录运行条件、产物和评分，再补过程分析；官方分、本地补充分和无官方分的诊断结果要分开写。
- 历史记录保留原结论和日期。发现旧结论失效时，新增修订说明并链接新证据，不覆盖原运行记录。
