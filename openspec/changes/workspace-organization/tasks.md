## 盘点与规范

- [x] 核对主要入口及自动化代表性 README 的冲突、过期描述与并行修改状态；嵌套说明未逐字审阅，范围见 docs/2026-12-07-仓库目录与路径依赖盘点.md。
- [x] 建立初版目录地图与路径依赖盘点；待核实项保留。
- [x] 建立 OpenSpec proposal、design、spec 和任务清单。

## 入口与规则

- [x] 更新根 README，提供人读入口与目录地图。
- [x] 新增根 AGENTS.md，明确阅读顺序、归档、证据与周报规则。
- [x] 补充 cases、runs、openspec 的目录说明；保留既有 docs、reports、automation 说明。
- [x] 修正已发现的本周计划入口、SQL 索引及总览表述；后续继续核对其他目录说明。
- [x] 检查首轮新建和修改的导航链接目标存在。

## 后续

- [x] 核查首轮列出的用途待核实目录和代表性依赖；因外部调用及并行状态未知，暂保留原位置，详情见目录盘点。
- [x] 评估本轮迁移候选及引用：未发现值得立即移动且能确认无依赖的文件，决定保留原路径；未来迁移先列文件、目标、引用和自动化依赖并复核链接。
- [x] 评估 Wiki 或网页展示：当前沿用 Markdown 单一内容源；等档案更完整且需要筛选时再单独设计。依据见 docs/2026-12-07-仓库目录与路径依赖盘点.md。
- [x] 增加周报规则与题目到逐例证据链的验收场景；核对根规则、报告目录规则及 493-18 总表的本地链接。
- [x] 对 493-18 五款 15 例核对运行编号、评分、产物可读性与哈希及过程文件存在；范围与过程完整性限制见 runs/review/2026-12-07-493-18证据链核对.md。

## 2026-12-15 execution baseline
- [x] Add machine-readable execution environment baseline schema and record, fingerprinting the E7 Codex version override and shared DSH version without embedding credentials.
- [x] Recover the exact historical DSH launcher/credential-loader from the verified workstation source path; deploy a corrected copy to a new version directory via manifest-verified transfer; preserve the old checkout and source.
- [x] Run remote Node syntax check, DSH tri-state non-model tests, transfer-manifest verification, and network-disabled DSH version probe; do not start a model or product task.
- [x] Synchronize D10-D12 review gates in the SOP, Skills, work-item checker and attribution review spec; the official-human exception is explicit and credential-safe.
