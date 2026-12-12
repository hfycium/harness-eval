# TheAgentCompany Excel 元宝原件交付异常归因

日期：2026-12-12。只读复核原始 run、轨迹、回收副本和 checker；没有修复或重写原件，没有重评分。

## 文件与关联

- Run：`2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2`。
- `run.json`/`trace.json` 指向唯一归档原件 `artifacts/outputs/respondent_counts.xlsx`；执行端路径、传输归档和评测侧副本之间的 SHA-256 均为 `3749dd5a4d7b3d53e035bc6625aba10811d60b9e76174277fa5210f6d3347859`，大小 10,681 bytes。输入 SHA-256 `be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043`。
- 现有 XML 诊断与原 run 回执记录 `docProps/custom.xml` 含未声明 `vt` 前缀；workbook、worksheet、relationship XML 可解析，custom properties XML 不满足 well-formed XML。原始 parse error 保存在 `runs/复核/theagentcompany-yuanbao-format-excel-20261206/score.json` 与 `original-xlsx-xml-diagnostic.md`。
- Checker：`automation开发/scorers/score-theagentcompany-format-excel.py`。它在读取 XLSX 包内容时因 custom.xml 解析异常中止，因此没有形成可用 checkpoint 分。修复副本诊断只说明修改后副本的检查行为，不替代原件分数。

## 归因

- **已证实最外层边界：产品可见交付物中含不能解析的 custom-properties XML，checker 因该 XML 异常阻塞。** 执行端原件与评测侧副本哈希一致，现有证据不支持传输损坏。
- **不能断言：**当前没有足以建立“产品导出 → 浏览器/下载 → Yuanbao adapter → 回收/转换”的完整调用链或重现证据，不能把异常定性为 Yuanbao 内部、Harness adapter 或传输机制缺陷。也没有证据说明其余目标单元格任务内容通过或失败。
- 因此这是“产品可见交付异常；评分被解析错误阻塞；内部成因未定”，不计 0，不用修复副本覆盖原件，不把 `blocked` 改为通过/失败。

## 后续判别

责任人：Excel scorer/归因负责人。下一步先在合成 XLSX 上验证 namespace 严格策略、非法 custom.xml、缺少 custom.xml 与标准工作簿，再决定 checker 对非任务必要 custom properties 的容错或拒绝规则。不得改动原始产物；若 checker 版本修订并校准通过，仅可对 hash 匹配的原件另存新评分记录，原 parse error 和修复副本分均保留并分开标识。
