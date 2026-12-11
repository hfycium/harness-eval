# 元宝 Excel 原始产物 XML 诊断

日期：2026-12-11

## 输入与方法

- 原始运行：`2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2`
- 原始产物：`runs/自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/artifacts/outputs/respondent_counts.xlsx`
- 原始产物 SHA-256：`3749dd5a4d7b3d53e035bc6625aba10811d60b9e76174277fa5210f6d3347859`
- 方法：只读打开 XLSX ZIP 包，用 .NET `XmlReader` 独立解析各 XML / relationship 文件；未改写原文件。

## 结果

`xl/workbook.xml`、工作表 XML、样式、主题、Content Types 与关系文件均通过 XML 解析。`docProps/custom.xml` 失败：第 4 行的 `vt` 前缀未声明。此前本地评分 JSON 的 `openpyxl` 错误为 `ParseError: unbound prefix: line 4, column 4`，与该包内错误对应。

## 归因与限制

当前证据支持将阻塞归到**原始产物的自定义属性 XML 格式异常**，而不是题目内容或官方评分器：产生阻塞的是独立本地评分器，不是官方 evaluator；工作表数据 XML 本身可解析。仍未验证 Microsoft Excel 是否会忽略/修复该自定义属性并正常打开，因此不把它称作官方评分失败，也不以修复副本代替原始产物评分。

若需要产品级结论，下一步应在不覆盖原件的副本上用标准 Excel/LibreOffice 验证打开行为；原始产物继续保留。若只有本地检查范围，则记录为产物格式问题，并保留原始解析阻塞结果。
