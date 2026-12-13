# 2026-11-29：元宝 SpreadsheetBench 59196 运行复核

## 结论

元宝专家模式完成了本次网页任务交互：提示词已发送，页面报告工作簿已生成，适配器下载到 XLSX 产物。归档文件的静态检查显示 H3:H5 公式及缓存结果与题目预期一致（D、A、D）。但 Runner 将运行记为 `failed`：适配器返回的观察对象含有统一验证器不接受的扩展字段。故本次可以报告“产物已回收、静态检查符合预期”，不能报告 Runner 验收通过或官方 benchmark 得分。

## 本次运行

- 产品：腾讯元宝网页端，专家模式 Hy4。
- run_id：`2026-11-29T084042-277Z-spreadsheetbench-59196-yuanbao-web-72149f14`
- Runner 状态：`failed`；提交状态 `unconfirmed`；自动 verification 为 `not_performed`。
- 页面可见过程：新建对话；专家模式状态得到确认；附件状态为 ready；提示词已发送；页面回复报告文件 `/data/workspace/outputs/59196_output.xlsx` 已生成，并称 H3:H5 结果为 D、A、D；出现 XLSX 文件卡片并被下载。
- 产物：[`59196_output.xlsx`](../runs/自动化/2026-11-29T084042-277Z-spreadsheetbench-59196-yuanbao-web-72149f14/artifacts/outputs/59196_output.xlsx)
- 产物 SHA-256：`bed311d0a3f1dc8bb5484448573f241768a8cd58846bdba5b0a241206410e5fd`
- 输入 SHA-256：`209d1a6de8c8d2cbf31bc4075c9b2c2299817d3fedf748727249c01ac2730495`

## 静态复核

只读解析输入与输出 XLSX 包中的工作表 XML：输入 D2:G2 表头为 A、B、C、D；第 3 至 5 行最大值所在列对应 D、A、D。输出 H3:H5 分别包含按行计算的 `INDEX` / `MATCH` / `MAX` 公式，单元格缓存值为 D、A、D。包内结构可解析，目标公式和缓存值符合该题的静态 oracle。

此复核没有用 Excel 或 LibreOffice 打开并重算文件，也没有运行 SpreadsheetBench 官方 evaluator；不证明其他工作簿属性或 Excel 兼容性。

## Runner 失败原因与证据

统一结果验证器拒绝了适配器 observation 中额外的 `filename_candidate_count`、`uploading`、`expected_artifact_name` 字段；该验证契约只接受约定的 `source/event/status/timestamp` 字段。适配器已完成下载，但运行记录因此落为失败。原始记录保留，不回填状态：[`run.json`](../runs/自动化/2026-11-29T084042-277Z-spreadsheetbench-59196-yuanbao-web-72149f14/run.json)、[`trace.json`](../runs/自动化/2026-11-29T084042-277Z-spreadsheetbench-59196-yuanbao-web-72149f14/trace.json)、[`yuanbao-web-events.json`](../runs/自动化/2026-11-29T084042-277Z-spreadsheetbench-59196-yuanbao-web-72149f14/yuanbao-web-events.json)。

页面证据：[`after-input-selection.png`](../runs/自动化/2026-11-29T084042-277Z-spreadsheetbench-59196-yuanbao-web-72149f14/ui-evidence/after-input-selection.png)、[`output-card.png`](../runs/自动化/2026-11-29T084042-277Z-spreadsheetbench-59196-yuanbao-web-72149f14/ui-evidence/output-card.png)。

## 后续独立重算与官方单题比较（2026-11-29）

- 使用 Excel 16.0 对原产物副本执行 `CalculateFullRebuild`，另存为 [`59196_output_recalculated.xlsx`](../runs/复核/yuanbao-59196-recalc-01/59196_output_recalculated.xlsx)。原归档产物未改动，SHA-256 仍为 `bed311d0a3f1dc8bb5484448573f241768a8cd58846bdba5b0a241206410e5fd`；重算副本 SHA-256 为 `28a4a4f15aa70a43a723a2dfa2955d6c4f15ac5a3bf2b2ea63108fa4fcf71e83`。Excel 重算后 H3、H4、H5 的公式仍在，计算值分别为 D、A、D。
- 使用官方单题比较器版本 `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2` 比较固定答案与重算副本，结果 `passed`；比较器 SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`，答案 SHA-256 `a0ede515da5570a21ce28af86f0e964ede127fd5cc786ab88f46331077acab06`。完整结果见 [`official-score.json`](../runs/复核/yuanbao-59196-recalc-01/official-score.json)。这是单个测试用例比较，`benchmark_score=null`，不是 SpreadsheetBench benchmark 分数。
- 为观察字段投影增加回归测试：`node --test --test-name-pattern='Yuanbao observations drop adapter-only fields' .\automation开发\adapters\yuanbao-web.test.mjs` 通过（1/1）。完整适配器测试为 5/6；未通过项是既有“reviewed XLSX roundtrip case”冻结映射测试，其当前 case/prompt 哈希与适配器登记值不符，输入哈希一致。没有擅自更新映射。
- `automation开发/adapters/yuanbao-web.mjs` 已把适配器详细观察投影为 Runner 允许字段；本次旧 run 仍保留 `failed`。单元测试验证投影行为，但没有创建新 run 验证完整 Runner 状态闭环。

## 之前的阻塞尝试

- `2026-11-29T082039-856Z-spreadsheetbench-59196-yuanbao-web-ab70fc7f`：确认登录及专家模式，但附件等待超时，未发送提示词。
- `2026-11-29T083304-911Z-spreadsheetbench-59196-yuanbao-web-3668dcac`：附件截图显示上传进度 0%，未发送提示词。
- `2026-11-29T083654-659Z-spreadsheetbench-59196-yuanbao-web-c7f9c1ff`：附件截图显示上传进度 100%，但当时适配器状态判断/观察契约有缺陷，未发送提示词。

此前把本会话对 `F:\test` 的写入权限拒绝解释成“另一个 Edge 进程占用 profile”是错误诊断；该拒绝只能说明当前执行上下文无法写入该目录，不能证明进程锁定。用户桌面会话的后续运行实际打开了页面。没有依据要求结束 Edge 进程。

## 后续

1. 独立重算和官方单题比较已经完成；保留当前单题结论，不外推 benchmark 得分。
2. 若需要验证 Runner 完整状态闭环，使用新的 run_id 做明确标记的复测；不重跑或改写本次旧 run。
3. 另行审查 XLSX roundtrip smoke case 的冻结哈希映射；经复核前不放宽准入。
