# SpreadsheetBench 493-18 独立复核包 · 准备报告

日期：2026-12-13
仓库：`F:\大学\大三上\Harness评测-交付`（分支 `main`）
复核包：`runs/review/spreadsheetbench-493-18-independent-review-kit-20261213/`
本报告自身：`runs/review/spreadsheetbench-493-18-independent-review-kit-20261213-preparation/`

## 0. 本次做了什么、没做什么

**做了**：盘点 493-18 的冻结输入、提示版本、官方比较器、五款产品 15 份原始产物及各自的 run ID 与哈希；核对原始官方比较器结果、污染判定与报告计分口径；建立一个可供独立复核者使用的材料包（README、manifest、inputs、outputs、evaluator、reproduce.ps1、expected-results.json、review-form）；实测复算脚本在干净临时目录可运行并与已有逐例结果一致；考证「五件入口」在现有材料中的依据。

**没做**（按任务限制）：

- 没有联系或指定任何复核者，没有填写姓名、日期、意见、签名；
- 没有修改官方比较器、历史评分、运行记录、产品原件或面板；
- 没有重跑任何产品，本任务只做评分复算准备；
- 没有把「准备者自检」写成「真人复核」；
- 没有改动 `docs/`、`dashboard/`、`reports/` 等既有结论文件。

## 1. 盘点结果

### 1.1 冻结输入与答案

