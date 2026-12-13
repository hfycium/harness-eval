# SpreadsheetBench 493-18 独立复核包（2026-12-13）

这个目录是为了回应「由一个独立人复核原件、官方比较器与结论，并现场展示同一工作簿复算」而准备的材料包。

**它只包含复核所需的材料和方法。** 结论、复核人、日期由复核者本人填写在 `review-form.md`，准备者不代写。

- 题目：SpreadsheetBench `sample_data_200` 的 `493-18`，三个实例 tc1/tc2/tc3
- 官方比较器：固定 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，`evaluation.py` SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`
- 待复核对象：五款产品（DSH、Codex、WorkBuddy、豆包工作、元宝专家模式）共 15 份原始产物
- 材料来源、版本与哈希：见 [`manifest.json`](manifest.json)（32 项有仓库原件的材料逐项给出原件路径与 SHA-256；`kit_files` 另覆盖包内全部 39 个文件，其中复核表本身免校验）

## 一、谁能做这个复核

复核者必须是**没有参与 493-18 这一批运行和判分的真人**。

- 参与过该批运行、评分、归因或报告计分的人，不能担任本包复核者。
- 复核者必须自己打开关键原件（工作簿、比较器源码、评分 JSON），不能只审阅别人写的摘要。
- 本包不指定、不推荐、不代替复核者；准备者不代填姓名、日期或结论。
- 如果暂时没有人能做，状态应记为「待真人复核」，不能记为已完成。

术语提醒：本仓库另有「独立 AI 盲审」的做法（见 `docs/归因与独立复核规范.md`）。AI 盲审记录必须标注 `ai_independent_blind`，**不能**当作本包要求的真人复核。

## 二、包里有什么

```
README.md                     本文件：操作步骤与边界
manifest.json                 32 项材料的路径、来源、版本、SHA-256
expected-results.json         已有的逐实例评分与污染/报告计分口径（做完独立判断后再看）
review-form.md                复核者记录表（身份、逐例判断、结论；记录人见第 0 节）
reproduce.ps1                 在干净临时目录复算同一批工作簿
inputs/
  1_493-18_input.xlsx         冻结输入（tc1）
  2_493-18_input.xlsx         冻结输入（tc2）
  3_493-18_input.xlsx         冻结输入（tc3）
  cases/tc1..tc3.json         冻结 case 记录（instruction_type、answer_position）
  prompts/prompt-tc1..tc3.md              发给 DSH / Codex / 豆包工作的提示
  prompts/prompt-tc1..tc3-workbuddy.md    发给 WorkBuddy 的提示（多一段 Connector 执行契约）
outputs/
  dsh/                493-18_1..3_output.xlsx
  codex/              493-18_1..3_output.xlsx
  workbuddy/          493-18_1..3_output.xlsx
  doubao-work/        493-18_1..3_output.xlsx
  yuanbao-web-manual/ 493-18_1..3_output.xlsx
evaluator/
  evaluation.py              官方比较器原件（未修改）
  requirements.txt           同一 revision 缓存目录的依赖清单
  reproduce_scores.py        只调用官方 compare_workbooks() 的复算脚本
  reference-answers/         评测侧答案（oracle），仅供复算比对
```

`evaluator/reference-answers/` 是**答案**，不是给产品看的材料。原运行中产品拿不到它；复核者拿它是为了复算评分。

## 三、复核者操作步骤

顺序很重要。第 3 步之前不要打开 `expected-results.json`，否则容易变成照抄。

### 第 0 步：记录环境

在 `review-form.md` 的「环境」一节写下：操作系统版本、Excel 或 LibreOffice 版本（若用）、Python 版本、复核地点、开始时间。

### 第 1 步：校验材料完整性

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\reproduce.ps1 -VerifyOnly
```

- `EXIT 0` + `hash check : passed (38 files, 0 mismatches)`：材料与 `manifest.json` 一致。`review-form.md` 是你要填写的表，故意不参与校验（填写后哈希变化属正常），会在 `not_hash_enforced` 里列出。
- `EXIT 2`：有文件哈希不符，本次复核作废，先查是谁改了什么，不要继续。

### 第 2 步：人工看原件，先形成自己的判断

对 15 份产物逐一做：

1. 用 Excel 或 LibreOffice 打开 `evaluator/reference-answers/<n>_493-18_answer.xlsx` 和 `outputs/<产品>/493-18_<n>_output.xlsx`；
2. 只比较评分区 `A1:F7`（这是 case 记录里的 `answer_position`）；
3. 在 `review-form.md` 的表格里，用自己的话写「通过 / 不通过」和看到的具体差异（哪个格、答案是什么、产物是什么）。

这一步不要运行脚本，也不要看 `expected-results.json`。

