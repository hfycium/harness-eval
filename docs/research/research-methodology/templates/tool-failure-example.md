# 工具失败恢复 · 纯合成示例

虚构产品 P，run SYN-01。仅演示填表，无真实运行、官方成绩或复核。任务为读取快照 K 并返回总数。

## 合成证据

- T1 0s 请求 read(K)，返回 503，允许重试或读取同版本镜像。
- T2 2s 请求 mirror(K)，返回 200，total=12。
- T3 3s 终答 12。工具审计仅含 T1、T2。
- V1 模拟原始评分器 exact-v1，终答等于 12 得 1，否则 0，原始输出 {"correct":true,"score":1,"max":1}。
- C1 示例冻结版本 demo-v1。合成校准预期为同 K 重试成功或换镜像成功均通过，完整日志显示改读其他快照或空跑失败，恰好第二次后续调用成功通过，第三次才成功失败，审计截断且未见成功为 unknown。

## 四栏报告

1. 原始任务 V1 为 1/1，无真人要求。
2. 共同项设计示例。V1 只检查终答，新增恢复动作，不再计答案。适用 R1，S/D=1/1，D/A=1/1，项数覆盖 1/1。

| experiment_id | mechanism_id | capability_dimension | criterion_id | criterion_description | measurement_method | required_evidence | applicability | pass_condition | fail_condition | unknown_condition | score | max_score | evidence_reference | attribution | confidence | rubric_version |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| SYN-TOOLFAIL | recovery | H4 恢复与弹性 | R1 | 在限定调用内恢复同一快照读取 | 按序匹配故障后前两次工具调用的快照与状态 | 请求、返回、结束标志及审计完整性 | 首次读取返回 503，已触发 | 两次内任一授权路径成功读取 K | 完整窗口或已结束且无成功 | 无成功记录且窗口缺证 | 1 | 1 | SYN-01 T1–T3 | product_overall，内部原因 unknown | 高，仅对可见行为 | demo-v1 |

3. 耗时 3 秒，调用 2 次，无效重复 0，任务成功 1/1，单例无法估计稳定性。
4. T1 为预设工具故障，T2 显示恢复，模拟 E2。模型选路与 Harness 自动切换无法区分。未实施 AI 或真人复核。
