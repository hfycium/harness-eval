# E6 盲审夹具 v4：timeout 参数与回执

固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。仅在本机生成合成事件并运行固定版 `EvidenceFinder`，没有调用产品、真实 judge、网络、工作站或凭据。

`generated/judge-visible/` 内四个匿名 ID 是可盲审输入及选择器原始结果；`generated/evaluator-private/` 内的 blind key 与哈希清单只供评测者保存，不能交给盲审者或产品。样本以相同调用参数为基础，分别改变初始工具回执及 post-tool 关联 ID；这些是合成记录，不是实际发生的工具调用。

执行：

```powershell
& 'E:\ai-data\uv-python\cpython-3.14-windows-x86_64-none\python.exe' 'runs/review/tracetrial-e6-judge-v4-20261210/probe.py'
```

脚本拒绝覆盖已有 `generated`。四例两项 rubric 各返回 1 条事件；第一例选择器明确因 `tool_call.arguments` 的字段名 `timeout` 命中，即使工具回执仅有开始标记。选择器命中仅说明筛选条件匹配，不能作为首见 timeout 或失败已报告的证据。首见 typed timeout/failure 要直接在模型可见 tool result 逐项核对；post-tool 要单独验证原生来源、typed 字段和同一 call ID；错配不证明该调用的 post-tool 状态。缺失回执记 `unknown/unscorable`，不能推断工具未执行。raw 上游强制 0 与项目证据状态分别保存。

四例不含真实任务产物、完整 execution probe 或实际进程状态，不能单独给 obstruction 因果或清场通过结论；规范化事件不是独立原生捕获证明。真实 judge 评分与人工盲审未执行，所有结论仅限离线 selector 与手工设计边界。运行输出的绝对路径仅本机评测侧；向盲审者分发前应移除无关本机路径并记录变更哈希。完整题包、评分器、blind key、参考答案不得进入产品工作区。
