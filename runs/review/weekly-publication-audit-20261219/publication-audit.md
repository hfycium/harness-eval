# W4/W5 周报公开交付检查与导师预审

核查日：2026-12-19。范围：只读 Git/工作区、周报草稿、周内真实评测汇总和整改包；不修改周报或原始证据，不暂存/提交/推送，不向 Issue 发布。

## 结论

**今天的公开交付风险高，当前周报不可直接按“所有引用均可访问”发布。** 本地 `main` 与查询到的 `origin/main` 都指向 `e360702f4cf73643ad36da99909df5842dc08c70`；工作区有大量本周改动/未跟踪文件。周报草稿和核心支撑材料尚未跟踪，因而当前远端 `main` 不含这些文件。精确暂存建议见下文。`git check-ignore` 对指定文件没有给出排除规则，但退出输出含用户级 ignore 读取权限警告；不能据此宣称全局忽略规则已完全审计。

汇总记录报告 26 次真实产品提交（Codex 13、DSH 13），25 完成、1 次提交后不完整；五款中的 Mac 三产品本周 0 次提交。该汇总将真实提交、预检、历史复用、校准和适配器故障分开，这是可用的周报口径。报告正文整体与摘要基本一致，但存在一个重要术语风险：周报将 E7 Codex 标为“12 月 15 日有效历史探索运行”，又将本周覆盖描述为本周工作；必须始终说明是统计窗口内引用的历史有效运行，不是新增续跑。L6 更明确为“复用发生于窗口内的历史 Codex 运行”，不应说本周新跑。

## Git、远端及公开可达性

| 项目 | 结果 | 证据/限制 |
|---|---|---|
| 仓库/分支 | `F:\大学\大三上\Harness评测-交付`；`main` | `git rev-parse`、`git branch` |
| HEAD/远端 main | 两者均 `e360702f4cf73643ad36da99909df5842dc08c70` | `git log`、`git ls-remote --heads origin main` 成功；本机已有提交与远端 main 一致 |
| 最近提交 | `e360702`（12-13 更新评测记录…），父提交 `ac31269` 等 | `git log -5` |
| 工作区 | 大量 tracked 修改和 untracked 文件/目录 | `git status`；全量输出过长，详单应通过精确路径复核 |
| 权限/ignore | Git 无法读取用户级 `C:\Users\21157\.config\git\ignore`；若干受限运行目录无法遍历 | 受影响路径逐项标 unknown；不是权限/忽略通过 |
| 本地新增周报 | `reports/weekly/2026-12-19-draft.md` 未被 `git ls-files` 返回 | 未跟踪；本次未发现该文件被 `.gitignore` 命中（检查同时有全局 ignore 警告） |
| 周内汇总 | `runs/review/weekly-evaluation-summary-20261219/` 下文件均为本地新增材料 | 当前远端 main 不含；建议公开前筛除脚本/逐臂原始细节，公开摘要及审计索引 |

**远端 GitHub API/HTTP URL 核验未完成。** `git ls-remote` 证明的是远端 ref/commit，不逐项证明网页路径可读、仓库公开可见或链接不会 404。因为核心文件未在该 commit 中，当前以 `blob/main/<path>` 形成的链接会因目标文件缺失而 404；直到文件进入目标分支并有权限访问前，不要把它写成已验证链接。不得用未推送的本地路径伪装 GitHub 链接。

## 周报事实一致性与发布链接

| 周报主张/入口 | 核查结果 | 发布处理 |
|---|---|---|
| 26 次真实提交、25 完成、1 不完整 | 与汇总 README 的统计定义一致；含 16/17 授权队列 arm + 9 次队列外补充提交。避免把 17 写成已完成数 | 保留统计口径脚注，链接汇总 README 与 counts.json |
| Mac 三产品本周零提交 | 与汇总、五产品 CSV 一致 | 正文醒目标注，不称“五款同批运行” |
| CE-GOAL 四次，当前机制 10/10 | 汇总支撑；不是官方 Benchmark 成绩，模型身份有缺口 | 仅称自建机制分/探索性对照 |
| CE-TOOLFAIL-001 正常/瞬时故障 | 汇总及整改材料区分真实 exit 23→0 与适配器故障 exit 78/ReferenceError | 周报保留故障排除说明，勿把适配器故障计为产品失败 |
| E7/L6/V1 官方规则分 | 摘要注明 V1 为适配探索；E7/L6引用官方原始评分文件 | 保留任务原分母，不把 L6 file_change 诊断回写成官方分 |
| 493-18 11/15 vs 14/15 | 整改包确认后者是 12/18 事后语义口径，待真人独立裁判 | 并列展示并标“事后/待独立复核”；不得称正式调整分 |
| 豆包答案污染 | 源记录事件顺序已核；精确 wall-clock 缺失，真人裁决未完成 | 用“证据支持访问相关旧摘要且早于产物”，不要写成独立裁决已确认 |
| 元宝 Excel 原件 | 原件解析阻塞，修复副本仅诊断 | 原件状态、内容分和副本诊断分分列 |
| 15 系列、整改包、汇总目录内链 | 本地相对路径目标多数已存在，但均未跟踪；网页可达性尚无 | 当前草稿中的这些 GitHub URL 若指 main 路径将 404；入库并推送后再逐 URL 复核 |

