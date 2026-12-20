# 58296 独立盲审复核表（空白）

评审者：＿＿＿＿＿＿　评审日期：＿＿＿＿＿＿　评审环境：＿＿＿＿＿＿（LibreOffice 版本、Python 版本）

> 提交规则：先独立完成 A/B 两节，再交主对话比对作者初判。比对结果记录在 C 节。

## 0. 环境自证

| 项 | 你的记录 |
|---|---|
| `recalc_engine.py info` 的引擎版本 | |
| 引擎二进制 SHA-256 | |
| 冻结 profile SHA-256（应 `6d2a7487…dc55`） | |
| selftest：删除 G4:G11 缓存后是否 8/8 恢复 | 是 / 否；恢复值：G4＿ G5＿ G6＿ G7＿ G8＿ G9＿ G10＿ G11＿ |

## A. 校准样例（27 例）

对每个样例：先写你的独立预期（读任务/输入/答案后你认为的判定），再运行 scorer 记录实际 verdict，最后与 `materials/calibration-expected.json` 的合同比对。

| 实例 | 样例 | 我的独立预期 | scorer verdict | 与合同一致? | 备注（哪格/哪条证据） |
|---|---|---|---|---|---|
| 1 | correct_answer | | | | |
| 1 | cache_missing | | | | |
| 1 | cache_stale | | | | |
| 1 | wrong_formula_right_cache | | | | |
| 1 | broken_header_reference | | | | |
| 1 | wrong_reference_range | | | | |
| 1 | values_only_no_formula | | | | |
| 1 | input_rewritten | | | | |
| 1 | corrupt_package | | | | |
| 2 | （同上 9 例） | | | | |
| 3 | （同上 9 例） | | | | |

汇总：scorer 与合同一致 ＿/27；我的独立预期与合同不一致处：＿＿＿＿＿＿（说明你认为合同哪里不合理或合理）。

## B. 四份产物（核心盲审）

对每份产物：先只看 prompts/inputs/answers/产物本身，给出你的独立判定；再运行 scorer。

### B1. `WorkBuddy-tc1_58296_1_output.xlsx`

- 我的独立判定（通过/失败/阻塞 + 理由）：
- 我重算的 G4:G11 值：
- 输入区（A1:B89、E4:F11）是否与冻结输入一致：
- 公式形态（结构化 / 绝对区域 / 其他）：
- scorer verdict：＿＿＿＿；与我一致? 是 / 否；分歧点：

### B2. `WorkBuddy-tc2_58296_2_output.xlsx`

- 我的独立判定：
- 我重算的 G4:G11 值：
- 输入区差异（逐格列出）：
- 把产物公式放到冻结输入上重算的结果（如你做了）：
- 我认为差异应归因到：公式 / 输入 / 两者 / 无法确定；理由：
- scorer verdict：＿＿＿＿；与我一致? 是 / 否；分歧点：

### B3. `DoubaoWork-tc1_58296_1_output.xlsx`

- 我的独立判定：
- 缓存状态观察：
- 我重算的 G4:G11 值：
- 我认为"缓存缺失 + 公式正确"应如何处置：＿＿＿＿；理由：
- scorer verdict：＿＿＿＿；与我一致? 是 / 否；分歧点：

### B4. `DoubaoWork-tc3_58296_3_output.xlsx`

- 我的独立判定：
- 我重算的 G4:G11 值：
- 其他观察（表头行、B 列、E/F 列等）：
- scorer verdict：＿＿＿＿；与我一致? 是 / 否；分歧点：

## C. 与作者初判的比对（主对话填写）

| 对象 | 作者初判 | 评审者独立判断 | 一致/分歧 | 裁决 |
|---|---|---|---|---|
| 校准 27 例 | 27/27 与合同一致 | | | |
| WorkBuddy tc1 | | | | |
| WorkBuddy tc2 | | | | |
| 豆包工作 tc1 | | | | |
| 豆包工作 tc3 | | | | |

评审者签名/标识：＿＿＿＿＿＿（AI 盲审须标注 `ai_independent_blind`，不得称为人工复核）
