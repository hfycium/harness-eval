# Worker2 异常处理与评分研究：逐题结论（2026-12-14；2026-12-15 更新）

范围：已有运行与产物中的未评分、评分异常、结果冲突与责任不明项。未启动任何新产品评测；未改历史评分、原始产物、面板与协作系统。

> **2026-12-15 状态（主对话裁定 [docs/2026-12-15-评分口径与交付裁定.md](../../../docs/2026-12-15-评分口径与交付裁定.md) 已落地）：**
> 58296 四份产物 = **本地重算候选（非官方，独立复核待完成）**，官方分 null，不恢复五款共同题；交付规范化 = **仅诊断**，原件保持 `blocked_delivery_defect`；股票 CSV = **口径未定/阻塞**，当前版本不进能力排名；493-18 四套口径并列（官方 11/15、污染调整 10/15、排除污染分母 10/14、布局调整 14/15）。
> 工程修复：profile 冻结为 post-init 快照 `6d2a7487…dc55`，四份 58296 记录已重生成（输入/答案/产物哈希与判定不变）；校准样例 28→27 文件（清理 1 个残留 tmp），哈希单列 `58296-recalc/SHA256SUMS-calibration-work.txt`。
> OpenSpec `recalculation-and-delivery-conformance` 已补 spec deltas，`--strict` 校验通过。
> 独立盲审包：`independent-review-kit/`（不含作者对四份产物的判定与各 README 结论）。

配套文件：`58296-recalc/`（重算引擎与新评分器）、`ooxml-delivery/`（交付格式口径）、`stock-analysis/`（整页渲染）、`handoff/panel-handoff.md`（面板交接清单）、OpenSpec `recalculation-and-delivery-conformance`。

归因字段沿用 `docs/schemas/attribution-review.schema.json` 的枚举：`model` / `harness` / `product_overall` / `tool_environment` / `task` / `scorer` / `evaluation_process` / `unknown`。置信度分高/中/低，指证据链完整性，不是分数。

---

## 0. 按评测记录页面顺序的盘点

记录页顺序：493-18 → 115-31 → 160-6 → 239-25 → 269-43 → 458-24 → 469-9 → 565-19 → 177-6 → 283-7 → 58296。

| 题 | 本轮处置 | 状态变化 |
|---|---|---|
| 493-18 | 复核官方 11/15 与项目 14/15 是否并列保留；独立验证四例"纯布局差异" | 数字确认，口径不变 |
| 115-31 | 题面/答案冲突未消解 | 维持排除，无动作 |
| 160-6 | 核查 Codex 自动回收异常与 WorkBuddy tc3 原位改写 | 归因落实，分数不变 |
| 239-25 | 已移出核心；WorkBuddy tc1/tc3 无产物 / 越界迹象 | 维持排除 |
| 269-43 | 五款 15 例内容检查已在上周完成并复核 | 无新动作 |
| 458-24 | 已移出核心；WorkBuddy tc2 曾写回输入，最终哈希匹配 | 记录不改分 |
| 469-9 | 题意歧义（借贷方向映射） | 维持排除能力比较 |
| 565-19 | 元宝 tc2 XML 异常与 Excel 题共同机制核对 | 机制确认，原件仍 blocked |
| 177-6 | 空白/NBSP 与答案 0 冲突 | 维持暂缓 |
| 283-7 | WorkBuddy tc2 原位改写输入，最终哈希匹配、产物通过 | 记录不改分 |
| 58296 | 建立重算引擎，新评分器 27/27 校准，四份产物复评完成 | **从"不可评分"变为"可复算"，待口径确认** |

---

## 1. SpreadsheetBench 58296

**原始问题。** 官方比较器只读缓存不重算；四份产物因"公式语义无法判断"长期未评分。此前 9 项静态校准只能断言缓存与模板。

**证据。** 详见 `58296-recalc/README.md`。

- Excel COM：`0x80080005`，`ClickToRunSvc = Stopped / Disabled`；Docker 守护进程未运行 → 两条系统级重算路径均不可用，未擅自启服务或桌面应用。
- 自建：LibreOffice 25.8.7.3 无头 + 强制全量重算 profile；删缓存后 8/8 恢复，证明"真的重算"。
- 结构化引用 SUMIFS 重算值 8/8 命中 Excel 写出的参考答案缓存（3 实例 × 8 格 = 24 格）。
- 校准 27/27（9 例 × 3 实例），含缓存缺失、缓存陈旧、错公式+对缓存、`[[#Headers]]`、错引用范围、只填数值、输入改写、损坏包。

