# DSH 候选批次：评测侧单例评分准备

仅在每例 `boundary_holds`、run/产物回收和 SHA-256 可唯一关联后，在**评测侧**执行；答案、评分器、此文和评分 JSON 不交给产品。公式缓存/重算方式必须如实标注。用户要求单例结果，不聚合正式任务分或排名。

固定官方比较器：`public/spreadsheetbench/evaluation/evaluation.py`，revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。包装器 `automation开发/scorers/score-spreadsheetbench.py` 只调用官方 `compare_workbooks`，`benchmark_score=null`；该版本的批量 `evaluation()` 有输入路径问题，不要调用。官方比较器读取 `data_only=True` 的缓存，并不检查公式、格式或宏。

本机 Python `E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe` 的全局环境目前缺 `openpyxl`、`numpy`、`tqdm`。既有工作站校准使用过 `openpyxl 3.1.5`、`numpy 2.5.5`、`tqdm 4.70.1`；评分前须找到/准备可用的本机隔离环境并记录实际版本。仅文件存在不等于环境可用。答案路径为 `.cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/<task>/<i>_<task>_answer.xlsx`，答案 SHA-256 对照 `runs/review/spreadsheetbench-sample-data-200/oracle-index.json` 的唯一匹配条目；不要把答案上传工作站产品目录。

## 单例命令模板

替换占位项并确认路径、哈希和 `<Python>` 依赖后，结果写入全新唯一文件（包装器会覆盖同名文件，调用前必须确认不存在）：

```powershell
& '<Python>' 'automation开发/scorers/score-spreadsheetbench.py' `
  --case '<本批对应 case.json>' `
  --answer '<评测侧该实例答案.xlsx>' `
  --recalculated-output '<核对哈希后的回收工作簿或其重算副本>' `
  --evaluator 'public/spreadsheetbench/evaluation/evaluation.py' `
  --evaluator-revision 'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2' `
  --harness-id 'dsh' --run-id '<真实run_id>' `
  --output '<新目录/score.json>'
```

`--recalculated-output` 只是参数名，传原始产物时必须明确记录“未重算、读取保存的缓存”，不得说已重算；如果重算，先保留原件，固定软件/版本，独立保存副本并核对结构与哈希。记录原始 run、产物哈希、重算方法、输入/最终提示哈希和评分器哈希；错误/缺文件归 `blocked` 或 `unknown`，不能补 0。评分前检查可见网络/文件访问，日志不足记诚信未验证；仅有网络出口不算作弊。

160-6 和 469-9 题面涉及宏，官方单例只检查对应单元格，宏存在、正确性与运行未核验；结果仅为区域内容分，不能当作完整任务或宏能力通过。283-7 官方单例按两位小数比较；候选分不能推断逐字节一致。565-19 修订提示下官方区域为 `Sheet1!D2:E12`，**D1:E1 不在官方区域**。

## 565-19 标题单独核验

在相同实例的冻结输入与已回收产物之间比较标题文字（仅本地诊断，不写入官方分）：

```powershell
& 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' `
  'runs/review/dsh-candidate-batch-20261211/check_565_headers.py' `
  --input '<该实例冻结输入.xlsx>' --output '<该实例回收产物.xlsx>'
```

输出 `passed/failed/unknown/blocked`、D1/E1 内容及输入/产物 SHA-256；公式标题记 unknown，文件/结构解析异常 blocked。仅核标题值，不核样式。`calibrate_565_headers.py` 使用 tc1 冻结输入自比及临时改写 D1 反例：前者通过、后者检测出变化；缺文件/公式标题的状态是脚本分支设计，未在该校准脚本中单独执行。不得覆盖输入或既有评分记录。

所有结果为候选单例；本文件只准备评分，不代表任何 DSH 实例已经完成或评分。