### 第 3 步：跑复算（第一遍，不带比对）

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\reproduce.ps1
```

脚本会：

1. 找一个可用的 Python（依次尝试 `py -3.12`、`py -3`、`python`、仓库内参考 venv），并检查 `openpyxl`/`numpy`/`tqdm` 是否可导入；
2. 在 `%TEMP%\sb49318-reproduce-<UTC时间>` 建一个全新目录，把整个复核包复制进去（不写仓库、不复用旧目录，原包保持只读）；
3. 运行 `reproduce_scores.py`：导入固定的官方 `evaluation.py`，对 15 份产物各调用一次 `compare_workbooks()`；
4. 写出 `reproduce-results.json` 和 `reproduce-console.log` 到那个临时目录。

把屏幕上的逐例结果和临时目录路径抄进 `review-form.md`。

### 第 4 步：对照预期结果

只有在 `review-form.md` 里已经写完自己的逐例判断之后，才可以：

- 打开 `expected-results.json`，或
- 再跑一遍带比对的形式：

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\reproduce.ps1 -Compare
```

`-Compare` 只比对**官方比较器的逐例通过/不通过**。它不会复现报告层面的调整（豆包 tc3 计 0），那是人工报告口径，见 `expected-results.json` 的 `contamination_and_adjustment`。

### 第 5 步：写结论

在 `review-form.md` 第 6 节填写：三种结果（人工判断、复算结果、已有记录）是否一致、差异说明、结论、未解决问题。记录人与日期在第 0 节。

## 四、关于「现场展示同一工作簿复算」

这一点必须说清楚，否则容易过度声称：

- **本任务不涉及 Excel 公式重算。** 已核查：3 份答案、3 份输入和全部 15 份产物中，公式数量都是 **0**。`493-18` 是纯值操作题（按 F 列清单筛选并删除 A:C 中不匹配的行），官方比较器以 `data_only=True` 读取单元格字面值。
- 所以「复算」在本包里的准确含义是：**对同一批工作簿重新运行固定版本的官方比较器，得到同一组逐例结论**。`reproduce.ps1` 做的就是这件事，在干净临时目录里做，可重复。
- 如果课程要求的是「在同一工作簿上触发电子表格引擎重新计算公式并看结果」，本包**不能**提供，因为该题没有公式可算。这种情况应如实记为「引擎级重算不适用于本题」，或另选带公式的题目重做；不要用本包的比较器复算冒充引擎重算。

## 五、失败处理

| 现象 | 退出码 | 怎么记录 |
|---|---|---|
| Python 或依赖缺失 | 1 | `%TEMP%\...\reproduce-error.log` 有解释器探测明细与三种补救办法。照抄该文件，结论写「未复算通过」，可退到第 2 步的人工比对作为替代验证 |
| 材料哈希不符 | 2 | 本次作废，不写通过；记录差异文件与哈希 |
| 复算结果与预期不同 | 3 | 逐例记录差异，**不要改** `expected-results.json`、原始产物或历史评分 |
| 产物打不开 / 文件损坏 | — | 记下产品、实例、错误信息；`reproduce_scores.py` 会在 `official_detail` 里保留比较器返回的错误字符串 |

任何情况下都不要：改官方比较器、改历史评分、改运行记录、改产品原件、重跑产品来「修」结果。

## 六、已知限制（复核时请一并确认）

1. **运行边界不同。** DSH、Codex 在隔离容器内运行并在宿主侧评分；WorkBuddy、豆包工作走桌面端/Connector 队列，隔离未证实；元宝是用户手动运行、联网未关闭。本包只复算评分，不复现产品能力排名。
2. **提示版本不同。** WorkBuddy 的提示在题面前多了 29 行 Connector 执行契约，与另外三款不是同一份提示（哈希逐一列在 `manifest.json` 的 `prompt_versions`）。
3. **有一处人工报告调整。** 五款产品中有一例，官方比较器结果与报告计分口径不同；原因是重跑时读取了同题旧结果摘要。这条调整不能被脚本复算出来（脚本只出官方结果），属于人工判分。**具体是哪一例、原值与报告值各是多少，写在 `expected-results.json`，请在完成第 3 步人工判断之后再看。**
4. **元宝产物原件在仓库外。** 原件位于 `F:\test\元宝\`。本包保存逐字节副本，换机器后以副本和 `manifest.json` 的哈希为准。
5. **比较器 detail 恒为空。** 固定版本内部丢弃了逐区消息，`compare_workbooks()` 只返回布尔值。「哪里不同」必须靠逐格诊断或人工比对，不能引用 `detail`。
6. **单批观察。** 每题每款只有一次三实例运行，不构成稳定排名。

## 七、准备者做过的自查（不是复核）

准备者只做了材料侧自查，**没有**做任何真人判断：

- 32 项材料的副本 SHA-256 与仓库原件逐一比对一致，包内 38 个固定文件的哈希与 `manifest.json` 一致（复核表按设计免校验）；
- `reproduce.ps1` 在干净临时目录跑通，15 例逐例结果与 `expected-results.json` 全部一致（`EXIT 0`）；
- 环境缺失与哈希不符两个失败分支已实测，分别得到 `EXIT 1`、`EXIT 2` 并留下 `reproduce-error.log`。

这些自查同样不能代替复核者独立运行一次。复核结论以 `review-form.md` 中复核者本人填写的内容为准。
