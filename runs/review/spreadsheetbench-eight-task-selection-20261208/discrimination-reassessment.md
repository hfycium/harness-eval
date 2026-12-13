# SpreadsheetBench 区分度复评

日期：2026-12-08  
固定数据 / evaluator：`e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2` / SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`

## 为什么重筛

用户指出简单题无法区分产品。七道新题的 Codex pilot 为 20/21 通过；六题 3/3、565-19 为 2/3，说明初选偏容易，不能只因答案清楚、空跑失败就视作一套有区分度的正式题集。下面保留原始 scores 和 run 产物，只补做难度复核。

当前初步建议从旧清单中优先考虑替换 `239-25`（单列阈值删行）、`458-24`（单列文本截取）及 `469-9`（正负金额分列）中的 2–3 题。新候选尚未做 Codex pilot；只有完成单例三实例试跑后，才作最终替换决定。

## 通过三例语义 / 评分检查的较复杂候选

| 题目 | 操作规模与难点 | 三实例校准 | 已知风险 / 定位 |
|---|---|---|---|
| **177-6** | 按 H 列组合键聚合 18 列，保留首个非空元数据、对 I:R 十个月值求和；源行 14/14/15 条，合成 5/5/7 组。比单纯文本或删行更需要一致应用规则。 | 三例答案独立按组求和与参考完全匹配；self 3/3 pass、noop 0/3 pass、改单格 0/3 pass；评分区无公式。 | 原题没明说求和、NBSP 和全空月份规则；统一提示必须写清。完整证据：[high-discrimination-audit.json](../spreadsheetbench-eight-task-selection-20261208/calibration/177-6/high-discrimination-audit.json)。 |
| **283-7** | 将 8 个 Branch × 7 个产品列展开成 `Result!A3:C58` 的 56 条有序 `(Branch, PRDS, Amount)` 记录。 | 三例均独立重算 56/56 匹配；self 3/3 pass、noop 0/3 pass、改单格 0/3 pass；无公式。 | 中等难度，操作是规则明确的矩阵重塑。完整证据：[high-discrimination-audit.json](../spreadsheetbench-eight-task-selection-20261208/calibration/283-7/high-discrimination-audit.json)。 |
| **488-14** | 按项目出现频次降序重排 84 项。固定三例频数不并列。 | 三例按当前 Sheet1 重算均符合；self / noop / 单格校准分别 3/3 pass / 0/3 pass / 0/3 pass；无公式。 | 难度低到中，不能单独解决高分集中。题面的 Desired Results 辅助表与 tc2 差 1 格、tc3 差 58 格；提示需强调以每例 Sheet1 输入重算。证据：[high-discrimination-audit.json](../spreadsheetbench-eight-task-selection-20261208/calibration/488-14/high-discrimination-audit.json)。 |
| **28-7** | 根据首个 `400-...-A` 和下一个 `400-*` 的边界删除区间，同时保留后续行和空白。输入 26–29 行。 | 三例参考答案匹配；self 3/3 pass、noop 0/3 pass、改单格 0/3 pass；无公式。 | 中低到中等，增加边界查找，但操作范围仍小。证据：[high-discrimination-audit.json](../spreadsheetbench-eight-task-selection-20261208/calibration/28-7/high-discrimination-audit.json)。 |

## 大规模 / 表面复杂但排除的候选

| 题目 | 排除原因 |
|---|---|
| **80-42** | 三个源表合并题。tc1/tc2 答案有 7,996 行，tc3 只有 3,998 行且未合并现有汇总，另外改动三处无关值。即使答案自比通过，也不能按题意跨三实例评分。证据：[80-42-answer-audit.json](screening/80-42-answer-audit.json)。 |
| **250-20** | 题面输入约 2,183 行，要求按 B/C 合并重复项并对 J 求和；答案在官方范围只保留前 14–17 条，整表输出被截断。 |
| **581-46** | 多表、22 行间隔转置，prompt 没说明两组输出区块如何映射，也未说明“保留合并单元格”是否要在目标重建；答案目标没有 merge 区域。证据：[high-discrimination-audit.json](../spreadsheetbench-eight-task-selection-20261208/calibration/581-46/high-discrimination-audit.json)。 |
| **560-12** | 虽然答案和校准正确，但三例输入实际只有 9 行及 3–4 个 item code；与题面宣称的 10,000 行/100 多个 item 不符，样本并不难。证据：[high-discrimination-audit.json](../spreadsheetbench-eight-task-selection-20261208/calibration/560-12/high-discrimination-audit.json)。 |
| **423-16** | 点名的 A11 在 tc1 输入是调整说明，答案却不输出；答案反而输出题面未要求的 A10“Price”，无法从 prompt 重现选取规则。虽校准通过，但样本只有 63 行。证据：[high-discrimination-audit.json](../spreadsheetbench-eight-task-selection-20261208/calibration/423-16/high-discrimination-audit.json)。 |
| **91-3** | 参考答案新增题面未解释的财务派生列和值，输入还含大量公式；交付目标不清。 |

## 下一步建议

优先把 **177-6、283-7** 作为下一批 Codex pilot 候选；可选 **488-14** 补充排序类，但它自身难度并不高。对 177-6 和 488-14 应先写同一份跨五产品的明确文件交付提示。完成试跑后按实际单例分数和轨迹决定是否替换旧任务，不因“更复杂”就跳过评分检查。所有原始试跑分数保留，补充 pilot 与旧记录分开。

## 后续选题调整（2026-12-08）

- `239-25`、`458-24` 因操作过于直接，从正式题核心清单移出；旧的 Codex 单例评分留作非正式归档。
- 基础操作题不超过两道。本轮暂留 `115-31`（跨表提取）和 `269-43`（条件删行）；`160-6`、`469-9` 列为基础候补，不占核心题名额。
- `565-19` 先修订统一交付提示，写明保留 D1:E1 的 City / Name 表头并从 D2 输出。旧 tc1 评分继续保留，但因提示遗漏输出起始行，不直接作为题目能力分。
- `177-6` 和 `283-7` 各有 tc1、tc2、tc3 三个实例，共六个待试跑实例。其输入、prompt、case 已 staged，但没有产品运行和评分记录；只能标为待试跑，不能把校准结果当作模型成绩。完成试跑后再决定核心替换。