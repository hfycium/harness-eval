# 执行决策交接 · W5-RESEARCH-DECISION-03

依据为 2026-12-15 用户决策摘要。下列批准项取代旧文冲突口径，流程仍由唯一 SOP 维护。

## 已批准

- E7 与 CE-TOOLFAIL-001 优先。工作站与 Mac 独立排期，互不阻塞。E8 只保留历史，不重跑。
- R7 [区分度规范](10-discrimination-evaluation.md)及[准入表](templates/admission-checklist.md)生效（25 项必须，另有 3 项建议）。各题 S4 通过后仅允许限定范围的 Codex 探索性试跑，标 diagnostic_unscored。扩大正式评测须另过 S7，不追认试跑。此处未认定任何题已过关。
- Codex、DSH 用户确认配置均为 DeepSeek V4.1 High。按 run 分列请求和实际生效证据，缺证记 unknown。
- 采用[双层评分](13-scoring-methodology.md)，官方或原始任务、机制、效率与稳定性、异常归因与证据等级四栏独立报告，不合成总分或排名。
- 此前已完成真人独立复核（用户确认）。常规实验优先确定性程序评分、正反例自动校准、独立 AI 复核和关键证据交叉验证。不主动新增真人盲审或两名真人门槛。AI 记录身份、模型版本、是否参与构造、上下文隔离、是否见过初判和独立提交时间。条件不足标明限制，不冒称独立、盲审或真人。官方要求真人时保留原要求，未满足只可另列本地探索评价，官方完整评分未完成。

## D13 · 2026-12-16 跨产品查重

Worker2、Worker3 先按目标 Harness 核对题目版本、条件、组别和计划重复。Codex 已完成不阻止获准的 DSH 对照。运行中或未知不可自动重发。Worker1 同步 SOP、两个 Skill，补齐条件映射与未决状态保护，见[正反例与验收要求](14-run-identity.md)。

## 20261216

### 实施核验与剩余事项

- R6 已核对，见[统计记录](09-selection-stats-reconciliation.md)。D12 授权范围不变。本次未核验具体题目过关情况。
- Worker1 已同步 SOP 第 62、122–124 行、归因规范第 47–59 行、协调 Skill 第 30 行与启动 Skill 第 14 行。现行 SOP 另允许主对话明确指定未决重大争议交真人裁决，须保留来源，不能当作官方要求。
- automation开发/workflow/advance-work-items.mjs 第 235–237 行已取消诚信分支默认人审，第 253–255 行区分 S4 与 S7。运行 node --test automation开发/workflow/advance-work-items.test.mjs，10/10 通过。
- **Worker1 待修**。额外离线合成复现采用上述测试的 item({official_human_review_required:true, official_human_review_ref:"synthetic-rule", review_status:"not_required", dashboard_sync_status:"pending"})，保留 cheating_confirmed=false。validateWorkItem 返回 []，nextAction 在第 294 行返回 sync_result_status_scores_exceptions_and_evidence 并称复核已完成。仅调用判定函数，未同步面板。请校验冲突状态，覆盖普通案例与诚信案例，核对第 299 行验收条件。官方真人要求未满足时保持未完成，允许单列探索结果。
- Worker2、Worker3 的逐题工作仍以实际交付证据为准。

## 2026-12-15 初始交接存档（仓库相对路径，行号为检查时位置）

- Worker1 同步 docs/评测流程与协作规范.md 第 62、121–122 行及 docs/归因与独立复核规范.md「人工复核」。取消项目默认真人门禁，保留诚信证据、争议记录与官方例外。同步 .agents/skills/harness-eval-coordinator/SKILL.md 第 30–32 行和 automation开发/skills/harness-eval-launch/SKILL.md 第 14 行的复核要求与引用。
- Worker1 检查 automation开发/workflow/advance-work-items.mjs 第 204 行 human_integrity_review 强制用户分支、第 256–259 行争议与完成条件及同名 test.mjs。区分证据未决、AI 复核完成与官方真人未满足，回归验证无证据不得清零、不得自动放行。核对 S4/S7 分流。
- Worker2、Worker3 按各自负责题目提交[逐项模板](templates/dual-layer-scoring.md)、校准轨迹、冻结版本、共同与专项观测清单、准入及实际配置证据。示例不代表已运行或正式定分。