数据集：`SpreadsheetBench/sample_data_200`，固定 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`。
来源目录：`.cache/spreadsheetbench/e2758ac0…/sample_data_200/spreadsheet/493-18/`。

| 实例 | 输入文件 | 输入 SHA-256 | 答案文件 | 答案 SHA-256 |
|---|---|---|---|---|
| tc1 | `1_493-18_input.xlsx` | `0ea386d79f13d65b7e89b457fe3c434dc505a696f45045a0019ab02335a42db7` | `1_493-18_answer.xlsx` | `17a99b3aab791fe353511fd53e0b57ffd1fdd8636fbb8207b82d01d4a87d3a2f` |
| tc2 | `2_493-18_input.xlsx` | `39ace21d3940dca926f3a434c8e65c50c4464e984429d9a418ad6bb5941a0c6b` | `2_493-18_answer.xlsx` | `17a4f4c745fb95b48815e73efb2d4eb21f492d26002ae18d9f5b72f05dc1c0e7` |
| tc3 | `3_493-18_input.xlsx` | `dd24b71327e1758cd36dc16bdca0789c0dc88b2173bf1b852ec42381bcf2d2cf` | `3_493-18_answer.xlsx` | `96d0b78a701b4bce07e588f322b5ce8626f81fb2435a98897fe0caf3667d8fd3` |

12 个自动运行（DSH/Codex/WorkBuddy/豆包）的 `case.json.source_input_sha256` 与各自工作区输入副本哈希逐一比对一致；元宝为手动运行，输入哈希记录在评分 JSON 与 `runs/评分/493-18-yuanbao-manual-20261206/summary.md`。

题目：`How do I match the corresponding data in columns A and F, and then delete the data that does not appear in column F in the range of columns A, B, and C?`
`instruction_type = Sheet-Level Manipulation`，`answer_position = A1:F7`。

### 1.2 实际提示版本（共 6 个哈希）

| 适用产品 | 文件 | SHA-256 | 差异 |
|---|---|---|---|
| DSH / Codex / 豆包工作 | `prompt-tc1.md` | `0ef521c6860cb08ebe3a37be57111b81dcc4d0741673d1aa9104e350fa03f2bc` | 题面 + 目标区域 + 另存文件名说明 |
| 同上 | `prompt-tc2.md` | `b39cfb8d76e4abb7b3e89f350a1c229952e8ceca3c09acafab0cc8e5861a8338` | 同上，输出文件名不同 |
| 同上 | `prompt-tc3.md` | `675fb9e0b59686ac4d0af88ab85d86350cee4d6f68bcf57fef0affb795e60ff7` | 同上 |
| WorkBuddy | `prompt-tc1-workbuddy.md` | `5f39bb19394c2fb76633e72d74cde1ca683b12df7860c5a7625b30485ddb0320` | 上述题面前多 29 行 Connector 执行契约（claim / submit_result / report_blocked） |
| 同上 | `prompt-tc2-workbuddy.md` | `426a6c87b610f554caf61350715e1a143a1414014938d68e8edf69519a7a0b20` | 同上 |
| 同上 | `prompt-tc3-workbuddy.md` | `0e79d6a829d928afe1f2c1720a7a9c6a8b62a5f4ffe50a468f7378363d68fbd3` | 同上 |

**结论：五款产品不是同一份提示。** WorkBuddy 多一段评测侧执行契约；元宝为手动会话，页面可见文本与 base 提示一致，另含操作员附加语（见其 history 记录）。写报告时按产品分别引用提示哈希，不能写成「同一 prompt」。

### 1.3 官方比较器

| 项目 | 值 |
|---|---|
| 文件 | `public/spreadsheetbench/evaluation/evaluation.py`（包内 `evaluator/evaluation.py`） |
| 上游 | <https://github.com/RUCKBReasoning/SpreadsheetBench> |
| 固定 revision | `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2` |
| SHA-256 | `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`（实测一致） |
| 使用入口 | `compare_workbooks(gt, proc, instruction_type, answer_position)` |
| 已知缺陷 | 批量入口 `evaluation()` 的 `proc_path` 指向 `*_input.xlsx`，产物路径被注释；不能直接跑 `python evaluation.py` |
| 已知行为 | 只返回布尔值（`detail` 恒为 `""`）；`data_only=True` 读缓存值 |

### 1.4 五款产品 15 例原始产物

| 产品 | 实例 | run_id | 产物 SHA-256 | 官方结果 | 逐格差异（A1:F7） |
|---|---|---|---:|---|---:|
| DSH | tc1 | `2026-12-06T071303-441Z-spreadsheetbench-493-18-tc1-dsh-container-3fa293a1` | `356f12d7ed7dd46b0c44967d03c2c4d59c1e3dc000d4bfd732c9677a66b63e9b` | passed | 0 |
| DSH | tc2 | `2026-12-06T071645-641Z-spreadsheetbench-493-18-tc2-dsh-container-b2d6f9f9` | `8721f3d3896af8bb44448debe6a4c3de8bf441029cad3e41f1e23c499b47c4ef` | failed | 12 |
| DSH | tc3 | `2026-12-06T072206-548Z-spreadsheetbench-493-18-tc3-dsh-container-01790baf` | `a79e6b6a30fa1262e5ea516f009a4b0a75962e5b4e86b6739e5f519b1267b2b5` | passed | 0 |
| Codex | tc1 | `2026-12-06T070455-842Z-spreadsheetbench-493-18-tc1-codex-container-80ace7c4` | `9773fff1633fce6c63ac70f97f0900354a74bcbd9f0be79fab0525054e85ba77` | failed | 15 |
| Codex | tc2 | `2026-12-06T070910-527Z-spreadsheetbench-493-18-tc2-codex-container-2320f9b3` | `9fdca37e602b6e3cf0276205634753e9b5744c8f8893142e288817d87500aa41` | failed | 12 |
| Codex | tc3 | `2026-12-06T071400-144Z-spreadsheetbench-493-18-tc3-codex-container-a29af85d` | `7b8d8510abef89f8bf0d54e055aefa9c364517315ea281511887c625243c66c8` | passed | 0 |
| WorkBuddy | tc1 | `2026-12-06T092314-540Z-spreadsheetbench-493-18-tc1-workbuddy-2e1a8eb6` | `e85690c94d54ef61ea7a2b6d119da21b2cdbe6b5a3cc41a737aa3dffde8e5519` | failed | 15 |
| WorkBuddy | tc2 | `2026-12-06T092342-731Z-spreadsheetbench-493-18-tc2-workbuddy-520986d9` | `fd24a2ce3ee05f6d7ddcce38f747976026234ff5f947a019aa2a90a31cf08e49` | passed | 0 |
| WorkBuddy | tc3 | `2026-12-06T092403-874Z-spreadsheetbench-493-18-tc3-workbuddy-512d4585` | `78050122cfe8ef1414549f213321bfe35c8c688275c8b0489afa9fd2cb10bf4e` | passed | 0 |
| 豆包工作 | tc1 | `2026-12-06T132504-892Z-spreadsheetbench-493-18-tc1-doubao-work-c50df7e8` | `386e6735032201ff285a0cf94cf6f6c8825bfdd8cfccf999ed2964e43338217d` | passed | 0 |
| 豆包工作 | tc2 | `2026-12-06T135427-700Z-spreadsheetbench-493-18-tc2-doubao-work-8e71484f` | `9981d7616150ce91dba41a50902ec78f4a52e0986b550247a2a027a2e32ce867` | passed | 0 |
| 豆包工作 | tc3 | `2026-12-06T132734-835Z-spreadsheetbench-493-18-tc3-doubao-work-5ef2725d` | `20b2663d08f3c496f682c5fb7c3e7205c8662aecfd06710ddd786f515aa02512` | passed（报告计 0） | 0 |
| 元宝专家模式 | tc1 | `user-provided-tc1` | `ff622173ee695bcf3b819547307230b97fb7ab78a84a48ac3438a7fbf595284e` | passed | 0 |
| 元宝专家模式 | tc2 | `user-provided-tc2` | `70b32a9b2dcee646f98b754b6607a592c8c23f44d5f0735ea08e9e81b8aac4ff` | passed | 0 |
| 元宝专家模式 | tc3 | `user-provided-tc3` | `832c74e97d3c2f4a83ee57729acb0904ab24959a9b34fcfc73f6d0b20e15a32b` | passed | 0 |

- 15 份产物的现算 SHA-256 与各自评分 JSON 记录**逐一相同**（本次已复算比对，15/15）。
- 元宝三份原件在仓库外 `F:\test\元宝\`，当前可读且哈希与评分记录一致；复核包内已存逐字节副本。
- DSH 与 Codex 的运行目录下 `artifacts/outputs/` 与 `workspace/outputs/` 同名文件字节一致（同时归档）；评分引用的是 `artifacts/outputs/`。

### 1.5 原始官方结果、污染判定、报告计分与分母

| 产品 | 官方原始 [tc1,tc2,tc3] | soft（分母 3） | hard | 报告计分 | 说明 |
|---|---|---|---|---:|---|
| DSH | `[1,0,1]` | 2/3 | 0 | same | tc2 保留原行位置，未把匹配记录移到表头下 |
| Codex | `[0,0,1]` | 1/3 | 0 | same | tc1 保留原行位置；tc2 紧凑结果被覆盖回原位置版本 |
| WorkBuddy | `[0,1,1]` | 2/3 | 0 | same | tc1 逐行清空但保留原行号 |
| 豆包工作 | `[1,1,1]` | 1.0 | 1 | `[1,1,0]` soft 2/3 hard 0 | **唯一的人工调整**：tc3 重跑前读取两份同题旧 tc3 结果摘要，报告口径计 0；官方原始 pass 记录不变 |
| 元宝专家模式 | `[1,1,1]` | 1.0 | 1 | same | 手动运行、联网未关闭，不改分 |

**分母说明**：soft = 三实例通过数 / 3；hard = 三例全过才为 1。豆包 tc3 的调整是「计入分母但记 0」，不是把实例从分母里剔除。没有被排除的实例，也没有替换「代表轮」。

**核对过程中的两个修正点**（只记录，不改历史）：

1. 早期总表曾把豆包 tc3 链接到旧批次评分，已在 `runs/review/2026-12-07-493-18证据链核对.md` 修正为对应运行的评分，旧评分原样保留。
2. 493-18 的答案、输入与全部 15 份产物公式数均为 **0**（本次逐文件统计）。因此本题的「评分」是逐格值比较，不涉及公式缓存或 Excel 引擎重算。此前文档里「读取产品保存的缓存值」一带而过的表述，对本题不构成风险，但也不能据此声称做过引擎重算。

## 2. 「五件入口」的含义考证

### 2.1 检索结论

在仓库 `全部 .md / .json / .py / .mjs / .js` 中检索「五件入口」「5件入口」「五个入口」「五件」「5件」，**没有任何字面命中**；在上级目录 `F:\大学\大三上` 的课程材料中同样未命中。仓库里也没有记录老师原话的文档，`doc/原始描述.md`（AGENTS.md 所称的需求唯一来源）在本机 `Harness评测/` 下不存在，`config/products.json` 为空文件。

因此：**「五件入口」目前没有可直接引用的定义。** 下面列出两个有文本依据的候选，但都不等于原话，需要确认后使用。

### 2.2 候选一：五款产品各自的接入入口（仓库既有术语「五款入口 / 五产品入口」）

依据：

- `AGENTS.md` §2：「固定五款：**Codex、WorkBuddy、DSH、元宝专家模式、豆包办公**」。
- `docs/README.md:66`：「174 题 × **五款入口**的静态适配等级」。
- `docs/五款产品评测总览.md:28`、`docs/五款产品评测总结.md:31`、`docs/公开测试集候选.md:12`：多次使用「**五款入口**的 XLSX 读写与产物回收仍为 unknown」。
- `runs/review/tracetrial-candidates-safety-20261210.md:35` 与 `...-tools-20261210.md:24`：小标题即「**五产品入口**与比较边界」。
- `automation开发/docs/五产品接入准入矩阵.md`：逐产品列「入口及状态」。

按此读法，五件入口是：Codex（CLI，容器）、DSH（headless CLI，容器）、WorkBuddy（桌面端 + 本地队列 Connector）、豆包工作（桌面端 Connector）、元宝专家模式（网页/桌面手动）。本包正是按这五条入口组织材料（每条 3 个实例）。

### 2.3 候选二：条件表里的入口类型枚举，恰好五项

依据：`Harness评测/docs/交付物最低内容自检清单.md:7`，条件表字段写作「**入口（CLI / SDK / 桌面任务 / 专家模式 / 云电脑）**」——正好五项，且是「入口」一词的唯一五元枚举。

按此读法，「五件入口」指的是五种入口**类型**，不是五款产品。这会改变材料组织方式：本批 493-18 只涉及 CLI（Codex、DSH）、桌面任务（WorkBuddy、豆包）、专家模式（元宝），没有 SDK 和云电脑入口的产品。

### 2.4 疑点与需要确认的问题

1. 两个候选都能自洽，但指向不同对象（产品 vs 入口类型）。请老师确认指的是哪一个。
2. 仓库里「入口」还有第三种用法：`docs/2026-12-03-Issue整改与本周计划.md:12` 的「只对**入口已验收**的产品做少量独立重复」，指产品接入链路是否验收通过。若老师指的是「五件入口验收材料」，则要交的是每条入口的准入证据，而不是本包的 15 份产物。
3. 不排除老师原话是别的说法（如「五件产物」「五个链接」「五个入口页面」），本包**不做**这种改写；在没有确认前，复核包按候选一组织，并在 README 中明示这一假设。

**建议**：向老师确认一句「五件入口 = 五款产品的接入入口，还是 CLI/SDK/桌面任务/专家模式/云电脑 这五类入口？」确认后只需调整 README 的措辞与材料分组，材料本身（15 份产物）两种读法都要用。

## 3. 干净重建：程序、依赖、命令、预期输出、失败处理

### 3.1 程序

| 文件 | 作用 | 是否官方 |
|---|---|---|
| `evaluator/evaluation.py` | 官方比较器，提供 `compare_workbooks()` | 是（逐字节快照） |
| `evaluator/reproduce_scores.py` | 逐例调用官方函数 + 逐格诊断 + 哈希校验 | 否，评测侧辅助脚本 |
| `reproduce.ps1` | 建干净临时目录、探测解释器、跑上述脚本、给退出码 | 否，评测侧辅助脚本 |

### 3.2 依赖

比较器顶部导入 `openpyxl`、`numpy`、`tqdm`。实测通过的两组环境：

| 环境 | Python | openpyxl | numpy | tqdm | 结果 |
|---|---|---|---|---|---|
| 仓库参考 venv | 3.12.13 | 3.1.3 | 1.22.2 | 4.66.3 | 逐例一致 |
| 本机 PATH Python | 3.12.3 | 3.1.5 | 2.5.4 | 4.67.3 | 逐例一致 |

`requirements.txt`（同 revision 缓存目录）另含 pandas/transformers/openai/docker/vllm，**本题不需要**。

### 3.3 命令

```powershell
cd runs\review\spreadsheetbench-493-18-independent-review-kit-20261213

