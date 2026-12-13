# SpreadsheetBench 59196：WorkBuddy 三实例试跑

日期：2026-12-05  
状态：单题三实例完成；不是整套基准成绩，也不支持稳定排名。

## 任务与评分

来源为 SpreadsheetBench `sample_data_200` 固定版本 `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，任务 ID `59196`，类型 `Cell-Level Manipulation`，官方答案区域 `H3:H5`。本任务有三个输入/答案工作簿；每组分别作为单文件 Runner case 提交给 WorkBuddy，再用固定官方 `compare_workbooks()` 比较器逐组评分。官方比较器读取工作簿缓存值；它不验证公式文本或公式是否由电子表格软件独立重算。

| 实例 | Run ID | 队列/归档 | 官方逐实例结果 | 提交产物的 H3:H5 缓存值 |
|---|---|---|---|---|
| 1 | `2026-12-05T055038-595Z-spreadsheetbench-59196-tc1-workbuddy-57f833c9` | submitted；归档通过 | passed | D / A / D |
| 2 | `2026-12-05T061001-543Z-spreadsheetbench-59196-tc2-workbuddy-ed0eac5e` | submitted；归档通过 | passed | A / A / D |
| 3 | `2026-12-05T061922-621Z-spreadsheetbench-59196-tc3-workbuddy-6685ea4a` | submitted；归档通过 | passed | B / B / B |

官方任务级汇总：`test_case_results=[1,1,1]`，`soft_restriction=1.0`，`hard_restriction=1`。这只是 WorkBuddy 在 59196 的一次三实例结果。

## 运行证据

- 三次 Runner run 都确认产品提交输入 SHA 与任务输入 SHA 一致，产物已收回；Connector JSONL 只记录边界领取/提交，不含 WorkBuddy 内部推理或完整工具调用轨迹。
- 三组产物都包含对应 `INDEX/MATCH/MAX` 公式，单独用 openpyxl 读取公式文本与 `data_only=True` 缓存值；缓存值和官方答案一致。
- tc1 与 tc3 的 WorkBuddy 操作者报告称用 Excel 重算并保存，但评测侧没有独立观察到这两次重算。评测环境尝试通过 Excel COM 重算 tc1 副本时返回 `0x80070520`，故没有把该失败副本作为重算证据。
- tc2 的 WorkBuddy 操作者报告明确说明：用 openpyxl 写入公式后，直接编辑 XLSX 工作表 XML 填入缓存值。官方比较器因此读到预期缓存并通过；这不能证明 Excel/LibreOffice 运行了公式。公式文本经独立读取与任务所需公式相符，缓存值也与官方答案相符。
- 官方比较器代码固定为 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，本地文件 SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。评分 Python 为 3.12.13，`openpyxl=3.1.3`、`tqdm=4.66.3`；因官方依赖 `numpy=1.22.2` 无法用于当前 Python，使用了 `numpy=1.26.4`。该 evaluator 的 `compare_workbooks()` 路径未调用 NumPy。第一次自动评分因所选 Python 缺少 openpyxl 而 blocked；之后对同一归档产物补齐隔离依赖并重新评分，没有重跑 WorkBuddy。

## 异常记录

第一次发布的 tc3（Run ID 尾号 `88e1dbc2`）在等待期间 WorkBuddy 因批处理顺序提示冲突而 `report_blocked`，没有打开输入或生成产物。该次归档执行状态未完成，不计入评分。之后用新 Run ID `...6685ea4a` 重发 tc3 并完成；旧 blocked 记录保留。

## 证据链接

- [任务级汇总 JSON](../../runs/review/spreadsheetbench-workbuddy-59196-task-score.json)
- [tc1 官方评分](../../runs/review/spreadsheetbench-workbuddy-59196-tc1-official-score/score-raw.json) · [Runner trace](../../runs/自动化/2026-12-05T055038-595Z-spreadsheetbench-59196-tc1-workbuddy-57f833c9/trace.json)
- [tc2 官方评分](../../runs/review/spreadsheetbench-workbuddy-59196-tc2-score/score-raw.json) · [Runner trace](../../runs/自动化/2026-12-05T061001-543Z-spreadsheetbench-59196-tc2-workbuddy-ed0eac5e/trace.json)
- [tc3 官方评分](../../runs/review/spreadsheetbench-workbuddy-59196-tc3-retry-01-score/score-raw.json) · [Runner trace](../../runs/自动化/2026-12-05T061922-621Z-spreadsheetbench-59196-tc3-workbuddy-6685ea4a/trace.json)
- 首次 tc3 批次顺序异常：[Runner run](../../runs/自动化/2026-12-05T061541-555Z-spreadsheetbench-59196-tc3-workbuddy-88e1dbc2/run.json) · [Connector 结果](../../runs/自动化/2026-12-05T061541-555Z-spreadsheetbench-59196-tc3-workbuddy-88e1dbc2/workbuddy-queue/result-summary.json)
- 首次评分环境缺少依赖：[失败记录](../../runs/review/spreadsheetbench-workbuddy-59196-tc1-score/score.json) · [stderr](../../runs/review/spreadsheetbench-workbuddy-59196-tc1-score/scorer-stderr.log)
