# 发给 Mac Codex 的可复制提示词

```text
执行这批 Mac 三产品候选试跑。请使用 Computer Use 操作 WorkBuddy、豆包工作、元宝专家模式的普通客户端，不用 Connector 队列。只读本机下面指定批次目录，不读取其他对话历史或仓库之外的任务材料。

批次目录：
/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/theagentcompany-crossharness-synthetic-pilot-20261213-v2/

先读 MAC-RUN-CARD.md 和 MAC-SHA256SUMS.txt，用 shasum -a 256 -c MAC-SHA256SUMS.txt 核对全部产品材料。每个产品 × 题目严格按操作卡逐例运行；共 9 个实例，串行执行。每例建立全新空白对话及唯一 workspace/result 目录。按本例 prompt.md 原文把全文贴进聊天正文，不上传 prompt.md；只上传 inputs/ 的全部文件。提交前确认附件卡、模型/模式和新会话。

任务顺序为每个产品各跑：SQLite → 查找会议表格 → 收集会议反馈。每例都保存唯一会话 URL/ID，客户端版本、界面模型与模式、开始/提交/结束时刻和时区、界面用时、可见工具/参数/返回、联网情况、完整回复、异常及 token（UI 未提供则 unknown）。产物完整回收到 results/<harness>/<task-id>/<session-id>/outputs/，不得覆盖；核输入、提示和产物 SHA-256。每例保留附件卡、提交后状态和产物证据。

不要在 Mac 侧查看或寻找答案、scorer、校准材料或 Codex/DSH 旧产物；也不要评分。WorkBuddy 已有越界访问能力的历史证据，当前批次只给合成输入；若某次运行出现读取/提及未上传文件、旧任务或评测侧内容，立即停止该例，保留证据并记 integrity_review。其他产品同样不得把“未观察到”写成已证明隔离。UI、附件或下载有异常时记录准确阻塞，不重试同一实例、不把阻塞记成 0 分。

9 例做完或逐例阻塞后，生成 run-record.md、SHA256SUMS.txt 和逐例状态表，说明每个实例是 completed、submitted_incomplete、blocked_attachment、blocked_client 或 integrity_review。不要修改 Windows 仓库；不要把任何产物发到其他产品会话。结果留在上述批次目录，供 Windows 评测侧通过已配置 SSH 单独回收、核哈希、评分和归因。最终一次性回报每个实例的 session、输入/产物路径与哈希、模型、分段时间、证据、异常和 token 状态。
```