草稿末尾写明“归档前核实引用是否已提交 main”，这是准确限制。**当前没有一条新材料 GitHub blob 链接可核为远端已存在。** 历史已跟踪链接必须逐项比对远端 commit 文件树后才可标 verified；本轮不伪称全部链接已验。

## 公开范围筛查与文件清单

### 必须提交（公开报告可复现入口，先逐文件审阅）

- `reports/weekly/2026-12-19-draft.md`（修改前需作者最终确认；本轮未修改）。
- `runs/review/weekly-evaluation-summary-20261219/README.md`
- `runs/review/weekly-evaluation-summary-20261219/weekly-copy.md`
- `runs/review/weekly-evaluation-summary-20261219/evidence-index.md`
- `runs/review/weekly-evaluation-summary-20261219/five-product-summary.csv`
- `runs/review/weekly-evaluation-summary-20261219/capability-coverage.csv`
- `runs/review/weekly-evaluation-summary-20261219/counts.json`
- `runs/review/teacher-remediation-20261218/README.md`、`scoring-and-sensitivity.md`、`e7-l6-reconciliation.md`、`artifact-validity.md`、`weekly-and-defense.md`、`remediation-tracker.csv`（文件逐项核对无私密信息后）。
- `docs/research/research-methodology/15-trace-scoring-validity*.md` 七份公开研究材料及其依赖的 05/06/13/14 方法说明；先做内容与引用扫描。

### 建议提交（必要时摘要化后公开）

- `runs/review/weekly-evaluation-summary-20261219/V1-INCREMENTAL-UPDATE.md`。
- `runs/review/teacher-remediation-20261218/capability-coverage.md`、`doubao-contamination.md`（先去除仓库外用户目录绝对路径、会话 ID、敏感文件名；仅保留事件行序、必要哈希和脱敏文件名）。
- `runs/review/teacher-remediation-20261218/reviewer/REVIEWER-INSTRUCTIONS.md` 及盲态包说明；不必把答案、评分器和全部原始产物公开。
- `runs/review/weekly-evaluation-summary-20261219/run-details.csv/json` 仅在逐字段脱敏和 benchmark 授权确认后考虑；含细粒度 run 路径/元数据，默认不公开。

### 不应公开/不应直接暂存

- 任何 `.env`、真实 API 配置/令牌、用户目录下产品轨迹或凭据来源细节。
- `runs/collaboration/tasks/`、`runs/collaboration/results/`：含会话/线程 ID 和任务文本，先做隐私审查，不属于周报证据的默认公开范围。
- `runs/harness-eval-managed/` 中权限拒绝目录及 endpoint private 包；不得递归收录。
- `runs/isolated/**/cases` 中官方 Benchmark 原题、答案、原始任务数据、私有 scorer、hidden evaluator、原始产品 workspace/完整轨迹；仅提交获准的摘要、哈希与公开索引。
- `teacher-remediation-20261218/reviewer/stage-C/` 的官方答案/比较器分发包与 `admin-only/` 映射；不可进入公开 Git。
- 整个 `runs/review/work-items/`、`runs/isolated/`、`runs/review/` 目录批量暂存；只选择清单列出的单文件。
- `reports/邮件/` 邮件草稿及对话/导师身份信息；除非另获公开授权。

### 精确暂存候选（仅建议，不执行）

逐个 add 前检查 `git diff --`、`git check-ignore -v`、文件大小和脱敏；不要用目录通配符：

