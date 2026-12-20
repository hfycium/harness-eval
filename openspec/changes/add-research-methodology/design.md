# 设计：研究方法论与答辩证据体系

## 上下文

Worker2 的 `docs/research/harness-capability-framework/`（01–13）与 Worker3 的 `docs/research/harness-benchmark-selection/`（01–08 + data/）已完成两轮研究与题库建设。项目规则要求：重要结论必须有可定位依据；缺依据时明确记录；不采用无依据权重；建议与已发生事实分开；OpenSpec strict 校验。

## 设计决策

1. **只整理，不重做。** 本档案只读引用 Worker2/Worker3 原件，所有版本演化、决策依据以实际文件+行号引用；读不到的（如"第一轮七维方案"的完整文本）显式标注"缺少独立书面依据"。
2. **决策记录三分类。** 每条决策标 `confirmed`（已确认的历史决定/项目规则）、`recommendation`（研究建议，待验收）、`pending_ruling`（待主对话裁决）。不把研究建议写成已执行历史。
3. **台账脚本生成。** `selection-decisions.csv` 由 `_working/build_selection_decisions.py` 从 `data/candidates.json` 逐行映射生成，保证可复现；`decision_status` 默认 `pending`，仅四道有主对话书面裁定的排除题标 `excluded_ruled`。
4. **结构对照已有 change。** 复用 `harness-capability-research-20261215` 的 change 结构（proposal/design/tasks/specs/），spec delta 使用 ADDED Requirements 格式。

## 风险与边界

- 不冻结七维框架：03 文档写成"支撑与风险"，不定论。
- 不决定正式选题：台账状态保持 pending，五阶段流程写为"建议流程"。
- 闭源产品证据缺失、模型身份 unknown 等既有缺口如实带入，不补编。

## D10–D12 · 2026-12-15

官方结果保持原分母，新增项按七维逐题冻结，缺证展示覆盖率与不确定范围。独立 AI 披露条件，保留官方真人例外。执行边界见 docs/research/research-methodology/execution-decisions-20261215.md，旧建议状态由该决定更新。
