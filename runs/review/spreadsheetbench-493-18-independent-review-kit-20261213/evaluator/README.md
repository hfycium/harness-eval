# evaluator/ — 固定官方比较器与复算脚本

## 1. 官方比较器（未修改）

| 项目 | 值 |
|---|---|
| 文件 | `evaluation.py` |
| 上游仓库 | <https://github.com/RUCKBReasoning/SpreadsheetBench> |
| 固定 revision | `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2` |
| SHA-256 | `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8` |
| 许可 | 上游 README 声明 CC BY-SA 4.0；保留上游署名与链接 |
| 本地来源 | 仓库 `public/spreadsheetbench/evaluation/evaluation.py`（按固定 commit 的 Raw 文件行内容保存的快照） |

自行核对哈希：

```powershell
Get-FileHash .\evaluation.py -Algorithm SHA256
```

与上表不一致时停止复核：本包材料已被改动。

### 只使用 `compare_workbooks()`

这个固定版本的批量入口 `evaluation()` 有个已知问题：它把 `proc_path` 指向 `*_input.xlsx`，真正的产物路径被注释掉。因此**不要**直接运行 `python evaluation.py`。本包只调用：

```python
compare_workbooks(gt_file, proc_file, instruction_type, answer_position)
```

- `gt_file`：`reference-answers/<n>_493-18_answer.xlsx`
- `proc_file`：`outputs/<产品>/493-18_<n>_output.xlsx`
- `instruction_type`：`Sheet-Level Manipulation`（来自 `inputs/cases/tc<n>.json`）
- `answer_position`：`A1:F7`（同上）

### 两个必须知道的行为

1. **只返回布尔值。** 函数内部把逐区消息丢掉，最终 `return all(result_list), ""`，`detail` 恒为空字符串。「哪里不同」必须另做逐格诊断或人工比对。
2. **以 `data_only=True` 读值。** 读的是工作簿保存的缓存值，不是重新计算的结果。`493-18` 的答案、输入与 15 份产物公式数均为 0，所以本题只涉及字面值比较，不涉及公式重算。

## 2. 依赖

比较器顶部导入 `openpyxl`、`numpy`、`tqdm`。实测可用组合（本机验证）：

| 包 | 版本 |
|---|---|
| Python | 3.12.13（3.12.3 亦实测通过） |
| openpyxl | 3.1.3（3.1.5 亦实测通过） |
| numpy | 1.22.2 |
| tqdm | 4.66.3 |

`requirements.txt` 来自同一 revision 的缓存目录，里面还有 `pandas`、`transformers`、`openai`、`docker`、`vllm` 等本项目不需要的重量级包。**复算只需要上面三个**，不必按整份 requirements 安装。

安装：

```powershell
<python.exe> -m pip install openpyxl==3.1.3 numpy==1.22.2 tqdm==4.66.3
```

`reproduce.ps1` 会自动探测解释器并检查这三个包是否可导入；缺失时写 `reproduce-error.log` 并退出 1。

## 3. `reproduce_scores.py`

本包自带的复算脚本，**不是**官方代码。它做的事只有：

1. 核对 `evaluation.py` 的 SHA-256 是否等于固定 revision 的哈希；
2. 按 `manifest.json` 核对 32 项材料哈希；
3. 导入官方模块，对 `outputs/*/493-18_*.xlsx` 逐份调用 `compare_workbooks()`；
4. 附加一段**逐格诊断**：复用官方 `transform_value` / `compare_cell_value` / `generate_cell_names`，列出 `A1:F7` 中不一致的单元格。这段只是补充信息，不参与判定；判定始终来自 `compare_workbooks()`；
5. 写出 JSON（环境、哈希校验、逐例结果、逐产品 soft/hard）。

```powershell
# 只校验材料
<python.exe> .\reproduce_scores.py --root <工作副本根> --out result.json --verify-only

# 复算
<python.exe> .\reproduce_scores.py --root <工作副本根> --out result.json

# 复算并与 expected-results.json 比对（人工判断完成后再做）
<python.exe> .\reproduce_scores.py --root <工作副本根> --out result.json --compare <expected-results.json>
```

退出码：`0` 通过 / `1` 环境或比较器错误 / `2` 材料哈希不符 / `3` 与预期结果不一致。

不加 `--compare` 时脚本**不会读取** `expected-results.json`，以保证第一遍是独立复算。

## 4. 复算结果与记录结果的关系

`reproduce_scores.py` 只复现官方比较器的逐例通过/不通过。它**不**复现：

- 豆包工作 tc3 的报告计分 0（该题官方原始结果是 passed，报告层面因读取同题旧结果摘要而计 0）；
- 任何针对运行边界（容器 / 桌面端 / 手动）的说明。

这些属于报告口径，写在 `../expected-results.json` 的 `products[].report_note` 与 `contamination_and_adjustment` 中，需人工判读。
