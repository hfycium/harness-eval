# 上周导师要求与本周整改映射

[专题](15-trace-scoring-validity.md) · [上周周报](../../../reports/weekly/2026-12-13.md) · [整改追踪表](../../../runs/review/teacher-remediation-20261218/remediation-tracker.csv)

按 12 月 18 日追踪表九行及本次任务说明归纳。未取得完整逐字评语，表中包含团队拆解出的整改动作，不作为导师逐字引文。状态截至 12 月 19 日，以可见交付为准。

|要求或整改项|已有整改和本周证据|目前状态及剩余验收|
|---|---|---|
|1 冻结双评分|493-18 保留官方 11/15 与项目事后 14/15，规则登记时间晚于运行。[口径记录](../../../runs/review/teacher-remediation-20261218/scoring-and-sensitivity.md)。本专题亦将 V1 路径投影与原分分列|版本和口径已登记。项目事后口径不得冒充原始官方成绩|
|2 检查评分敏感性|已有[六种情景](../../../runs/review/teacher-remediation-20261218/sensitivity.csv)和复算脚本。本周进一步识别 E7 命令敏感性、L6 事件过滤、V1 前缀差异及 CE 两个互逆向量|已有分项和局部对照。未完成的整题反事实见[对照表](15-trace-scoring-validity-matrix.md)|
|3 独立判断题意|493-18 已准备分阶段材料及[盲审清单](../../../runs/review/teacher-remediation-20261218/review-execution-checklist.md)。本专题另给匿名行为、冻结规则、诊断三阶段建议|待真人执行和签署。既有[AI 复核](../../../reports/analysis/2026-12-harness-comparison/独立证据复核.md)与自动对照均不计人审|
|4 交代豆包污染证据链|[既有调查](../../../runs/review/teacher-remediation-20261218/doubao-contamination.md)关联旧摘要读取、产物及提交顺序。项目层处理与官方比较器分别记录|证据链已整理，工具调用缺精确时钟，适用规则及独立裁决待办|
|5 界定原件有效性|[原件规则](../../../runs/review/teacher-remediation-20261218/artifact-validity.md)区分元宝原件解析阻塞和修复副本。V1 原路径与投影沿用同一原则|规则已写，统一系统接入仍待核验|
|6 五款同题同批实测|[执行交接](../../../runs/review/teacher-remediation-20261218/worker1-handoff.md)要求独立新身份及原件。本周 CE 有两款跨批复用的探索对照|未完成。五款必须在同一冻结任务下有新运行、产物摘要及分项，历史 SQLite 或本次四格不能替代|
|7 统一报告入口|已有[整改包入口](../../../runs/review/teacher-remediation-20261218/README.md)和[综合分析目录](../../../reports/analysis/2026-12-harness-comparison/README.md)。本专题在研究方法论集中链接七份材料|专题已接入方法论。综合报告最终收录与发布状态未核实|
|8 周报及答辩|提供[可直接引用的正文](15-trace-scoring-validity-weekly.md)、[答辩题和依据](15-trace-scoring-validity-defense.md)及[结论强度](15-trace-scoring-validity-strength.md)|本专题已交付，未代替团队发布正式周报|
|9 七维覆盖与运行核账|[历史协调记录](../../../runs/review/teacher-remediation-20261218/e7-l6-reconciliation.md)确认旧 pilot。对照[旧覆盖表](../../../runs/review/teacher-remediation-20261218/capability-coverage.md)补充 E7 DSH、V1 两款及 CE 后续四格|已按身份和阶段更正本专题口径，原表不改。H1、H6、H7 仍缺本组的独立强测量|

**工程进度补记。** [工作站复核](../../../runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219.md)记录两款镜像各 8/8 合成检查和独立 V1 副本预检。十份历史适配器未接入新检查，保持冻结。该项不增加产品样本。

**优先闭环。** 先由独立复核人锁定题意与争议项，工程侧在已完成两款镜像 S4 的基础上逐个核对新入口和真实工具进程，再以相同冻结合同完成五款同批采样。三项进展分别登记，避免把材料就绪当成实验完成。
