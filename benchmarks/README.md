# 公开基准适配目录

`catalog.json` 是候选阶段的统一索引，包含来源、任务和评分类型、本仓库已有 case/scorer、静态状态、运行状态和下一步核验事项。它盘点了 TheAgentCompany、Terminal-Bench、Tool-Bench、AgentDojo、τ²-bench、STATE-Bench、LongMemEval、AgentRetry、SWE-bench Verified、OSWorld、GAIA、WorkArena，以及已有的 SpreadsheetBench 与 TraceTrial-Bench E8 改编题。

`local_status` 记录本地静态适配阶段，`runtime_status` 单独记录有无产品任务运行。`candidate_only` 表示尚未固定上游版本，不是已适配；`task_run` 只表示至少存在该基准/题目的历史任务运行，不表示所有产品都跑过、评分已验证或结果可比较。

候选确定并固定 release/commit 后，为每个版本创建不可变目录：

```text
benchmarks/<benchmark_id>/<version>/
  README.md
  benchmark.json
  inventory.json
  tasks/<task_id>.json
```

没有被选中的候选保持在目录索引，不复制其完整数据集。原始公开题输入、隐藏答案、官方评分和 Harness 工作区的隔离方式按[目录规范](../docs/benchmark-adaptation-standard.md)处理。静态登记、产品准入、实际运行、官方得分和本地补充评分分别记录。
