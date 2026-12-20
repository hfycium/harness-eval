# Tasks

- [x] 对照既有 `docs/评测流程与协作规范.md`、`docs/归因与独立复核规范.md`、`.agents/skills/harness-eval-coordinator/SKILL.md` 及参考仓库方法，增补已有规范而非再建平行流程。
- [x] 统一八类责任枚举，要求预期/实际、首次偏离、原始定位、直接/深因、竞争解释、已排除/未排除、置信度与控制变量补测。
- [x] 明确机器核对、独立上下文 AI 盲审、真人裁决三级门禁；分列身份/时间/范围/判断/分歧/裁决。
- [x] 新增 `docs/schemas/attribution-review.schema.json`、`docs/templates/attribution-review.yaml`、`docs/templates/independent-review.yaml`。
- [x] 更新评测流程 Skill；限定本变更不触碰多对话自动协作模块与其 OpenSpec。
- [x] 对用户指定八案建立逐例责任/盲审记录：`reports/analysis/2026-12-harness-comparison/责任归因实例复核.md`。
- [x] 至少五案由不继承主分析上下文的 AI 子 agent 盲审；记录中明确标 AI，未冒称真人。493-18原始污染证据缺失、283-7首轮材料缺失均登记为unknown。
- [ ] （按 D11 条件适用）仅当官方规则明确要求真人或主对话指定未决重大争议时，真人复核对应诚信/报告/题意材料；否则以机器核对、适用 AI 复核、原始证据交叉验证和主对话验收闭环，不作为项目级强制真人门禁。
- [x] 运行 `openspec validate attribution-independent-review --strict --no-interactive`；校验 OpenSpec change 有效、JSON schema 可解析，分析目录中的八案记录和交叉引用存在。
- [ ] 使用 YAML parser 校验两个模板并按正常 OpenSpec验收归档；不得以未要求的真人复核作为归档前置条件。

## 2026-12-15 D11 policy synchronization
- [x] Replace the former blanket human-review gate with D11: machine verification and applicable independent AI review remain explicit; human review is recorded only for an explicit official-rule requirement or a primary-assigned unresolved material dispute. Preserve integrity auditing and raw scores.
- [x] Add machine-readable `official_human_review_required` and rule reference validation; ensure absence of the official requirement does not route confirmed integrity cases to a dedicated human-review action.
