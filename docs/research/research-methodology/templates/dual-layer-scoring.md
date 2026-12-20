# 双层评分模板

复制以下四栏，每题每 run 填写。共同与专项分表，按[评分方法](../13-scoring-methodology.md)汇总。

1. 官方/原始任务：题目、产品、run、状态、评分器位置与版本、原始结果引用、得分/原分母、官方评审条件完成情况。
2. Harness 机制：范围、官方覆盖 ID、复用/新增差异、校准与冻结引用。每项复制下表一行，unknown 的 score 留空。附适用清单、S/D、D/A、项数覆盖率及缺证范围。
3. 效率与稳定性：耗时、调用、重复、成功次数/尝试数、离散程度。
4. 异常归因与证据等级：首个偏差、竞争解释、E0–E6、证据位置、复核身份与独立性。

| experiment_id | mechanism_id | capability_dimension | criterion_id | criterion_description | measurement_method | required_evidence | applicability | pass_condition | fail_condition | unknown_condition | score | max_score | evidence_reference | attribution | confidence | rubric_version |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
|   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |   |

[完整合成示例](tool-failure-example.md)
