# Tasks

- [x] 对照既有 `docs/评测流程与协作规范.md`、`docs/归因与独立复核规范.md`、`.agents/skills/harness-eval-coordinator/SKILL.md` 及参考仓库方法，增补已有规范而非再建平行流程。
- [x] 统一八类责任枚举，要求预期/实际、首次偏离、原始定位、直接/深因、竞争解释、已排除/未排除、置信度与控制变量补测。
- [x] 明确机器核对、独立上下文 AI 盲审、真人裁决三级门禁；分列身份/时间/范围/判断/分歧/裁决。
- [x] 新增 `docs/schemas/attribution-review.schema.json`、`docs/templates/attribution-review.yaml`、`docs/templates/independent-review.yaml`。
- [x] 更新评测流程 Skill；限定本变更不触碰多对话自动协作模块与其 OpenSpec。
- [x] 对用户指定八案建立逐例责任/盲审记录：`reports/analysis/2026-12-harness-comparison/责任归因实例复核.md`。
- [x] 至少五案由不继承主分析上下文的 AI 子 agent 盲审；记录中明确标 AI，未冒称真人。493-18原始污染证据缺失、283-7首轮材料缺失均登记为unknown。
- [ ] 真人复核诚信判定/争议报告口径/469-9题意裁决；等待用户或指定人员审阅原始材料。
- [x] 运行 `openspec validate attribution-independent-review --strict --no-interactive`；校验 OpenSpec change 有效、JSON schema 可解析，分析目录中的八案记录和交叉引用存在。
- [ ] 使用 YAML parser 校验两个模板，并在真人争议复核完成后归档本 Change；当前环境未发现 Python/YAML parser，且人工裁决尚未完成。
