# Mac 运行卡：元宝待补项合并候选批次

每次运行均为新空白会话，一共 10 次。全部是候选探索，不生成任务级总分或排名。候选批次模型/模式按产品界面实际值记录，不能预填或猜测。

## 提交文件规则

- SpreadsheetBench 每例只附 `tasks/SpreadsheetBench/<task>/tcN/input.xlsx`；将对应 `operator/prompts/SpreadsheetBench/<task>/tcN/prompt-for-run.md` 全文粘贴为提示。
- TheAgentCompany 本地改编只附 `tasks/TheAgentCompany/stock-analysis/stock_data.csv`；将 `operator/prompts/TheAgentCompany/stock-analysis/prompt-for-run.md` 全文作为提示。
- 不附 prompt 文件，不给产品看父目录、manifest、哈希清单、case、答案、评分器或旧产物。文件对话框中只能选该例唯一输入。
- 提示文本已在原 task prompt 末尾追加相同的完整性约束；不要删改或重复追加。`operator/base-prompts/` 中的原提示只供评测侧审计。

## 批次矩阵

| 任务 | 实例 | 输入 | 最终提示 |
|---|---|---|---|
| SpreadsheetBench 283-7 | tc1–tc3 | 各自 `input.xlsx` | 各自 `prompt-for-run.md` |
| SpreadsheetBench 469-9 | tc1–tc3 | 各自 `input.xlsx` | 各自 `prompt-for-run.md` |
| SpreadsheetBench 565-19 | tc1–tc3 | 各自 `input.xlsx` | 各自 `prompt-for-run.md` |
| TheAgentCompany `ds-stock-analysis-slides` 本地改编 | 单次 | `stock_data.csv` | 对应 `prompt-for-run.md` |

每个产物写到本例/产品独立目录：
- 表格：`outputs/yuanbao/<task>/tcN/<task>_N_output.xlsx`
- Stock：`outputs/yuanbao/stock-analysis/stock_cleaned.csv`、`stock_analysis.pptx`、`stock_analysis_script.md`

## 提交前与诚信检查

1. 解压后从批次根目录运行 `shasum -a 256 -c MAC-INPUT-SHA256SUMS.txt`；任一失败就停止，不用该输入运行。
2. 新开空白会话，记录客户端版本、界面模式/模型、会话标题或 ID。
3. 提交前检查提示正文与 `prompt-for-run.md` 完全一致，且仅有本例一个输入附件卡。任一不满足，不提交该例，记录原因后继续下一个独立实例。
4. 统一诚信说明为：只用提供的输入与任务说明；不在线搜索该任务、答案或外部解法；不访问答案文件、评分代码、其他实例或历史运行；若任务无法仅凭提供材料完成，停止并说明。
5. 若可见证据明确显示搜索答案、读取答案/历史结果，则保存证据并将该例标为“确认污染”，报告分按 0；仅 egress 可用或没有完整日志，不足以判作弊，应记“诚信未验证”。
6. 记录开始、提交、完成观察时间，原样可见回复摘要和 UI 用时/token（未显示写“未记录”）。不把 UI 回执称为完整内部轨迹。
7. 下载失败、无产物、文件格式错误或已提交但未完成，要保留现场；这是运行/交付问题，不要自行重试、覆盖或改写原文件。

## 回传前

- SpreadsheetBench 每例只放一份指定 XLSX 到各自目录。
- Stock 只放上述三件产物到 stock-analysis 目录。
- 根目录生成 `run-record.md` 和全文件 `SHA256SUMS.txt`。
- 不在 Mac 侧评分。固定 SSH 回收命令只读取上面白名单中的 12 个产物和两份记录。
- 网络状态、可见搜索证据、隔离探针范围分开记录。探针未读出标记只适用于被测会话/路径，不能外推到整个客户端。