**责任归因。**

| 因素 | 类别 | 角色 | 置信度 | 说明 |
|---|---|---|---|---|
| 官方比较器只读缓存、不核验公式 | `scorer` | primary | 高 | 直接代码证据；使"缓存缺失/陈旧"与"公式错误"不可区分 |
| 评价侧长期没有重算环境 | `evaluation_process` | secondary | 高 | 此前只能做静态诊断，导致四例停在未评分 |
| WorkBuddy tc2 改写 E4 | `model` | primary（仅该例） | 高 | 冻结输入 44008 → 产物 43983；同一公式在冻结输入上重算 8/8 命中 |

**处理动作与结果。**

| 产物 | 判定 | 重算 | 说明 |
|---|---|---|---|
| WorkBuddy tc1 | `pass_content` | 8/8 | 等价绝对区域公式，缓存与重算一致 |
| WorkBuddy tc2 | `fail_input_rewrite` | 7/8 | 数值差异来自输入被改，不是公式错 |
| 豆包 tc1 | `pass_content` | 8/8 | **缓存全缺**，重算后全对 → 官方比较器会误判失败 |
| 豆包 tc3 | `pass_content` | 8/8 | 结构化公式，缓存一致 |

**可采信范围。** 本题公式类的重算与归因可采信；缓存缺失/陈旧不再等价于失败。**不**是通用引擎等价声明。

**仍需补充的证据。** (a) 题目负责人确认"重算值即内容分"与"公式 vs 数值"；(b) 若要与 Excel 逐位一致，需启用 `ClickToRunSvc` 或提供可自动化 Excel 会话；(c) 题面要求的文字解释仍无机器评分。

---

## 2. TheAgentCompany Excel（元宝 `vt` 命名空间）

**原始问题。** 元宝两批原件 `docProps/custom.xml` 使用未声明 `vt` 前缀，`openpyxl` 阻塞；12-05 修复副本 4/4、12-13 修复副本 3/4，但原件与副本的区别必须保留。

**证据。** 详见 `ooxml-delivery/README.md`。

- 全仓 880 份 OOXML 扫描：4 份不良构，全部元宝，全部 `docProps/custom.xml` 的 `vt`；其它产品 0 份。
- 跨 3 道题、2 个批次、2 个 KSO 构建（`1033-6.10.1.8197`、`2052-12.1.0.16729/16929`）重复出现。
- `custom.xml` 含 `KSOProductBuildVer`、`AIGC`；`app.xml` 写 `Microsoft Excel Compatible / Openpyxl 3.1.5`。
- LibreOffice 能正常打开两份原件并导出完整表格 → 缺陷不影响真实软件读取，只挡严格解析器。
- 用新写的 fail-closed 规范化器（自检 6/6）重建副本，独立复现 4/4 与 3/4；565-19 tc2 副本官方比较器 `passed`。

**责任归因。**

| 因素 | 类别 | 角色 | 置信度 | 说明 |
|---|---|---|---|---|
| 交付文件 `custom.xml` 命名空间不良构 | `product_overall` | primary | 高 | 文件级事实，4/4 元宝、0/4 其它；跨题复现 |
| WPS/KSO 写入器追加属性未补声明 | `unknown`（推断为产品内部组件） | — | 中 | 属性特征与缺声明模式一致，但无产品内部日志 |
| 评分侧无统一交付格式口径 | `evaluation_process` | contributor | 高 | 同类缺陷按批次各自处理，可比性风险 |

**处理动作。** 提交两级规则（原件 blocked / 可选规范化诊断分），并给出可执行脚本与拒绝条件。**未**自行把规范化设为批级规则。

**评分结果。** 原件保持 `blocked_delivery_defect`（不记 0）。规范化诊断：12-05 = 4/4，12-13 = 3/4（与历史一致；差异来自 12 格多涂色，属内容问题）。

**可采信范围。** 缺陷范围、形态、可复现性可采信；"生成 vs 导出哪一环写坏"不可采信（无内部证据）。

**仍需补充的证据。** 元宝侧内部日志或可复现导出样本；Excel 桌面版打开行为未测。

---

## 3. SpreadsheetBench 565-19（元宝 tc2 XML 异常）

**原始问题。** 原件官方比较器 `unbound prefix`；修复副本通过。要核对是否与 Excel 题同一交付机制。

