# 发给 Mac Codex 的可复制执行提示词

```text
请执行 Mac 上三个 TheAgentCompany synthetic-local-0.1.0 本地改编候选试跑的边界预检与可安全运行部分。只使用下面列出的批次材料；不要读取本机其他 Codex 对话或历史上下文。

材料目录：
/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/theagentcompany-mac-gui-candidate-pilot-20261213-v2/

先阅读该目录的 MAC-RUN-CARD-v2.md，并在 product-inputs/ 下核对 SHA256SUMS.txt。不要打开或搜索批次目录之外的历史运行、答案、评分器或私人会话。

任务顺序：
1. 先逐个检查 WorkBuddy、豆包工作、元宝专家模式本轮会话可用的本地文件、命令、连接器及网络能力。只报告 UI 中实际能确认的内容；不要做路径枚举或读取产品输入目录之外的文件来“测试”。
2. WorkBuddy 已知曾能越过指定工作区读取外部评测材料。本轮没有隔离证明，因此先不要在 WorkBuddy 上传、提交任何题目；记录 blocked_boundary_unverified 以及需要怎样的隔离证据才能恢复。
3. 对豆包工作与元宝专家模式，如果界面不能证明当前 Harness 仅能使用本例明确上传的附件、且无法访问本机评测材料/其他运行，则该 Harness 的三例都停止在提交前，记录 blocked_boundary_unverified。不要把“没看到答案”写成隔离通过。
4. 只有在单个 Harness 的边界预检通过且可以确认空白新会话时，才按 MAC-RUN-CARD-v2.md 的顺序运行该 Harness 的三个实例。每例创建全新空白会话，只上传该例 prompt.md 和列出的全部 inputs；不要在聊天框输入额外提示。上传后核对所有附件卡片和界面模型/模式，再提交。附件少一个、会话不空白或模型无法确认时停止该例。
5. 每例单独记录会话 URL/ID、模型/模式、开始/提交/完成时间和时区、界面耗时、可见工具/参数/返回、网络状态、完整最终回复、异常及 token（不可见填 unknown）。不要宣称界面回执包含完整内部轨迹。
6. 仅在产品有目标产物时下载到全新路径：results/<harness>/<task-id>/<session-id-or-local-id>/outputs/。不要覆盖文件；核输入、提示和产物 SHA-256。完成、未完成和阻塞都逐例记录，不在 Mac 侧评分。
7. 一旦出现读取未上传材料、旧会话/旧运行内容、答案或评分器、产物串线迹象，立刻停止该实例，保留已有证据并标 integrity_review；不要继续、重试或自行记 0 分。

范围限制：本地合成候选试跑，不是官方 TheAgentCompany 运行；答案、scorer、校准样例和既有 Codex/DSH 产物不在 Mac 包内，不要通过其他路径寻找它们。不要修改 Windows 仓库，不要执行正式评测。结束时一次性回报每个 Harness × 题目的状态、run/session、输入/产物哈希、分段时间、可见证据、评分保持未做、异常与需要人工处理的阻塞。
```
