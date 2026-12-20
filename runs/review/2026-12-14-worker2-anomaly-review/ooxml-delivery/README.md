# 交付格式异常：`docProps/custom.xml` 未声明 `vt` 前缀

日期：2026-12-14。只读复核 + 新建诊断副本；未改原件、未改历史评分。

## 1. 原始问题

| 题 | 现象 |
|---|---|
| TheAgentCompany format-excel | 元宝 2026-12-05 与 2026-12-13 两批原件都在 `docProps/custom.xml` 使用未声明的 `vt` 前缀，`openpyxl` 解析阻塞；只补命名空间的副本诊断分分别为 4/4、3/4 |
| SpreadsheetBench 565-19 | 元宝 tc2 原件同一位置同一缺陷，官方比较器 `unbound prefix: line 4, column 4`；修复副本 `passed` |

此前记录的边界是"能定位到交付文件，无法区分生成和导出环节"。本轮把范围查清了一部分。

## 2. 缺陷范围（全仓扫描）

`scan_ooxml_defects.py` 扫描 `runs/` 与 `cases/` 全部 880 份 OOXML（xlsx/xlsm/docx/pptx）：

| 结果 | 数量 |
|---|---|
| XML 不良构 | **4** |
| 其中含未声明前缀 | 4 |
| 其它产品的缺陷 | **0** |

四份全部是元宝产物，全部是 `docProps/custom.xml` 的 `vt`：

| 题目 / 批次 | 原件 SHA-256（前 16） | KSOProductBuildVer |
|---|---|---|
| TheAgentCompany Excel 2026-12-05 | `3749dd5a4d7b3d53` | `1033-6.10.1.8197` |
| TheAgentCompany Excel 2026-12-13 | `5c519a7af39e5de7` | `1033-6.10.1.8197` |
| SpreadsheetBench 565-19 tc2 | `e0c55a3d84236738` | `2052-12.1.0.16929` |
| 预实验 59196 | `84d043435e3a0871` | `2052-12.1.0.16729` |

结论：**跨题、跨批次、跨两个 KSO 构建重复出现，只出现在元宝**。这是产品级交付缺陷，不是某道题的偶发。

## 3. 机制证据与推断

- `custom.xml` 内同时含 `KSOProductBuildVer` 与 `AIGC` 属性（WPS/金山组件特征）；`docProps/app.xml` 写 `Microsoft Excel Compatible / Openpyxl 3.1.5`。
- 根元素只声明默认命名空间，正文 10 处 `<vt:lpwstr>` 无对应声明。
- **合理推断**（未证实）：写入器在既有 `custom.xml` 里追加 KSO/AIGC 属性时未补 `xmlns:vt`；生成与导出哪一环负责仍无内部日志。
- **直接证据**：两份原件都能被 LibreOffice 25.8.7.3 正常打开并导出完整表格内容（`orig.csv`、`orig565.csv`）。缺陷不影响真实表格软件读取，只影响严格 XML 解析器（ElementTree、openpyxl 内的 lxml）。

## 4. 处理动作：fail-closed 规范化器

`normalize_ooxml_namespace.py`（SHA-256 `fccefe6f77e51ef885dea4c6d9c99b60a82778b97f67d348e530243f74a2b521`）：

允许：只在 `docProps/*.xml` 根元素插入**白名单内**的标准 OOXML 命名空间声明。
拒绝：任何 worksheet/styles/sharedStrings 等 part 不良构、非白名单前缀、未知根元素、已存在同名声明、补齐后仍不良构、容器不可读、无缺陷（无差别重写）。

自检 6/6（`normalizer-selftest.json`）：未声明 `vt` → 规范化；工作表前缀损坏 / `custom.xml` 截断 / 已良构 / 未知前缀 → 拒绝；容器损坏 → `delivery_defect`。

四份真实原件规范化结果：

| 副本 | 成员数 | 变更成员 | 原件 → 副本 SHA-256 |
|---|---:|---:|---|
| excel-20261213 | 11 | 1 | `5c519a7af39e5de7…` → `54245b181a8eff27…` |
| excel-20261205 | 11 | 1 | `3749dd5a4d7b3d53…` → `5c9e1e0c4cf8db32…` |
| 565-19-tc2 | 10 | 1 | `e0c55a3d84236738…` → `d158787dcfd1f4a7…` |
| precheck-59196 | 10 | 1 | `84d043435e3a0871…` → `8fe808f0a1e8e161…` |

其余成员逐字节一致（脚本内断言，不一致即拒绝）。

## 5. 复评分结果（独立复现既有结论）

| 对象 | 固定评分器 | 结果 | 与历史一致 |
|---|---|---|---|
| Excel 2026-12-05 副本 | `score-theagentcompany-format-excel.py` v0.2（`a5bf5180…26f0`） | official-behavior 4/4、strict 4/4 | 一致 |
| Excel 2026-12-13 副本 | 同上 | 3/4、3/4；checkpoint 3 失败原因=`12 格额外填色` | 一致 |
| 565-19 tc2 副本 | 官方比较器 `e2758ac0` | `passed` | 一致 |

即：两批 Excel 副本分差来自**内容**（多涂 12 格），不是修复差异；本规范化器无法把 3/4 变成 4/4。

## 6. 公平统一的可执行规则（建议，待裁决）

两级，缺一不可：

1. **原件状态（默认）**：严格解析失败即 `blocked_delivery_defect`，不记 0、不出内容分。对任何产品一致。
2. **规范化内容分（可选，批级）**：用同一脚本生成副本后评分，字段单列为 `normalized_copy_diagnostic`。启用条件：该批**全部**产物同流程处理；原件与副本并列入档；禁止用副本覆盖原件状态。

理由：

- 缺陷确实违反 OOXML 命名空间良构要求，两个独立解析器都拒绝 → 不能归为"评分器错"。
- 但"元数据缺陷是否该抹掉内容分"是评分合同问题，不是产品能力问题。写成对全部产物机械适用的规则，才不会变成只救某一款产品。
- 反向验证：规范化后 12-13 副本仍是 3/4 → 规则不能掩盖内容问题。

## 7. 可采信范围与待补

可采信：缺陷范围（4/4 元宝、0/4 其它）、缺陷位置与形态、规范化只改 1 个成员、三份副本分可复现。

仍缺：

- 生成 vs 导出哪一环写坏：需元宝侧内部日志或可复现导出样本。
- Excel 桌面版对原件的打开行为未测（COM 不可用，`ClickToRunSvc` Disabled）；LibreOffice 可打开只能证明"主流引擎可读"。
- 规范化是否作为批级规则：需主对话 + 人工裁决，本 Worker 不自行启用。