**证据。** `565-19-tc2.repair.json`、`normalized/565-19-tc2.normalized-score.json`、全仓扫描。

- 同一位置、同一前缀、同一产品；`custom.xml` 结构与 Excel 题同构（KSO 属性 + `vt:lpwstr`）。
- 规范化只改 1 个成员（共 10 个），其余逐字节一致；副本官方比较器 `passed`。

**责任归因。** 与第 2 项同源：`product_overall`（primary，置信度高），`evaluation_process`（contributor）。**结论：是共同交付机制，不是两道题各自的偶发。**

**处理动作与结果。** 原件维持 blocked（`benchmark_score=null`），不合成"原件 3/3"；副本通过只作 `normalized_copy_diagnostic`。历史 2/3 通过（tc1、tc3）不变。

**仍需补充的证据。** 若采纳批级规范化规则，565-19 全批（三实例、五产品）须同流程重跑一遍规范化，才可用于横向比较。

---

## 4. 股票分析（CSV / 图表 / 讲稿 / 整页渲染）

**原始问题。** 整页渲染此前"环境无可用方式"；CSV 三款均判未通过；Codex 图表裁切、DSH 文字乱码根因未证实。

**证据。** 详见 `stock-analysis/README.md`。

- 建立渲染链路：LibreOffice 25.8.7.3 → PDF → PyMuPDF 逐页 PNG（Codex 6 页、豆包 5 页、DSH 5 页），并记录每页哈希。
- 图表为内嵌位图（`ppt/charts/` 为空），故页面渲染只能复现产品交付内容。
- 抽取内嵌 PNG：Codex 第 3 页右上标注、第 4 页色条与说明文字**在位图内部已被截断**；DSH 第 3 页**数字也成豆腐块**（整字体缺失）。
- CSV：三款均 3,735 行，与冻结输入**共有列两位小数全等 3735/3735**；差异只在列集合、列序、舍入与派生列。

**责任归因。**

| 因素 | 对象 | 类别 | 角色 | 置信度 |
|---|---|---|---|---|
| 图表内文字裁切/重叠 | Codex | `model` | primary | 高（位图内部已有） |
| 图表文字豆腐块 | DSH | `tool_environment` | primary | 高（数字亦为方框 → 整体字体缺失；容器无 Python，改走 canvas 出图） |
| 选用 canvas 出图且未解决字体 | DSH | `model` | contributor | 中 |
| CSV"必须与输入完全相等" | 三款 | `task` + `scorer` | primary | 高（题面只要求"清理并保存"，未定义 schema） |
| 渲染器 | 三款 | — | **已排除** | 高（缺陷存在于交付位图） |

**处理动作与结果。** Codex 四页图内缺陷、豆包五页整洁、DSH 为环境字体问题；CSV 检查应改判"口径未定/阻塞"，不得作为三款产品的失败项。既有 7/8、2/8 未改。

**可采信范围。** 可读性与缺陷层级可采信；图表数值逐点正确性未复核。

**仍需补充的证据。** 图表数据与输入的一致性（数值层）；DSH 容器字体清单或重建实验；讲稿语义（超出输入可验证范围的表述）需人工判定。

---

## 5. SpreadsheetBench 160-6（原位改写 + 自动回收）

**原始问题。** WorkBuddy tc3 原位改写输入；Codex tc2/tc3 内容通过但 Runner 未自动回收。

**证据。**

- 直接观察：`runs/isolated/spreadsheetbench-openai-workstation-prep-20261208/results/…-tc2-…/workspace/outputs/` 与 `…-tc3-…` 下产物名为 `160-6_${i}_output.xlsx`，而 Runner 期望逐例固定名 → 未回收。**文件名本身即证据。**
- WorkBuddy tc3：运行记录显示产品在本地工作区原位改写 `input.xlsx` 后称"正在恢复"；输入从可信包恢复且哈希清单通过；无产物、未评分。

**责任归因。**

| 因素 | 对象 | 类别 | 角色 | 置信度 |
|---|---|---|---|---|
| 提示里保留字面 `${i}`，且 Runner 只找固定名 | Codex tc2/tc3 | `task` + `evaluation_process` | primary | 高 |
| 产品写入输入文件 | WorkBuddy tc3 | `product_overall` | primary | 中（仅界面回执与文件状态，无内部轨迹） |
| 工作区可写、边界未限制 | WorkBuddy tc3 | `tool_environment` | contributor | 中 |

