# Tasks

> 状态：`proposal`（未实施）。勾选状态表示「该任务是否已做」，当前只有调研类任务完成。

## 调研（已完成，证据在本次准备报告）

- [x] 盘点 493-18 的冻结输入、提示版本、比较器 revision/哈希、五款 15 例产物与 run_id。
- [x] 复核 15 份产物的现算 SHA-256 与评分记录一致（15/15）。
- [x] 统计 493-18 全部工作簿（3 答案 + 3 输入 + 15 产物）公式数，结果为 0，作为「L3 不适用」的依据。
- [x] 检索「五件入口」在仓库与上级课程目录中的字面与近义用法，确认无唯一定义，登记三种「入口」用法。
- [x] 建立并实测 493-18 复核包（manifest 覆盖 39 个文件、`-VerifyOnly` 与 `-Compare` 均返回 0、失败分支返回 1/2）。

## 规范正文（待用户确认后实施）

- [ ] 在 `docs/归因与独立复核规范.md` 增补「复算的三层定义」与 `recompute_level` 字段，明确 L1/L2/L3 各自能证明与不能证明什么。
- [ ] 在同一文件规定：无公式题目必须申报 `recompute_level=not_applicable` 并给出公式计数依据。
- [ ] 在 `docs/评测流程与协作规范.md` 增补「入口」术语表（产品接入入口 / 入口类型 / 入口验收），并要求引用他人原话时先确认所指。
- [ ] 在 `docs/templates/` 下新增复核包结构与填写说明（README/manifest/expected-results/review-form/reproduce 的必备字段）。

## 工具与校验（待实施）

- [ ] 提供通用的 `manifest` 校验命令（可直接复用 493-18 包内的 `reproduce_scores.py --verify-only` 逻辑），要求覆盖包内 100% 文件。
- [ ] 规定复现脚本的最小接口：`-VerifyOnly`、默认（不读预期结果）、`-Compare` 三种模式与 0/1/2/3 退出码语义。
- [ ] 规定失败留证格式：环境、命令、原始 stderr、结论口径（不得写「通过」）。

## 实例落地

- [ ] 以 493-18 复核包作为第一个符合模板的实例，待真人复核后补 `review-form.md`（**不得由准备者代填**）。
- [ ] 真人复核完成后，按 `docs/schemas/attribution-review.schema.json` 的 `reviews[]` 记录一条 `reviewer_type=human` 的复核，并注明 `blind_status`。
- [ ] 更新 `docs/评测协调状态.md` 与相关题目档案的 `review_status`（当前应为 `human_review_pending`）。

## 验收

- [ ] `openspec validate independent-human-review-kit --strict`（若本机具备 openspec CLI；不具备时记录命令与实际错误，不声称已校验）。
- [ ] 抽查一份复核包：manifest 覆盖无遗漏、`-VerifyOnly` 返回 0、默认模式不读 `expected-results.json`。
- [ ] 确认全仓无任何「已由真人复核」的表述与事实不符。
