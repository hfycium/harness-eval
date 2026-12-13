# SpreadsheetBench 58296 评分校准与候选产物复核

日期：2026-12-12  
范围：仅复核 WorkBuddy tc1/tc2、豆包工作 tc1/tc3 四份已回收产物；不运行产品、不改原件、不写回历史评分或面板。

## 结论

**58296 继续排除；本轮四份产物均不评分，均不是 0 分。** 当前无法完成题目要求的可靠公式重算，评分合同仍未冻结。静态公式/缓存诊断可以定位差异，但不能代替重算，也不能把答案工作簿的旧缓存当作 oracle。

本机有 Excel 可执行文件 `C:\Program Files\Microsoft Office\root\Office16\EXCEL.EXE`，文件版本 `16.0.20625.20206`。但隐藏 COM 自动化预检失败：`0x80070520 A specified logon session does not exist. It may already have been terminated.` 没有打开、重算或保存任何工作簿。故该安装版本只是已发现的引擎候选，**不是本轮已验证可用的固定重算引擎**。未模拟计算。

## 评分器版本与校准

- 既有 `local_58296_conditional_v01` 检查器：[`check.py`](../spreadsheetbench-58296-local-calibration-20261211/check.py)，SHA-256 `aef34543d847bbf7665c62bb60c3284fb53880f5ebe80698ae4186a5d683f704`。它只做模板、表元数据和已存缓存静态诊断；不是合格的公式语义/重算评分器。
- 本目录的 `58296-static-diagnostic-v02-candidate`：[`calibrate_candidate.py`](calibrate_candidate.py)，SHA-256 `7734347e1ecf8a6164b874005c05c5f35c3d7a6cae1dc8dee6c164f4064d4e1c`。这是临时副本上的**静态诊断校准候选**，不是已冻结或获准计分的 scorer。输出始终写 `score=null`，重算状态写 `blocked_engine_unavailable`。
- 校准命令：

  ```powershell
  & 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' 'runs/review/spreadsheetbench-58296-scorer-v02-20261212/calibrate_candidate.py'
  ```

- 结果：9/9 项静态断言通过，结果见 [`calibration-results.json`](calibration-results.json)（SHA-256 `e6189c68ac5095dbc54c4210b4cf90ce90c1df3a1283c33c790e2d319fa89eef`）。

| 校准例 | 静态诊断结果 | 重算校准 |
|---|---|---|
| 正确公式 + 参考工作簿缓存 | 公式模板与缓存均匹配 | 未执行，不能称为正确重算结果 |
| 空跑/原输入 | 目标公式未满足接受模板 | 未执行 |
| 错误公式但缓存正确 | 公式拒绝、缓存单独匹配 | 未执行 |
| 错误公式、手工把缓存改成参考值 | 公式仍拒绝、缓存匹配不产生通过 | 未执行 |
| 正确公式但缓存陈旧 | 公式接受、缓存与参考缓存不同 | 未执行；参考缓存不等于重算 oracle |
| 错误公式并改缓存 | 公式拒绝、缓存不匹配 | 未执行 |
| 错误引用范围 | 公式拒绝 | 未执行 |
| 缺公式 | 标记 `missing_formula` | 未执行 |
| 缺缓存 | 标记 `unknown_missing_cache`，不当作 0 | 未执行 |

静态文件无法判断缓存差异是人工改写还是公式陈旧；只有固定引擎重算后，才能比较“原缓存 vs 独立重算值”。此外，候选公式分类目前只接受两种精确模板（结构化 `Table13[Amount]/[Date]` 与固定绝对范围），不证明更广公式等价类，也没有覆盖题目要求的解释质量。评分合同还需裁决绝对范围是否可接受、是否及如何给解释评分，以及输入保持规则。

官方比较器仍固定为 evaluator commit `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`、SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。本轮没有调用官方比较器；它的缓存比较结果仍不能回答公式是否正确或是否重算。

## 四份候选产物

本地冻结输入和逐例提示来自仓库题包；下表哈希是评测侧文件的重算值。Mac `run-log.csv` 记录产品、实例、输出路径与产物哈希，但不含每次实际上传的输入/提示哈希。WorkBuddy 没有可见 session ID，仅有会话标题、界面时间和隔离输出目录；豆包有 `chrome://doubaowork-chat/chat/...` 标识。故当前可将归档产物唯一关联到日志行/实例，但不能补造正式 `run_id` 或声称会话内附件字节已独立取证。五款产品隔离仍未验证。

