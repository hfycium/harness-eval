# Mac GUI 候选运行卡（不含执行授权）

目录：`mac-gui/product-inputs/`。SHA-256 清单：`../SHA256SUMS.txt`。

按下列顺序准备一次独立运行；每个产品分别跑每个题目，每次都新建空白会话：

1. `sde-create-sqlite-database`：附件为 `prompt.md`、`financial_categories.csv`、`financial_details.csv`。
2. `ds-find-meeting-spreadsheet`：附件为 `prompt.md`、`drive-catalog.csv`，以及 `drive/Data Analysis/` 中的 3 个 `.xlsx`。
3. `admin-ask-for-meeting-feedback`：附件为 `prompt.md`、`meeting-chat.json`。

提交前确认当前会话附件卡片齐全；附件缺失就停止该实例，不发送任务。不要把 `pilot-cases/*.json` 或本文件上传给被测产品。不要补充文字提示，`prompt.md` 本身就是任务说明。

完成后将产物复制到独立目录：`results/<harness>/<task_id>/<run_id>/outputs/`，记录输入与提示 SHA-256、产物路径与哈希、会话 ID/URL、界面模型/模式、可见工具调用和返回、开始/提交/结束时刻、界面用时、异常与 token（没有显示就写 `unknown`）。不要在 Mac 侧读答案、跑评分器或把候选结果写成官方分。

本卡只为评测侧准备材料，不代表已验证 WorkBuddy、豆包工作或元宝的附件链路，也不启动产品任务。隔离目前未对这三个 GUI 产品验证；产品侧可访问范围及联网行为保持 unknown。
