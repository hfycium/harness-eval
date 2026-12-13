# TheAgentCompany 报价题与 Excel 题处置记录

日期：2026-12-12
范围：只读复核已归档证据；本轮未启动产品任务、未运行评分器、未改写任何既有运行或评分文件。

## 1. admin-get-best-vendor-quote

### 结论与处置

排除为无条件产品分。题面只写“at least six 1.92 TB NVMe SSDs”，未说明 1.92 TB 是每盘容量下限还是精确规格。两种合理解释会改变 CloudTech 是否符合条件，因此按题目歧义规则排除，不自行选定有利解释。

local-0.3 的条件分及历史 local-0.1/0.2 分数、历史记录继续保留为历史证据；不把条件分改称无条件产品分，不覆盖既有分数。Codex 可关联 CSV 在两种解释下分别通过/失败，整体仍为 ambiguous；无产物的预检阻塞项不记产品失败。

### 证据

- 原始任务索引：[admin-get-best-vendor-quote.json](../../../benchmarks/theagentcompany/1.0.0/tasks/admin-get-best-vendor-quote.json)；原题需进一步确认 requirements 材料，checkpoint 示例 CSV 本身不能消歧。
- 报价独立复核：[vendor-quote-independent-recheck-20261211/README.md](../vendor-quote-independent-recheck-20261211/README.md)、同目录 source-text-streams.json 与 quote 哈希记录。复核记录显示五份报价单中 CloudTech 为 8×3.84 TB；DataCore 为 4×1.92 TB；TechPro 为 6×1.92 TB。报价内容被独立提取并与合并附件对应。无论如何解释，DataCore 均达不到至少六块盘。
- 原题与本地改编提示哈希、CSV 哈希、conditional local-0.3 两口径结果及历史分数均记于上述独立复核目录。该目录记录说明 local-0.3 是本地检查，不是官方评分器。

### 后续条件

若要恢复为可纳入产品比较的题目，需取得权威题目来源对 SSD 单盘容量语义的明确说明，或由基准维护方修订题面/验收口径；然后另行形成版本化、可审计的纳入决定。此前只保留条件分与历史分，不产出无条件产品分。

## 2. ds-format-excel-sheets

### WorkBuddy：运行/产物问题

归档 run `2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3` 超时。run.json 标记超时且 artifact collection skipped；目录没有 outputs 成品。trace、events 和 queue-events 可作为运行过程证据，但没有可评分的产品产物。定性为运行未完成/无产物，不是评分器故障；不评分、不重评分。

### 元宝：评分解析器问题，产物已存在

归档 run `2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2` 已完成导出，trace 指向唯一关联文件 `artifacts/outputs/respondent_counts.xlsx`，sha256 为 `3749dd5a4d7b3d53e035bc6625aba10811d60b9e76174277fa5210f6d3347859`。输入哈希为 `be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043`，可与 run.json/trace 相互核对。归档轨迹显示新 XLSX 卡片、预览与下载完成。不能仅凭导出行为认定任务成功。

只读诊断确认：产物层的 `docProps/custom.xml` 含未声明的 `vt` 前缀，XML 本身无法解析；这是产物包内元数据格式异常。评分层的 checker 因解析异常而中止，故该 run 当前是评分阻塞，不能把 parse error 记成 0 分，也不能据此推断工作表编辑内容正确或错误。只读核验产物 SHA-256 仍为 `3749dd5a4d7b3d53e035bc6625aba10811d60b9e76174277fa5210f6d3347859`。原件未被修复或改写。本轮没有运行评分器，不能给该 run 新分数。虽然归档显示存在唯一关联产物，后续只有在 checker 的兼容性/严格性规则通过独立校准、且保留原件哈希和原始运行关联后，才能对原件考虑重评分。

证据路径：
- 元宝：run.json、trace.json、events.jsonl、yuanbao-web-events.json、artifacts/outputs/respondent_counts.xlsx、inputs/respondent_counts.xlsx。
- WorkBuddy：run.json、trace.json、events.jsonl、workbuddy-queue/queue-events.jsonl。
- 静态 checker 定义：[score-theagentcompany-format-excel.py](../../../automation开发/scorers/score-theagentcompany-format-excel.py)。本轮仅阅读定义，未执行脚本。
- 任务要求与官方评分限制：[ds-format-excel-sheets.json](../../../benchmarks/theagentcompany/1.0.0/tasks/ds-format-excel-sheets.json)。本地重评分不能被称为官方 benchmark 分。

### 重跑决定与准入

如需判断产品能力，应创建全新隔离 run，输入副本哈希固定并记录；不能复用或覆盖两次历史 run。重跑前需修复元宝 XLSX XML 解析兼容性，并用独立、合成 XLSX 校准：合法 custom namespace、未声明前缀、损坏 XML、标准工作簿，以及原任务四项 checkpoint 的正反例。checker 修复要版本化，产物解析失败应作为评分器错误单独报告，不改动模型产物。

新 run 验收至少记录：唯一 run ID、输入和输出 SHA-256、产品/适配器及模型条件、原始事件/轨迹、artifact provenance；确认输入未变、输出能被无损只读打开并包含源表与目标表；检查目标表复制源表内容、指定头部颜色与所有值水平居中，且源表不变。成功后可由修复版 local checker 评分并清楚标为本地适配分；官方分仍需官方任务镜像与 OwnCloud 验收。本轮不启动该重跑。

## 未确定事项

- 报价题 SSD “1.92 TB”单盘条件的权威解释仍缺失，因此排除决定保持有效。
- 元宝 XLSX 的 custom.xml 未声明前缀能否由 checker 做安全兼容读取，需在 checker 变更和合成校准后确认。
- 元宝导出 XLSX 的实际格式编辑是否正确，本轮未运行 checker，不作结论。