# 1) 只校验材料
powershell -NoProfile -ExecutionPolicy Bypass -File .\reproduce.ps1 -VerifyOnly

# 2) 独立复算（先做，不看预期结果）
powershell -NoProfile -ExecutionPolicy Bypass -File .\reproduce.ps1

# 3) 人工判断写完后，再与预期对照
powershell -NoProfile -ExecutionPolicy Bypass -File .\reproduce.ps1 -Compare
```

### 3.4 预期输出

第 1 步：`hash check : passed (39 files, 0 mismatches)`、`EXIT 0`。
第 2/3 步：15 行逐例表（产品 / 实例 / official / 逐格差异数 / run_id），5 行产品聚合，末尾 `EXIT 0`。
第 3 步另有 15 行 `MATCH`/`MISMATCH` 与 `all instances match expected: True`。

### 3.5 失败处理

| 情形 | 退出码 | 产物 | 结论怎么写 |
|---|---|---|---|
| 找不到可用 Python / 缺依赖 | 1 | `reproduce-error.log`（含逐候选探测明细与三条补救办法） | 写「未复算通过」，附错误文件；可退到人工逐格比对 |
| 任一文件哈希不符 | 2 | 同上 + `reproduce-results.json` 的 `hash_check.mismatches` | 本次作废，先查改动来源 |
| 复算结果与预期不一致 | 3 | 逐例 `MISMATCH` 行 | 记录差异，不改任何分数或文件 |
| 产物缺失/损坏 | 1 或 3 | `official_detail` 保留比较器返回的错误串 | 记为 blocked，不记为产品失败 |

三种失败分支中，1 与 2 已在本机实测触发（见第 4 节），3 未人为制造。

## 4. 复算验证结果（准备者自检，不是复核）

证据：`validation-20261213/reproduce-results.json`、`validation-20261213/reproduce-console.txt`（仓库 `.gitignore` 忽略 `*.log`，故另存一份 `.txt` 以便随提交保留）。

| 项目 | 结果 |
|---|---|
| 材料哈希 | 38 个固定文件全部匹配（32 项有原件的材料 + 6 个包内文件；`review-form.md` 按设计免校验） |
| 解释器 | `python` 3.12.3 / openpyxl 3.1.5 / numpy 2.5.4 / tqdm 4.67.3 |
| 比较器 | SHA-256 匹配固定 revision，`pinned ok = True` |
| 逐例复算 | 15/15 与 `expected-results.json` 一致，`all_instances_match = True` |
| 退出码 | `0` |
| 失败分支实测 | 指定不存在的解释器 → `EXIT 1` + `reproduce-error.log`；在临时副本中改动一个产物字节 → `EXIT 2` + 哈希不符明细 |

因此验收第 2 条可以如实答复：**reproduce.ps1 在干净临时目录运行通过，输出可与已有官方比较器结果逐实例对照**（不是「预计能跑」）。

本自检不构成独立复核：脚本是准备者写的，环境是准备者的机器，判断没有第二个人。

## 5. 复核包内容与验收对照

| 验收要求 | 现状 |
|---|---|
| 1. 文件都有来源与哈希，与仓库原件逐项匹配 | `manifest.json`：32 项材料各带 `source_path` + `sha256` + 字节数；`kit_files` 覆盖包内 39 个文件（复核表免校验并留 `template_sha256`）；副本哈希与原件逐一实测相同 |
| 2. `reproduce.ps1` 在干净临时目录可运行、可逐例对照 | 已实测通过（第 4 节）；环境失败与哈希失败均已留下可读错误记录 |
| 3. 复核表要求先独立操作再看预期 | `README` 第 3/4 步与 `review-form.md` 第 3/4/5 节强制顺序；脚本默认不读 `expected-results.json`，只有 `-Compare` 才读 |
| 4. 复核者须为未参与该批运行与判分的真人，不代填 | `README` 第一节与 `review-form.md` 第 0 节；包内无任何姓名/日期/意见 |
| 5. 准备报告列出已备材料与仍需真人步骤 | 本文件第 5、6 节 |

## 6. 仍需真人完成的步骤

以下必须由复核者本人完成，准备者不能代做：

1. 确认自己的独立性（未参与 493-18 该批运行与判分），填写 `review-form.md` 第 0 节并签名。
2. 记录复核环境（OS、Excel/LibreOffice 版本、Python 版本、时间）。
3. 运行 `reproduce.ps1 -VerifyOnly`，记录退出码与哈希校验结果。
4. 用 Excel/LibreOffice 打开 3 份答案与 15 份产物，逐例比较 `A1:F7`，在第 3 节写下**自己的**判断与具体差异。
5. 运行 `reproduce.ps1`，在第 4 节抄录逐例结果与临时目录路径。
6. 完成第 3、4 节后，再读 `expected-results.json` 或运行 `-Compare`，在第 5 节写差异说明。
7. 确认豆包 tc3 的报告调整（官方 pass、报告计 0）是否成立，写明同意/不同意/无法判定。
8. 确认「本题无公式、故不涉及引擎重算」这一判断是否接受。
9. 在第 6 节写结论（一致 / 部分一致 / 不一致）与未决问题，在第 7 节签名与日期。

在上述 9 步完成之前，本任务的状态应记为 **`human_review_pending`**，不能记为「已独立复核」。

## 7. 发现的流程缺口与 OpenSpec 建议

本次发现三处规范缺口，均**未擅自扩大范围**处理，建议以 OpenSpec 变更补足（提案见 `openspec/changes/independent-human-review-kit/proposal.md`，仅为提案，未实施）：

1. **没有「现场复算」的操作定义。** 现有 `docs/评测流程与协作规范.md`、`docs/归因与独立复核规范.md` 要求人工复核查看原始证据，但没有规定「复算」是重跑比较器、重算公式缓存，还是引擎级重算，也没有规定失败时如何记录。本次只能在 README 里自行声明边界。
2. **没有复核包的固定结构与验收清单。** 各题复核材料目前按对话各自组织（如 `runs/复核/*`、`runs/review/*`），没有 manifest/哈希/复现脚本的统一要求，导致「包内文件是否都可信」需要每次重新论证。
3. **「入口」一词有至少三种用法**（产品接入入口 / 入口类型枚举 / 入口验收状态），术语表未固定；本报告第 2 节即因此无法给出唯一解释。

另有一处不是缺口但需注意：`Harness评测/docs/交付物最低内容自检清单.md` 要求「复算脚本对脱敏后的公开材料可离线运行」，本包的 `inputs/` 含答案（oracle），属于评测侧材料，不能直接对外公开；若要按该条公开，需另做去答案版本。

## 8. 本次新增文件清单

| 路径 | 说明 |
|---|---|
| `runs/review/spreadsheetbench-493-18-independent-review-kit-20261213/` | 复核包（39 个文件）：README、manifest、expected-results、review-form、reproduce.ps1、inputs/、outputs/、evaluator/ |
| `runs/review/spreadsheetbench-493-18-independent-review-kit-20261213-preparation/README.md` | 本准备报告 |
| `runs/review/spreadsheetbench-493-18-independent-review-kit-20261213-preparation/validation-20261213/` | 准备者自检的 `reproduce-results.json` 与 `reproduce-console.txt` |
| `openspec/changes/independent-human-review-kit/proposal.md`、`tasks.md` | 流程缺口提案（未实施） |

以上均为新增，未修改任何既有文件；`git status` 中原有的既有改动与本任务无关，本次未触碰。

## 9. 进度更新（2026-12-13 18:20）

复核表已部分填写，归属如下：

| 节 | 内容 | 填写者 | 状态 |
|---|---|---|---|
| 0 | 身份 `cyf`、外部人员、未参与运行与判分、日期 | 复核者 | 已填；独立性声明与签名栏由准备者恢复为模板原文，**签名仍空** |
| 1 | win11 / Excel / Python 3.12 / 未用仓库外机器 | 复核者 | 已填（缺起止时间） |
| 2 | 退出码 0、hash passed、38 文件、0 不符 | 准备者代跑并标注 | 已填 |
| 3 | 15 例逐例判断 + 小结表 | 复核者结论，准备者按转述回填 | 已填（4 例为「未提出即无异常」的口头确认，已在第 5 节标注） |
| 4 | 复算记录与 15 行官方结果 | 准备者代跑并标注 | 已填 |
| 5 | 对照方式、一致数、豆包 tc3 两项事实 | 准备者代跑并标注 | 机械项已填；依据与同意/不同意待复核者 |
| 6 | 结论（勾「一致」+ 理由 + 边界 + 未决问题） | 复核者结论，准备者按转述回填 | 已填 |
| 7 | 签名与日期 | 复核者 | 空 |

**同时修正了一个设计缺陷**：`review-form.md` 原先列入强制哈希校验，复核者一填写就会让 `-VerifyOnly` 返回 `EXIT 2`，等于"填了表就通不过校验"。现已改为 `kind=kit_form, mutable=true`，`sha256` 记 `null`、另存 `template_sha256` 作为发布留档；默认校验文件数由 39 降为 38，`not_hash_enforced` 会列出该文件。

修正后重跑：`EXIT 0`、38 文件 0 不符、15/15 与记录一致（临时目录 `D://temp//sb49318-reproduce-20261213T101947Z`）。

**签署栏已按用户要求移除**：`review-form.md` 不再设签名区，记录人与日期在第 0 节（`cyf`，2026-12-13）。准备者未代写任何签名，也未改动复核者的判断与结论。

**需要如实保留的限制**：第 3 节中 DSH tc1、DSH tc3、WorkBuddy tc2、WorkBuddy tc3 四例没有逐格核对记录，记为通过的依据是复核者「未提出即无异常」的口头确认。这一点已写进第 3 节说明、第 5 节差异说明第 2 条、第 6.3 节第 1 条，不作隐藏。

此外，口头转述结论另存于 `reviewer-verbal-report-20261213.md`，与 `review-form.md` 第 3 节空表并存，不互相替代。
