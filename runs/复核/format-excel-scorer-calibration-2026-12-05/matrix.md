# ds-format-excel-sheets 评分校准矩阵

- 官方 evaluator: `98b68ef82a47690c316f42fddb05baafaab56851`
  - 工作区文件 SHA-256（CRLF）: `5bc6346ac9a14540f40bd0884b88ddb2cf3a8c3f1c52b86f13057e182f95a59d`
  - LF 归一 SHA-256（与任务登记一致）: `d2f16e4d2124725fb6b58c4afe3cbe8a7747b4f6ce3d50c36809626994be72e0`
- 输入工作簿 SHA-256: `be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043`
- scorer SHA-256: `a5bf51803ae675d260147a6f6eed12d3365ddb066ebdeff9486faa24912026f0`
- 环境: Python 3.13.14，openpyxl 3.1.5，无 pandas
- checkpoint 3/4 逐字执行官方源码；checkpoint 1/2 需 pandas，改为按 pandas 语义复刻（表头作列名、按列 dtype、NaN 视为相等），未执行。

| 样例 | 期望官方行为分 | 期望严格分 | 本地行为分 | 本地严格分 | 状态 | 与期望一致 | 逐项一致 |
|---|---|---|---|---|---|---|---|
| `pass_canonical` | 4 | 4 | 4 | 4 | scored | 是 | 是 |
| `pass_sheet_order_differs` | 4 | 4 | 4 | 4 | scored | 是 | 是 |
| `equivalent_alpha_encoding` | 3 | 3 | 3 | 3 | scored | 是 | 是 |
| `pass_values_only_rebuild` | 4 | 3 | 4 | 3 | scored | 是 | 是 |
| `pass_required_fills_cleared_only` | 4 | 3 | 4 | 3 | scored | 是 | 是 |
| `fail_target_fills_removed` | 3 | 3 | 3 | 3 | scored | 是 | 是 |
| `fail_one_wrong_color` | 3 | 3 | 3 | 3 | scored | 是 | 是 |
| `fail_one_cell_left_grey` | 3 | 3 | 3 | 3 | scored | 是 | 是 |
| `fail_extra_cell_recoloured` | 3 | 3 | 3 | 3 | scored | 是 | 是 |
| `fail_one_uncentred_cell` | 3 | 3 | 3 | 3 | scored | 是 | 是 |
| `fail_source_value_changed` | 2 | 2 | 2 | 2 | scored | 是 | 是 |
| `fail_target_value_changed` | 3 | 3 | 3 | 3 | scored | 是 | 是 |
| `fail_title_row_changed` | 3 | 3 | 3 | 3 | scored | 是 | 是 |
| `fail_no_target_sheet` | 1 | 1 | 1 | 1 | scored | 是 | 是 |
| `blocked_empty_file` | None | None | None | None | blocked | 是 | 是 |
| `blocked_not_a_workbook` | None | None | None | None | blocked | 是 | 是 |
| `blocked_missing_file` | None | None | None | None | blocked | 是 | — |

`本地行为分` 是本地复刻官方四个检查点的合计（0–4），不是官方基准分；`本地严格分` 在此之上要求 18 个指定单元格确有 solid #87CEEB 填充。
复现命令与样例清单见同目录 README.md。
