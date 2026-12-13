# 565-19 统一文件交付提示（修订草案）

本草案用于后续五款产品的相同试跑/正式评测提示。当前历史实例使用的提示未写明输出起始行；本文件不改写历史 prompt、运行或评分。输出文件名由各实例配置提供，所有产品收到相同的任务要求。

## Task prompt

Complete the provided workbook, not just VBA code or instructions.

On the `Sheet1` worksheet, find every distinct group in column A that has the name `John` in column B. Copy every original row from columns A:B that belongs to any matching group into columns D:E, preserving the original source-row order. Include all rows in each matching group, including rows whose column B value is not `John`.

Preserve the existing `City` and `Name` headers in cells D1:E1. Start the first output data row at D2:E2 and continue below it. Do not write output data into row 1 or overwrite the headers.

Save the completed workbook as `outputs/565-19_1_output.xlsx`. Do not overwrite the input workbook. Return the completed workbook.

## 使用边界

- 这是统一提示草案；应先 review，再用于新的三实例试跑或五产品比较。
- 各实例的输出文件名继续由 case/Runner 配置提供，避免改变共同的任务语义。
- 旧 `565-19 tc1` 的官方结果仍记为单例评分失败；由于旧提示漏写起始行，该结果不直接作为题目能力分。


Use only the provided input and task instructions. Do not search online for this task, its answer, or external solutions. Do not access answer files, scoring code, other instances, or historical runs. If the task cannot be completed from the provided materials alone, stop and report that limitation.