| Harness / 实例 | 冻结输入 SHA-256；提示 SHA-256 | 产物（评测侧路径；SHA-256） | 静态观察 | 计分与关联结论 |
|---|---|---|---|---|
| WorkBuddy tc1 | `84a0c9a44cc8ab32cd5ce13d3440764e748af0c25484105e40ee6668efc8d4d5`；`adace907d2c32df6efdc27b2f9aab8795989fc88b3ab86f58e074b413493f6ec` | `recovered/outputs/WorkBuddy/SpreadsheetBench/58296/tc1/58296_1_output.xlsx`；`ff56d6e70ab0df386ef77f428dbbabbba87dd1aa4c2ff2f57a5728e3023657e6` | 8/8 公式为固定绝对范围模板；8/8 缓存匹配参考答案缓存。E6:E11、F6:F11 的 shared-formula OOXML 表示被展开；缓存值相同，属于序列化/公式表示差异待语义核验。 | 不评分：无重算；隔离未验证；run log 未记录实际附件哈希或 session ID。 |
| WorkBuddy tc2 | `b10bc1a00e04b72b895e1b69a33c7b60e08cddf49dc0167309c2ea8cd0342910`；`ce2031ca7a791ccb1b8fca367f3a95a3ea1b2fd46a070cc85330bdf6b899d9c0` | `recovered/outputs/WorkBuddy/SpreadsheetBench/58296/tc2/58296_2_output.xlsx`；`2a7f4206e84ff9a73607265a78ebd9817777883917cc33918debef8d383e92a0` | 8/8 公式为固定绝对范围模板；G4 缓存 `135.43` vs 参考缓存 `114.44`。E4 输出为序列值 `43983`，冻结输入为 `44008`；另有 B5/B6/B9/B22/B40/B53/B65/B71/B78/B81/B82/B86:B88 差异。运行回执称曾改写 E4 后按其声称的原值恢复，但该值不等于本地冻结输入。 | 不评分：除引擎/隔离缺口外，存在目标外输入数据变化，当前产物的结果不可按冻结输入解释。 |
| 豆包工作 tc1 | `84a0c9a44cc8ab32cd5ce13d3440764e748af0c25484105e40ee6668efc8d4d5`；`adace907d2c32df6efdc27b2f9aab8795989fc88b3ab86f58e074b413493f6ec` | `recovered/outputs/DoubaoWork/SpreadsheetBench/58296/tc1/58296_1_output.xlsx`；`9cafe23479e499d908de0f3a57c907f1c442e3d31744556947ceef55afd859e8` | 8/8 为结构化引用模板；G4:G11 缓存全缺失（`unknown`，非 0）。另见 B81/B82 和 E5:E11、F4:F11 与输入差异。 | 不评分：缺失缓存可由重算补测但本轮引擎不可用；目标外单元格也有差异；隔离/实际附件哈希未验证。 |
| 豆包工作 tc3 | `668d0619b2812d7c9787ab92e22e0206121a34defc73b1728c8081bad1e94166`；`9d8c33a6d7225585dc14b21554383fe0e82b36beae37d137183a42b1b95741b6` | `recovered/outputs/DoubaoWork/SpreadsheetBench/58296/tc3/58296_3_output.xlsx`；`c043cb85958fcaecbe06e6c00bc2f0eea12cfca449ce5a8335820420766ac8d8` | 8/8 为结构化引用模板；当前检查器覆盖的输入引用单元格未见差异；G4:G11 八格缓存均与 tc3 参考答案缓存匹配。此为静态缓存比较，不代表本轮重算或公式语义已全面验证。 | 不评分：无固定引擎重算；隔离和实际附件哈希未验证。 |

单例目录级记录来自 [`run-log.csv`](../mac-pending-batch-log-20261211/run-log.csv)，静态逐格诊断来自原 `*-v01.json`。WorkBuddy tc3 因运行明确提到读取未上传原始归档而被排除，未纳入四份候选；豆包 tc2 提示正文未显示后取消，无产物。未重跑这些运行。

## 下一步与 OpenSpec

1. 评测环境提供可在当前 Windows 用户会话自动化的 Excel 实例，或审批并配置可复现的交互式重算执行环境；首次预检必须记录实际 Excel 版本/build、计算模式、外链策略和重算输出哈希。
2. 在副本上实现并验证公式语义检查、输入完整性核验与 Excel 强制全量重算；补齐边界日期、日期文本/数值、错一行/错一列范围、错误公式/正确缓存、正确公式/陈旧缓存和缺缓存的期望值。
3. 由题目负责人裁定公式等价类与“解释 SUMIFS 问题”是否计分，并在口径冻结后重新校准 scorer；仅对输入/运行关联/隔离均可信的产物另存重评分结果。

检查了 `openspec/changes/spreadsheetbench-evidence-closure` 和 `openspec/changes/task-score-calibration`。本轮没有批准或冻结 scorer，也没有改变评分政策；新增脚本仅是隔离的静态校准候选，故没有勾选或修改现有 OpenSpec 任务（前者当前为其他未跟踪变更）。

## 校验边界

- 已实测：四份归档产物 SHA-256 与 Mac run log 一致；评测侧输入、提示 SHA-256 已计算；静态候选校准 8/8 断言通过；Office 二进制文件版本读取成功；Excel COM 预检失败。
- 未实测：Excel 打开/重算工作簿；产品会话中的输入附件字节；任何 scorer 产品分数；隔离边界。
- 产物、原始 run log、官方 scorer、历史分数、面板均未修改。
