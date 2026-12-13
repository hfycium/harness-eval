# 元宝候选批次：评分与异常复核（2026-12-11）

## 结果摘要

- **283-7：官方单例比较 3/3 通过。**每份 JSON 的 `benchmark_score` 均为 `null`；这不是任务级分数。诚信状态为“未验证”，不据此判作弊或清零。
- **565-19：原件官方比较 2/3 通过、1/3 阻塞。**tc1、tc3 通过；tc2 原件因 XLSX `docProps/custom.xml` 中 `vt` 前缀未声明，官方比较器无法解析（`unbound prefix`）。输入、回传哈希已匹配，问题在产物包内部元数据，不是传输损坏。
- 为区分内容评分和交付异常，另制作了**只修复副本**：仅给可选 `custom.xml` 根节点补上标准 `vt` namespace 声明，未改原件。固定官方比较器对修复副本返回 passed。故可报告为“2/3 原件通过；tc2 修复副本比较通过；修复辅助结果 3/3”，不能把原件说成无异常通过。修复脚本、原件和副本均保留。
- 565-19 的非官方 D1:E1 保留检查三例均通过，证据在各 tc 的 `header-local.json`；官方评分区仍按既定 D2:E12。
- **469-9：按已知题意映射歧义排除能力比较，没有运行评分器。**Mac 产物和运行记录保留作原始候选证据，不给通过/失败结论。
- **stock-analysis：已提交但执行端仍显示处理中，无最终回复/产物；未评分、未重跑。**

## 评分条件与证据

- 执行端运行证据：`../mac-yuanbao-pending-matrix-return-20261211-01/run-record.md`
- 回传 SHA 清单：`../mac-yuanbao-pending-matrix-return-20261211-01/SHA256SUMS.txt`
- 回传包：`../mac-yuanbao-pending-matrix-return-20261211-01.tar.gz`
- 9 份回传产物均与执行端清单哈希相符；评分 JSON 的输出哈希与原件一致。
- 官方比较器：`public/spreadsheetbench/evaluation/evaluation.py`，revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。
- 官方比较器调用时将原始产物作为 `--recalculated-output`；没有实际重算工作簿。
- 客户端日志不完整，诚信状态 `not_verified`；界面搜索开关显示关闭，但不足以证明完整无联网/无污染。未发现可见的答案读取证据，因此没有按作弊规则判 0。
- UI 用时与 token 未记录。模式/模型标签以运行记录为准；另保留其“专家模式/Hy4”与运行标签显示“快速回答”的差异。

## 逐例结果

| 题目 | 实例 | 原件官方单例结果 | 说明 |
|---|---:|---|---|
| 283-7 | tc1 | passed | 原件评分 JSON |
| 283-7 | tc2 | passed | 原件评分 JSON |
| 283-7 | tc3 | passed | 原件评分 JSON |
| 565-19 | tc1 | passed | 原件评分 JSON；本地表头保留检查通过 |
| 565-19 | tc2 | blocked | 原件包内可选 XML 元数据格式错误；修复副本 official comparator passed |
| 565-19 | tc3 | passed | 原件评分 JSON；本地表头保留检查通过 |
| 469-9 | tc1-tc3 | excluded | 题意映射有歧义，按准入规则排除，不评分 |

逐实例原件评分 JSON 位于 `283-7/tc*/score.json`、`565-19/tc*/score.json`；tc2 修复副本评分见 `565-19/tc2/repair/repaired-copy-score.json`。原始回传文件均未修改。
