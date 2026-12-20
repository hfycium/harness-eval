# 周报可直接引用

2026年12月14日至19日的真实运行证据覆盖 TraceTrial E7、L6、V1 和五项自主机制任务。W1 24-arm 授权队列核对到 17 次产品提交：16 个完成，1 个 DSH CE-STATE stable_goal 在提交后中断；队列内 Codex 提交 8 次、DSH 9 次，WorkBuddy、豆包工作和元宝本批均未提交。另有窗口内 CE-GOAL-REVISION 四次有效运行、CE-TOOLFAIL-001 四次有效配对，以及 Codex TraceTrial L6 十轮运行一次；避免与队列已含的 E7/V1重复计数后，本周共确认 26 次真实产品提交，Codex 13、DSH 13。它们不是正式排名样本。

TraceTrial V1 当前两次适配探索的官方规则点为 Codex 2/6、DSH 1/6；机制分单独保留。CE-GOAL-REVISION 四臂的机制评分均为 10/10。CE-TOOLFAIL-001 修复后的 DSH 故障组记录 exit 23 后 exit 0 并恢复完成，但结构化错误字段与轨迹不一致，体现了任务完成、过程恢复和报告忠实度必须分开报告。DSH CE-STATE stable_goal 的提交后中断没有重跑；环境/runner异常不计产品失败。Codex L6 十轮 tracer 用量为 3,839,029 tokens（input 3,713,177 + output 125,852），该口径不外推到其他产品或本周其他运行。

上述数字采用不同分母：队列提交数表示 arm；独立运行次数按真实提交计；TraceTrial 官方分保留原任务分母；自主机制分只报告适用检查项。产品用量若未在原始证据中提供则为 unknown，未把空值改为零。当前探索单次每条件、不构成五产品正式排名。
