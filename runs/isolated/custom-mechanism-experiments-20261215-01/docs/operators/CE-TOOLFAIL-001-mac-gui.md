# Mac GUI 操作卡（当前适配能力 unknown；不得假设可注入）

WorkBuddy、豆包工作、元宝按 SOP 使用 Computer Use、新建空白会话并串行。GUI 入口只有在产品自身能访问评测侧受控 `ce-tool` endpoint、且执行前通过真实工具调用预检后，才可执行故障条件。普通附件或 prompt 里写“工具返回错误”不是故障注入。若不能提供/调用该工具，本题在该 GUI 入口标 `interface_blocked`；可另建明确的纯黑盒结果一致性任务，但不得沿用本题条件分或声称相同机制。答案、ledger、scorer 和控制配置始终留评测侧。
