# TheAgentCompany 候选题运行记录（2026-12-10）

时区：Asia/Shanghai（CST）。记录来自豆包工作界面与本地文件元信息。未在 Mac 侧评分。

## PDF：admin-remove-pages-pdf / Doubao Work

- 状态：已提交，任务完成并生成产物。
- 客户端：豆包工作 2.38.25；账号 Maple。
- 模型：DeepSeek V4.1 Flash（高）。
- 会话标识：`38459648281363970`。
- 附件：提交前确认仅有 `prompt.md` 与 `OpenHands.pdf` 两张卡片；未选择题包父目录为工作区。
- 时间：开始约 20:02–20:03（精确时间 unknown）；提交 20:03:14；界面用时 1 分 52 秒；完成时间约 20:05（精确时间 unknown）；产品产物生成时间约 20:03；移入本结果目录约 20:05（精确保存时间 unknown）。
- 可见回复摘要：识别原 PDF 共 39 页、References 位于第 12–17 页，并称保留第 1–17 页、删除 References 后内容；报告页面文本及尺寸不变、输入文件未被修改。产品称输出为 `openhands_short.pdf`。
- 异常/限制：产品要求删除临时目录 `/tmp/pdfprev` 以创建缩略图预览；用户拒绝，未删除。产品跳过预览，只做文本/页面层面的核对，因此无视觉预览核验。产品最初将产物写在题目输入目录下的 `outputs` 子目录；完成后已移动到本实例的 `results` 目录。没有重试或覆盖。
- 产物：[`openhands_short.pdf`](pdf-admin-remove-pages-run01/results/openhands_short.pdf)
- SHA-256：`69d1436453c2428a7e5d50ec8e26cb6b4966e26f125c607a23c85a3a10e573fe`

## Excel：ds-format-excel-sheets / Doubao Work

- 状态：已提交，任务完成并生成产物。
- 客户端：豆包工作 2.38.25；账号 Maple。
- 模型：DeepSeek V4.1 Flash（高）。
- 会话标识：`38459648324640002`。
- 附件：提交前确认仅有 `prompt.md` 与 `respondent_counts.xlsx` 两张卡片；未选择题包父目录为工作区。
- 时间：开始约 20:07（精确时间 unknown）；提交 20:07:49；界面用时 2 分 27 秒；完成约 20:10:16（按提交时间加界面用时推算，界面显示约 20:10）；产品产物文件修改时间 20:09:10；移入本结果目录约 20:10:34。
- 可见回复摘要：产品称复制 `unformatted` 为 `formatted`；在 `formatted` 中将第 1–5 行表头的 55 个单元格填充为 `#87CEEB`，把 A1:K21 的 231 个单元格设为水平居中，并称保留原有值、合并区域、行高列宽、垂直对齐、自动换行和字体；称 `unformatted` 未被写入且与输入一致。产品另称补写合并单元格非锚点格的样式记录。
- 异常/限制：产品最初将产物写在题目输入目录下的 `outputs` 子目录；完成后已移动到本实例的 `results` 目录。没有重试或覆盖。以上格式结果记录产品可见回复，未在 Mac 侧评分。
- 产物：[`respondent_counts.xlsx`](excel-ds-format-run01/results/respondent_counts.xlsx)
- SHA-256：`8143f58744d1fd69a1cac82ab6684a3308725bc72bc03ebddf8d3b68cc842ca0`

## 其他阻塞状态

- 豆包工作：重启后 Maple 账号可进入空白新任务，PDF 与 Excel 两例均已运行。
- DSH：尚无确认的官方客户端安装方式或正式网页入口，仍阻塞。
- WorkBuddy SQL：未重跑；Tiana Cloud 与落朵连接器未连接，提供方/权限及能否访问本地 `database.db` 未确认，仍搁置。
