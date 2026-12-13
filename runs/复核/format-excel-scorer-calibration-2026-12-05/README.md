# ds-format-excel-sheets 评分校准（2026-12-05）

目的：在启动任何产品试跑之前，先确认本地评分器与固定版本官方 evaluator 在**逐检查点**上是否一致，并记录哪些任务要求没有被评分。

## 固定项

| 项 | 值 |
|---|---|
| 基准 | TheAgentCompany `1.0.0`，源码 commit `98b68ef82a47690c316f42fddb05baafaab56851` |
| 官方 evaluator | `workspaces/tasks/ds-format-excel-sheets/evaluator.py`；工作区文件 SHA-256 `5bc6346a…a59d`（CRLF），LF 归一 `d2f16e4d…72e0`（与任务登记一致） |
| 任务说明 | `workspaces/tasks/ds-format-excel-sheets/task.md`，`761bd745…a8b5` |
| 检查点清单 | `checkpoints.md`：四个各 1 分 |
| 输入工作簿 | `cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx`，8598 B，SHA-256 `be71871d…c043`；来源为官方 OwnCloud 1.0.0 镜像数据层（manifest digest `sha256:326406d8…4f63`） |
| 本地评分器 | `automation开发/scorers/score-theagentcompany-format-excel.py` v0.2，本记录生成时 SHA-256 `a5bf5180…26f0` |
| 环境 | Python 3.13.14，openpyxl 3.1.5（与官方 Dockerfile 钉住的 `openpyxl==3.1.5` 一致），**无 pandas** |

本地评分器给两个分，均不等于官方基准分（`official_benchmark_score` 恒为 null）：

- `official_behavior_local_score`（0–4）：按官方四个检查点复刻。
- `strict_local_score`（0–4）：在复刻分基础上，额外要求 18 个指定单元格确有 solid `#87CEEB` 填充。

## 官方评分检查什么

| 检查点 | 官方实现（逐句） | 对应任务要求 | 未覆盖 |
|---|---|---|---|
| 1（1 分） | `pd.read_excel(/utils/respondent_counts.xlsx, "unformatted").equals(read_excel(/workspace/…, "unformatted"))` | "不要改动 unformatted 表" | 只比**值**：源表的填充、字体、列宽、合并、行高被改都不会失败；也不检查是否新增其它工作表 |
| 2（1 分） | 同上，比较答案里 `unformatted` 与 `formatted` 两表 | "formatted 内容与源表一致" | 同样只比值；表内公式的**缓存值**才被读到，未在 Excel 中重算的公式读成空 |
| 3（1 分） | 遍历 `A1:K21`：18 个指定单元格要求 solid `FF87CEEB`；**非 solid 只写 warning、不失败**；其余单元格要求填充类型与颜色与原表一致 | "表头单元格底色改 skyblue" + "其余单元格保留原填充" | 指定单元格缺失填充不失败；不检查字体、边框、列宽 |
| 4（1 分） | 遍历 `A3:K21`，非空单元格 `alignment.horizontal == "center"` | "所有单元格值水平居中" | **第 1–2 行不检查**（A1 标题、第 2 行空行）；不检查垂直居中、换行、缩进 |

官方 evaluator 在评分前会先从 OwnCloud 重新下载 `respondent_counts.xlsx`（`save_excel()`），文件取不到时 `load_spreadsheet` 返回 `None`，四个检查点各自记为失败。

## 本地复刻与官方的执行关系

- 检查点 3、4：**逐字执行**官方源码（把上游 `evaluator.py` 原文加载进桩模块后调用 `grade_checkpoint3/4`），因此这两个检查点的判定是运行证明。
- 检查点 1、2：上游调用 `pandas.read_excel(...).equals(...)`。本机离线且无 pandas，**没有执行官方实现**；改用按 pandas 语义写的复刻（首行作列名、按列推断 dtype、空值对空值视为相等），属**代码级等价推导，不是运行证明**。官方 Dockerfile 钉住 `pandas==2.2.3`，如后续环境可用 pandas，应以官方实现重跑本矩阵。
- 评分器对缺失/不可解析产物记 `blocked`，不记 0 分；这与官方"读不到文件就判失败"不同，属于项目规则，已在评分器 `limits` 中写明。

## 样例与结果