```text
reports/weekly/2026-12-19-draft.md
runs/review/weekly-evaluation-summary-20261219/README.md
runs/review/weekly-evaluation-summary-20261219/weekly-copy.md
runs/review/weekly-evaluation-summary-20261219/evidence-index.md
runs/review/weekly-evaluation-summary-20261219/five-product-summary.csv
runs/review/weekly-evaluation-summary-20261219/capability-coverage.csv
runs/review/weekly-evaluation-summary-20261219/counts.json
runs/review/teacher-remediation-20261218/README.md
runs/review/teacher-remediation-20261218/scoring-and-sensitivity.md
runs/review/teacher-remediation-20261218/remediation-tracker.csv
runs/review/teacher-remediation-20261218/weekly-and-defense.md
docs/research/research-methodology/15-trace-scoring-validity.md
docs/research/research-methodology/15-trace-scoring-validity-evidence.md
docs/research/research-methodology/15-trace-scoring-validity-matrix.md
docs/research/research-methodology/15-trace-scoring-validity-strength.md
docs/research/research-methodology/15-trace-scoring-validity-remediation.md
docs/research/research-methodology/15-trace-scoring-validity-weekly.md
docs/research/research-methodology/15-trace-scoring-validity-defense.md
```

方法论基础文件与周报引用到的其他路径也必须一并纳入或改为已存在入口；否则新增链接仍会断。报告文件当前没有逐个检查 Windows ACL、超长路径或远端大小限制；无相关证据的条目标 unknown。CSV/JSON/Markdown 普通体积未见异常迹象，但未对所有未跟踪目录做完整 stat/hash。

## Issue #3 导师要求预审

