# SpreadsheetBench 四题逐例对账（2026-12-13）

范围：115-31、160-6、239-25、269-43；每题 5 个产品 × 3 个实例。只对账已有运行、评分和产物，不启动产品、不重评、不合并批次。所有单例分数都不是任务级 `benchmark_score`；候选题结果不形成正式排名。

## 115-31 · 当前版本排除

当前统一题包的 prompt 要求把 `CS!B1:B8` 原样复制至 `S!B1:B8`，而参考答案在 `S!B1` 要求 `code`。现有材料不能确定基准维护方的权威意图；按当前版本排除，不把差异解释为产品失败，也不将旧版结果套用到当前版本。

| 产品 | tc1–tc3 当前可用结果 | 说明 |
|---|---|---|
| Codex | 旧版 prompt/答案下 3/3 官方单例通过 | 历史试跑，不是当前冲突版本的结果。`runs/review/candidate-pilot-20261208/scores/`；运行与旧题口径见 `runs/review/candidate-pilot-20261208/README.md`。 |
| DSH | 未运行当前冲突版本 | 排除准入；不记 0。 |
| WorkBuddy | 未运行当前冲突版本 | 排除准入；不记 0。 |
| 豆包工作 | 两个批次均为 3/3 官方原始 failed；报告分 unknown | 三例产物的唯一差异为 `S!B1`：产物遵循 prompt 为 `Names`，答案为 `code`。题面/答案冲突，不当作产品内容失败。见 `runs/review/doubao-spreadsheetbench-rerun-20261210/run-and-scoring-record.md` 与同目录 `official-scores/115-31/tc{1,2,3}/score-with-archive-run-id.json`。更早的 12-10 批次见 `runs/review/doubao-spreadsheetbench-artifacts-20261210/run-and-scoring-record.md`。 |
| 元宝专家模式 | 未运行当前冲突版本 | 排除准入；不记 0。 |

**恢复条件：**基准维护方统一任务语义与参考答案，重新固定三例输入、prompt、answer、评分范围和哈希，再校准新版本。禁止重评/改写旧结果。

## 160-6 · 候选试跑，不计正式比较

| 产品 | tc1–tc3 结果 | 归因与证据 |
|---|---|---|
| Codex | 3/3 官方原始通过，报告通过 | tc1 自动回收；tc2/tc3 Runner 因输出名含字面 `${i}` 未自动回收，但原归档产物已单独评分通过，不能记为内容或运行失败。评分见 `runs/review/candidate-pilot-20261208/scores/160-6-tc{1,2,3}-score.json`；运行/回收说明见同目录 README。 |
| DSH | 3/3 官方单例通过 | `benchmark_score=null`。评分见 `runs/review/dsh-candidate-batch-20261211/scores/160-6-tc{1,2,3}.json`；run、产物、时间与最后一步 usage 见 `run-index.json`、`summary.md`。 |
| WorkBuddy | tc1/tc2 官方单例通过；tc3 已提交后停止，无产物、无分 | tc3 检测到输入被原位改写后立即停止，原输入从校验包恢复且 manifest 复核通过。不是官方评分失败，不记 0。三例状态见 `runs/review/mac-pending-batch-log-20261211/run-log.csv`；可评分产物和评分见 `scores/official-single-instance-20261211/160-6/tc{1,2}/workbuddy.json`。 |
| 豆包工作 | 3/3 官方单例通过 | `benchmark_score=null`；官方范围没有检查回复提及的宏是否可运行。见 `runs/review/doubao-spreadsheetbench-rerun-20261210/official-scores/160-6/` 与 `run-and-scoring-record.md`。 |
| 元宝专家模式 | 3/3 官方单例通过 | `benchmark_score=null`；UI 未记录耗时/token。见 `runs/review/mac-pending-batch-log-20261211/scores/official-single-instance-20261211/160-6/` 与 `run-log.csv`。 |

没有有效缺失题需要补跑。WorkBuddy tc3 是已提交后停止的输入交付异常；160-6 仍是基础候补而非正式评测。不得把这条异常补作 0 分或用另一批次覆盖。