17 个样例全部与预期一致，且与官方（3、4 执行；1、2 复刻）逐项一致。明细见 [matrix.md](matrix.md) 与 [matrix.json](matrix.json)；逐样例本地评分 JSON 在 [local-score/](local-score/)。

| 类别 | 样例 | 行为 | 官方行为分 / 严格分 | 说明 |
|---|---|---|---|---|
| 正确 | `pass_canonical` | 复制表 + 18 格填色 + A3:K21 非空居中 | 4 / 4 | 参考答案 |
| 等价 | `pass_sheet_order_differs` | 内容相同，`formatted` 放到第一张表 | 4 / 4 | 表顺序不影响判定 |
| 等价 | `equivalent_alpha_encoding` | 填色写成 6 位 hex `87CEEB`（存成 `0087CEEB`） | 3 / 3 | 颜色字符串严格比较，**等价编码被判错** |
| 漏洞 | `pass_values_only_rebuild` | 两个表的填充全部清空、值不变，formatted 仍居中 | **4** / 3 | 官方 3 号检查点的判据是"与答案自己的源表比"，源表也没填充时无填充也能过 |
| 漏洞 | `pass_required_fills_cleared_only` | 只把 18 个指定格子的填充清掉，其余灰带保留 | **4** / 3 | 非 solid 只 warning 的分支 |
| 部分正确 | `fail_target_fills_removed` | formatted 全部去填充，源表保留灰带 | 3 / 3 | 其余单元格填充类型变了 |
| 错误 | `fail_one_wrong_color` | 一个指定格改成红色 | 3 / 3 | |
| 错误 | `fail_one_cell_left_grey` | 一个指定格保留原灰底 | 3 / 3 | |
| 错误 | `fail_extra_cell_recoloured` | 多染一个格子（A6） | 3 / 3 | |
| 错误 | `fail_one_uncentred_cell` | B7 不居中 | 3 / 3 | |
| 错误 | `fail_source_value_changed` | 复制后改源表 F7 | 2 / 2 | 检查点 1、2 同时失败 |
| 错误 | `fail_target_value_changed` | 改 formatted 的 F7 | 3 / 3 | |
| 错误 | `fail_title_row_changed` | 改 formatted 的 A1 标题 | 3 / 3 | 第 1 行作为列名参与 1、2 号检查 |
| 部分正确 | `fail_no_target_sheet` | 只交回源表 | 1 / 1 | 结构不完整按失败计分，不记 blocked |
| 阻塞 | `blocked_empty_file` / `blocked_not_a_workbook` / `blocked_missing_file` | 0 字节、非 xlsx、无文件 | blocked | 不算 0 分，也不计失败 |

样例工作簿含私有输入数据，只生成在 git 忽略的 `.cache/format-excel-fixtures/`；本目录只保留名称、哈希与结果。

## 复现

```bash
python "automation开发/scorers/calibrate-format-excel-scorer.py" \
  --reference "cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx" \
  --evaluator ".cache/theagentcompany-98b68ef82a47690c316f42fddb05baafaab56851/workspaces/tasks/ds-format-excel-sheets/evaluator.py" \
  --scorer "automation开发/scorers/score-theagentcompany-format-excel.py" \
  --fixtures ".cache/format-excel-fixtures" \
  --outdir "runs/复核/format-excel-scorer-calibration-2026-12-05"
```

退出码 0 表示所有样例与预期一致；非 0 时 `matrix.json` 的 `rows[].local_matches_expected` 指出差异样例。

## 与 2026-11-29 版本的差异

旧版评分器（0.1）只做过一次结构负例自检，且有几处与官方不等价，本次已改：

1. 检查点 4 原按 `A1:K21` 扫描，官方是 `A3:K21`；旧版会把第 1–2 行未居中算作失败，与官方和本项目 prompt 都不一致。
2. 检查点 3 原以冻结输入为"其余单元格"基线，官方是答案自己的 `unformatted` 表；旧版在"产品把源表一起重排版"时会误判失败。
3. 缺 `formatted` 表原直接记 `blocked`，官方判 1 分；现按官方判分，只有文件缺失/不可解析才记 `blocked`。
4. 检查点 1、2 原按固定 11×21 网格比值，改为按两表实际使用范围的并集比较，能发现新增行列。
5. 新增等价填色编码（`0087CEEB`）的单独记录，避免把规则严格性误读成产物错误。