参考：[Week 9 Report Issue #3](https://github.com/hfycium/harness-eval/issues/3)。本表是 AI 预审，不是真人盲审、导师评分或本人答辩。

| 导师要求 | 当前证据与状态 | 预审 |
|---|---|---|
| 1. 493-18 双评分口径冻结 | 官方 11/15 固定 comparator 与事后语义 14/15 并列；冻结日期 12/18 晚于历史运行 | 部分完成。必须把事后、待裁定写入标题/图表，防止 14/15 冒充官方分 |
| 2. 独立盲态题意/布局裁定 | A/B/C 分阶段包已制备，真人尚未执行；文件元数据仍可能泄露身份 | 未完成。只能写“包就绪，待真人执行”，不可称盲态裁定完成 |
| 3. 敏感性分析 | 六种情景、逐例 CSV/JSON 和脚本已备，11/15→14/15/15/15影响展示 | 工程完成、独立解释未闭合。分母不同的总计不能用于排名 |
| 4. 豆包污染来源复核 | 指定轨迹两次旧摘要读取早于产物构建；摘要哈希及源记录已核；工具调用精确时钟未知 | 证据链显著增强；污染是否按规则计零仍待真人独立裁定 |
| 5. 五款新任务同批执行 | 本周 26 次提交仅 Codex/DSH；Mac 三款零提交；V1 两款适配探索 | 未完成。是 C 项和总体对照有效性的最大缺口 |
| 6. 元宝原件异常预定义规则 | 原件解析阻塞/N/A 与修复副本诊断拆分 | 规则已形成；正式流程接入及责任归因仍缺 |
| 7. 独立复核人逐项复算 | 干净目录脚本复算 15/15；外部复核有未逐格项目且真人盲审未启动 | 部分完成。程序可复现不等于独立逐件复核完成 |
| 8. 正式统一综合报告入口 | 整改包 README 和周报/七份专题入口存在；发布状态未核，当前材料未跟踪 | 文档入口已形成但公开入口未完成。今天需确保全部目标进入同一提交并验 URL |

## A–E 模拟预审（相对上周 17/18/23/15/9=82）

以下为**预估**，不是正式评分。假设本周能在截止前提交去敏报告与必要支撑索引，但真人复核和五款同批运行仍未完成。

| 项 | 上周 | 预估区间 | 可支持的增量 | 主要扣分风险 |
|---|---:|---:|---|---|
| A 机制与归因 | 17 | 17–18 | Trace 评分从总分推进到规则函数/事件/包装层；CE 过程错误、恢复、报告忠实度分开 | 小样本、跨批/配置不完全匹配、Mac 零运行；不能推广为稳定产品特性 |
| B 任务与评分 | 18 | 18–19 | 493-18 双口径和敏感性；E7/L6/V1 scorer 缺口以诊断呈现；N/A 规则 | 493-18 语义判据事后冻结；真人盲判未完成；benchmark 官方规则不可擅改 |
| C 覆盖与区分度 | 23 | 21–23 | 8 道题，26 次实际提交，含多机制条件及明确区分度限制 | Mac 0；五款同批实验 0；部分 n=1、L6/V1 对照不全；低区分度矩阵题 |
| D 证据与复现 | 15 | 16–18 | run 原件索引、分臂记录、哈希、机制评分、适配故障隔离、复算路径 | 多数关键材料仍未跟踪/远端不可见；真人逐项复核缺失；模型身份 unknown；公开链接未验 |
| E 报告与答辩 | 9 | 10–12 | 周报草稿和统一证据索引完整，异常/限制较诚实 | 报告引用当前404风险；没有真人复核结果/答辩表现证据；需核正式入口 |
| **合计** | **82** | **82–90** | 最可能增量在 D/E 的可访问性与证据索引 | 区间上沿要求发布成功且证据链抽查通过；若关键附件仍未入库/断链，总分可能仍在 82–85 |

### 严格评审会追问

1. 26 次是否都是本周新运行？答：是统计窗口内独立提交；历史复用另列。E7/L6 中引用历史数据必须防止读者误解成新跑。
2. 16/17 与 25/26 是什么关系？前者是 W1 授权队列快照（17 提交、16 完成），后者是全窗口独立提交计数，叠加 9 个队列外运行。
3. 为什么 V1 低分能说明产品差？不能。是适配探索，包含题包权限/协议和解析问题，结论限于该运行与环境。
4. 14/15 谁批准？是项目事后语义口径、等待真人裁定；官方原始仍 11/15。
5. 能否证明豆包有意作弊？不能。可见旧摘要访问先于产物生成，意图及处罚需独立判定。
6. CE 的 10/10 是官方能力得分吗？不是，自建机制条件分，且小样本探索。
7. 五款覆盖是否等于公平比较？不等于，本周五款真实同批新任务尚未完成。

## 截止前补救优先级

1. **先止住断链**：由报告负责人选定允许公开的单文件清单；检查敏感内容/benchmark 授权，确保周报所引每个目标都在同一个预期分支的候选提交中；发布后逐 URL 返回状态核验。不要先贴 GitHub 链接再补文件。
2. **精简公开证据**：优先发布报告、汇总、证据索引、敏感性摘要、整改追踪；排除原始 Benchmark 输入/答案、private scorer、全量轨迹、未审 run-details 和含 session/user path 的材料。
3. **锁定措辞与分母**：醒目标注真实运行仅 Codex/DSH；Mac 为 0；n=1；V1 是适配探索；E7/L6 历史运行与本周新增区分；官方/事后评分并列。
4. **复核入口**：用公开主报告作为单一入口，并对其相对链接建立清单；GitHub 网页链接在提交进入远端后核验，不可在本地 HEAD 与远端相同但工作区新增的情况下误报可读。
5. 真人 493-18 盲审和五款同批执行若不能在截止前合规完成，明确列为未完成；不得临时以 AI 预审或历史数据替代。

## GitHub 发布后必须核验的 URL

下列路径当前未进入远端 main；发布后分别确认 HTTP/GitHub 页面可读及正确文件名：

- `https://github.com/hfycium/harness-eval/blob/main/reports/weekly/2026-12-19-draft.md`
- `https://github.com/hfycium/harness-eval/tree/main/runs/review/weekly-evaluation-summary-20261219`
- `https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-evaluation-summary-20261219/README.md`
- `https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-evaluation-summary-20261219/evidence-index.md`
- `https://github.com/hfycium/harness-eval/blob/main/runs/review/weekly-evaluation-summary-20261219/counts.json`
- `https://github.com/hfycium/harness-eval/blob/main/runs/review/teacher-remediation-20261218/README.md`
- `https://github.com/hfycium/harness-eval/blob/main/runs/review/teacher-remediation-20261218/scoring-and-sensitivity.md`
- `https://github.com/hfycium/harness-eval/blob/main/docs/research/research-methodology/15-trace-scoring-validity.md`

状态：**待发布后核验；当前不得引用为已可访问**。Issue #3 是导师上周评价来源，不是本次交付位置；本报告未写回 Issue。

## 2026-12-20 最终增量核对

本文件前文的 26 次数字是 12 月 19 日发布审计时使用的旧周汇总口径，保留作历史记录；发布口径已由 `final-run-reconciliation-20261220` 重建为 29 次真实提交、28 次完整、1 次中断。漏列一项 Codex E7 后原对照小计为 27，再加两次 V1 本地适配实跑为 29。最终候选文件、SHA-256、敏感内容检查、单文件暂存命令及待核验 URL 统一以同目录 `FINAL-RELEASE-20261220.md` 和 `publish-manifest.csv` 为准。

本轮只准备发布清单，不暂存、提交或推送。公开候选不含身份级运行 CSV/JSON、独立复核日志/逐例 JSON、原始轨迹、工作簿或私人目录。