## 239-25 · 已移出核心

单列阈值删除过于直接，已从正式题核心清单移出。以下结果保留为候选探索，不再为补满矩阵提交新运行。

| 产品 | tc1–tc3 结果 | 归因与证据 |
|---|---|---|
| Codex | 3/3 官方单例通过 | `runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/239-25-tc{1,2,3}-score.json`。 |
| DSH | 三例均未运行 | 未纳入该候选批次，且题目已移出核心；不是失败或漏评分。见 `runs/review/dsh-candidate-batch-20261211/summary.md` 与 `runs/review/spreadsheetbench-eight-task-selection-20261208/README.md`。 |
| WorkBuddy | tc1/tc3 停止、无产物/分；tc2 官方单例通过 | tc1 因可见子任务枚举任务目录而停止；tc3 因可见回复提到使用未上传归档中的输入而停止，产物未用、输入已恢复并核验。只能说明完整性风险/证据不足，不判确认作弊。见 Mac `run-log.csv`；tc2 score `scores/official-single-instance-20261211/239-25/tc2/workbuddy.json`。 |
| 豆包工作 | 3/3 官方单例通过 | 候选探索，`benchmark_score=null`。见 `runs/review/mac-pending-batch-log-20261211/scores/official-single-instance-20261211/239-25/tc{1,2,3}/doubao-work.json`。 |
| 元宝专家模式 | tc1、tc3 官方单例通过；tc2 已提交但最后仍处理中 | tc2 无最终回复、无可评分产物和分数。不得以未知替代 0。见同一 Mac `run-log.csv` 与 `scores/official-single-instance-20261211/239-25/tc{1,3}/yuanbao.json`。 |

## 269-43 · 五产品候选试跑

Codex、DSH、WorkBuddy、豆包工作、元宝专家模式均各有 tc1–tc3 官方单例 `passed`，共 15/15。所有行 `benchmark_score=null`，报告分 unknown；这不是正式比较或稳定排名。运行条件、UI/model/API 来源不完全一致，Mac 完整轨迹与隔离未验证。

| 产品 | tc1–tc3 原始单例结果 | 证据 |
|---|---|---|
| Codex | 3/3 passed | `runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/scores/269-43-tc{1,2,3}-score.json`。 |
| DSH | 3/3 passed | `runs/review/dsh-candidate-batch-20261211/scores/269-43-tc{1,2,3}.json`；run 与最后一步 usage 见同目录 `run-index.json`。 |
| WorkBuddy | 3/3 passed | `runs/review/mac-pending-batch-log-20261211/scores/official-single-instance-20261211/269-43/tc{1,2,3}/workbuddy.json`。 |
| 豆包工作 | 3/3 passed | `runs/review/mac-evidence-collector-v1.5.0-20261210/official-scores/269-43/tc{1,2,3}/score.json`，运行与哈希见 `runs/review/mac-doubao-candidate-batch-20261210/run-record.md`。 |
| 元宝专家模式 | 3/3 passed | 新批次及产物/评分哈希见 `runs/review/mac-yuanbao-269-43-return-20261211.md` 和 `runs/review/mac-yuanbao-269-43-return-20261211/scores/official-single-instance/269-43/tc{1,2,3}/yuanbao.json`。先前 12-11 文件/会话预检未提交是独立历史记录，不覆盖本批已完成结果。专家模式 Hy4 与界面“快速回答”标签冲突；egress_allowed、完整轨迹缺失，诚信未验证。 |

## 本次记录页同步

- 新增记录页单例数据：160-6 DSH 3 例、WorkBuddy/元宝已评分 5 例及 WorkBuddy tc3 停止态；239-25 DSH 未运行范围态、WorkBuddy/元宝运行与中止状态 9 例；269-43 DSH 与 WorkBuddy 6 例。
- 160-6、239-25、269-43 的任务摘要与实际候选状态同步。旧分数、原始评分 JSON、历史运行和排除决定未更改。
- 评测记录只展示单例原始结果；未知报告分、未记录 token 和无产物状态均未填成 0。
