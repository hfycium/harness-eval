# 任务

- [x] 检查 Git 状态并阅读 AGENTS.md、评测流程与协作规范、协调状态、Harness 方向、待办清单、评分裁定、主对话交接、周报与两份评测 Skill。
- [x] 盘点项目已有题库与历史研究成果，分类为复用/补证/Baseline/机制案例/优先准备/改编/排除/不投入。
- [x] 核验 TraceTrial 官方来源、论文、固定版本与上游 HEAD 差异，实测 95 题、7 维度、40 节点。
- [x] 从 95 题实际 task.yaml / isolation.yaml / verifier 抽取全量字段，逐题给出测量目标、可行性与推荐。
- [x] 核验 E6/E8/L6/C4/G2 官方定义与现有准备材料最新状态，另发现 V1/E7/T6/L4/O2/G4/C6/E3 高价值题。
- [x] 并行调研其他 Benchmark 与前沿 Harness 评测研究，记录筛选结论、数据冲突与 unknown。
- [x] 建立 130 条候选库（TT 95 / EX 10 / OB 13 / CE 12）及 schema、CSV、全量盘点与能力映射矩阵。
- [x] 编写并运行只读校验器，ID 唯一、字段完整、枚举合法、来源可追溯、数量一致、JSON/CSV 一致、95 题覆盖均通过。
- [x] 建立十项选题标准、P0/P1/P2/Baseline/Excluded 与准入状态分离规则、十维度覆盖矩阵与缺口分析。
- [x] 完成 12 项自主机制实验设计和 10 道 P0 题的 15 项准备要素，分析 A/B/C/D 四类执行路径。
- [x] 输出推荐清单与 A/B/C 三套方案，推荐方案 B，列出需主对话裁决事项。
- [x] `openspec validate harness-benchmark-selection-20261215 --strict` 通过。
- [ ] 主对话验收；运行授权、E6 独立盲审人员与 Codex/DSH 实际模型身份尚未裁决。
