# 设计：候选目录与固定版本登记分层

候选研究阶段使用 `benchmarks/catalog.json` 作为入口，不为未固定上游版本创建伪版本目录。只有固定 release/commit、来源与许可可核查后，才创建 `benchmarks/<benchmark_id>/<version>/benchmark.json`、`inventory.json` 和逐题 `tasks/`。这样仍符合版本不可变的目录规范。

目录项只保存可追溯的上游来源、公开任务/评分形态、本地已有材料、当前静态状态和运行状态。字段未知使用 `null` 或 `unknown`，并通过 `open_questions` 写具体核验事项。条目之间的适配状态分层：

1. `candidate_only`：仅有候选研究；没有固定版本或可运行任务。
2. `source_pinned`：固定来源与版本，并有静态任务索引。
3. `case_prepared`：至少一道题有 Runner 合同及输入来源。
4. `scorer_prepared`：官方评分调用或注明差异的本地评分已接入。
5. `runtime_validated`：指定产品、环境和证据链已实际验证。

`catalog.json` 不宣称所有候选已达到第 2 阶段；它负责指出从现状到下一阶段的缺口。现有 Tool-Bench、TraceTrial E8、SpreadsheetBench 和 TheAgentCompany 链接原有材料，不搬移历史记录。

对需要模型裁判、用户模拟、外部服务、桌面虚拟机、受控数据集或产品专有会话状态的基准，在五款产品接入时保留任务语义和评分限制；如果无法提供等价接口，标记为跨产品不可直接比较并建议转专项，不静默改造题目。
