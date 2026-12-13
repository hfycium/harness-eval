# Mac 豆包候选题包（非计分探索）

日期：2026-12-10。该包供 Mac 上的 Codex Computer Use 操作豆包工作客户端，做候选题文件交付探索；不是正式评测，不要在 Mac 侧评分。

## 本包内容

共 3 道 SpreadsheetBench 候选题，每题 tc1–tc3。每例只含 `input.xlsx` 和要作为附件上传的 `prompt.md`。逐文件 SHA-256 和大小在 `manifest.json`。

| 题目 | 评测侧已有校准证据 | 本轮注意事项 |
|---|---|---|
| 269-43 | Codex 候选试跑官方单例 3/3 通过；题级正式准入尚未决定。 | 按每例 prompt 和输入运行，不发送代码解释或额外文字。 |
| 469-9 | Codex 候选试跑官方单例 3/3 通过；题级正式准入尚未决定。 | 按每例 prompt 和输入运行，不发送代码解释或额外文字。 |
| 565-19 | 修订提示 Codex 候选试跑官方单例 3/3 通过；正式准入尚未决定。 | 提示把“含 John 的组”明确为 B 列任意单元格出现 John 的组；该语义仍需人工审阅。本轮只做探索。 |

所有评分结论只代表此前 Codex 的单例候选试跑，不代表豆包成绩或正式跨产品结果。本包不含答案、评分器、参考产物、历史产物或凭据。每个产品会话只使用当前实例的两个附件，不能查看评测侧答案和历史结果。

## Mac 收件和结果目录

建议将本目录整体放到：

`~/HarnessEval-Manual-Candidates-20261210/doubao-candidate-batch-20261210/`

输出另存到：

`~/HarnessEval-Manual-Candidates-20261210/doubao-candidate-batch-20261210/outputs/<task-id>/tc<n>/`

不要覆盖已有文件。运行结束后记录每个产物的 SHA-256 和实际保存位置。

## 允许报告的状态

`submitted_and_artifact_returned`、`submitted_no_artifact`、`not_submitted_attachment_issue`、`blocked_before_submission`。仅记录界面可见事实、模型标签、界面时间和耗时；不可见的结束时间、服务端模型身份、token、产品内部轨迹写 `unknown`。附件缺失或界面状态不确定时不要发送，先记录并停止该例。