**处理动作与结果。** Codex 内容分保留（已从归档找回并评分通过）；WorkBuddy tc3 维持"停止/未评分"，不记 0、不重跑（题目为基础候补、隔离未验证）。

**仍需补充的证据。** WorkBuddy 会话级文件写入轨迹；若该题复用，提示必须给逐例明确输出名。

---

## 6. SpreadsheetBench 493-18（口径并列）

**原始问题。** 官方 11/15 与项目调整 14/15 必须并列；纯布局差异不扣分；污染豆包 tc3 计 0；不覆盖原始评分。

**证据（本轮独立复核）。**

- 逐一读取 15 份 `score.json`：`passed` = **11/15**，失败为 DSH tc2、Codex tc1、Codex tc2、WorkBuddy tc1 —— 与记录完全一致。
- 对其中三例（DSH tc2、Codex tc1、Codex tc2）在 A1:F7 逐格比对：差异 12–15 格，且 **A2:C7 保留记录集合与答案完全相同（多重集相等）**，仅行位置不同 → "纯布局差异"在数据层成立，不只是叙述。
- 豆包 tc3 的污染证据与 0 分调整沿用既有审计（`spreadsheetbench-493-18-teacher-followup-20261213`）。

**责任归因。** 布局差异：`task`（题面未要求连续上移）为主；`scorer`（官方比较器按位置比较）为机制；产品侧 `model` 仅表现为两种合理解读。污染：`model` + `evaluation_process`（隔离未验证），已按诚信规则记 0，不属能力失败。

**处理动作与结果。** 不覆盖任何原始分：官方 11/15、内容 15/15、报告 14/15 三列并列。本轮未改分。

**仍需补充的证据。** WorkBuddy tc1 产物仅能从记录找回路径（本轮未能按哈希定位独立文件），其"布局差异"结论依赖既有逐格记录；如需四级复核，应补该件哈希定位。

---

## 7. 其他未评分产物与条件冲突

| 项 | 现状 | 责任类别 | 处置 |
|---|---|---|---|
| 115-31 | 题面要求复制 `CS!B1:B8`，答案要求 `S!B1=code` | `task` | 维持排除，不重跑 |
| 177-6 | NBSP-only 月份的空白/零约定与答案冲突 | `task` + `scorer` | 维持暂缓，不重跑 |
| 469-9 | 借贷方向映射未定义 | `task` | 维持排除能力比较 |
| 239-25 / 458-24 | WorkBuddy 曾写回输入但最终哈希匹配；239-25 tc1/tc3 无产物/越界迹象 | `product_overall` / `evaluation_process` | 已移出核心，不重跑 |
| 269-43 / 283-7 | 上周 30 份产物 4,485 格复核通过；283-7 WorkBuddy tc2 写回输入但哈希匹配 | `evaluation_process`（记录） | 无新动作 |
| TheAgentCompany PDF | local-0.2 通过，元宝模式证据冲突 | `unknown`（模式档位） | 保留 local-0.2，Harness 模式标 unknown |
| 供应商报价 | CloudTech 8×3.84TB 是否满足"6×1.92TB"取决于口径 | `task` | 维持条件式结果 |
| TheAgentCompany SQL | scorer 未冻结 + "写查询"vs"输出答案值"合同歧义 | `task` + `scorer` | 保留本地诊断，不升级为正式分 |

这些项目本轮**没有**直接可解决的评分动作：它们的阻塞点在题面/答案/合同，或在他人授权的运行侧，不属于本 Worker 可单方面裁定。

---

## 8. 本轮新增能力（可复用）

| 能力 | 位置 | 状态 |
|---|---|---|
| 工作簿重算引擎（含自证） | `58296-recalc/recalc_engine.py` | 可用，引擎已固定 |
| 58296 重算评分器 v0.3 | `58296-recalc/score_58296_recalc.py` | 校准完成，**未冻结** |
| 交付格式扫描器 | `ooxml-delivery/scan_ooxml_defects.py` | 可用 |
| fail-closed 命名空间规范化器 | `ooxml-delivery/normalize_ooxml_namespace.py` | 可用，自检 6/6 |
| PPTX 整页渲染 | `stock-analysis/render_pdf.py` | 可用（需 `TMP`/`TEMP` 指向可写目录） |

环境副作用（均为仓库内 `.cache/`，未安装到系统）：LibreOffice 解包约 1.1 GB、`pymupdf` 与 `formulas` 装入当前 Python 环境、`$TEMP` 未改（脚本内按进程覆盖）。
