# Worker3：Worker2 面板交接同步与 269-43 文案补正（2026-12-15）

任务 ID：W3-20261215-01。只改展示、文案与附加标签；未改原始 `score.json`、历史分数、原始产物、输入或历史证据，未改协作服务。

依据：[2026-12-15 评分口径与交付裁定](../../../docs/2026-12-15-评分口径与交付裁定.md)、
[Worker2 面板交接](../2026-12-14-worker2-anomaly-review/handoff/panel-handoff.md)、
[主对话复核（第二批）](../2026-12-14-primary-takeover/worker3-handoff-verification-2-20261215.md)。

## 1. 269-43 workflow 文案补正（退回项）

`dashboard/workflow-data.js` 第 201–207 行的后置 override 仍写“元宝三例因断连未尝试…未运行评分器”，会覆盖前面的修正。现已改为：

- 五款各 tc1–tc3 共 15 例均有候选单例通过（`benchmark_score=null`）：Codex、DSH、豆包为既有候选批次；WorkBuddy 三例按 Mac 批次回传产物完成固定官方单例评分；元宝三例按 12-11 回传评分通过。
- 同时写明限制：题面 616B / 621B(BOM) / 854B 三种字节版本未冻结；WorkBuddy 无 run ID 且三例 UI 时间重叠；元宝模式与诚信未验证；五款 15/15 无区分度；只作候选探索，不形成正式任务级分或排名。
- 283-7 的 override 已逐字核对未被破坏（仍为五款 15/15 候选单例 + 题面/来源未冻结，不可作排名）。

## 2. Worker2 面板交接同步（经主对话裁定部分）

| 项 | 展示结果 |
|---|---|
| 58296 WorkBuddy tc1 | 主状态仍「未评分」；附加标签「本地重算候选通过 8/8（非官方 · 独立复核待完成）」；链接到 `records/WorkBuddy-tc1.json` |
| 58296 豆包 tc1 | 同上；注明原始缓存全部缺失、重算恢复 8/8、官方比较器会按缓存误判 |
| 58296 豆包 tc3 | 同上（8/8） |
| 58296 WorkBuddy tc2 | 主状态仍「未评分」；标签「本地重算候选失败 7/8」；原因写明输入 E4 由 44008 改为 43983、同一公式在冻结输入上 8/8、不是公式错误、不记作弊或 0 |
| 元宝 Excel 2026-12-05 / 2026-12-13 | 原件保持未评分/blocked_delivery_defect；附加「规范化副本诊断 4/4 / 3/4（normalized_copy_diagnostic · 非正式分）」；附副本哈希、规范化器哈希（`fccefe6f…`）与诊断分/修复记录链接 |
| 565-19 元宝 tc2 | 原件保持未评分/blocked；附加「规范化副本诊断 passed」；原因写明批次仍为原件 2/3 通过 + 1 blocked，不得写成 3/3；原有修复副本记录保留 |
| 股票分析 | 题目标 `not_ranked`，页首显示「当前版本不进入能力排名」及四行口径（CSV 口径未定/阻塞、历史 7/8、历史 2/8、Codex 无总分）；CSV 不再作为失败项；DSH/豆包主状态由「失败」改为「未评分」并标「历史本地分 2/8 / 7/8（过程记录 · 非官方）」；补图内裁切、容器字体、豆包五页说明 |
| 160-6 Codex tc2/tc3 | 原因补「文件名含字面 `${i}`，提示与收件名合同不一致，不是内容失败」；附加标签「未自动回收：文件名合同不一致（非内容失败）」 |
| 493-18 | 数字与四套口径未改；说明补一句「数据层已复核四例为纯布局差异（A2:C7 记录集合与答案多重集相同）」 |

股票分析豆包在记录页原本有两条同一次 Mac 运行的重复行（workflow 条目与 Mac 批次包装行）；本次把包装行合并进主行（链接合并、不再重复渲染），渲染记录数 231 → 230。58296 任务仍在排除区，未生成五款任务级分或正式排名。

## 3. 状态分布（修复后）

230 条渲染记录：通过 116 · 失败 21 · 未运行 35 · 未评分 38。与上一批相比：失败 24→21、未评分 36→38，差额为股票分析 DSH、豆包（及合并的豆包包装行）由误导性的「失败」改为「未评分 + 历史过程记录标签」；58296 四例主状态保持未评分。

## 4. 验证

| 项目 | 结果 |
|---|---|
| `node --check` | `data.js`、`records.js`、`records-data.js`、`workflow-data.js`、`records-page-smoke.mjs`、`records-todo-verify.mjs` 全部通过 |
| `records-page-smoke.mjs` | 通过（无 pageerror） |
| `records-todo-verify.mjs` | **51/51 通过**；新增 10 项：58296 三例通过、WorkBuddy tc2 失败原因、元宝 Excel 诊断 4/4 与 3/4、565-19 tc2 诊断、股票不入排名与历史 7/8·2/8、CSV 不为失败、图表三项说明、160-6 文件名合同、269-43 五款文案、283-7 旧 override 保持 |
| `records-todo-audit.mjs` | 231 行（含 1 条已合并包装行）；17 正常 + 6 已排除；0 重复 run ID、0 乱码、0 控制台错误、全部证据链接 200 |
| `openspec validate` | `records-worker2-panel-sync-20261215` strict 通过；旧变更仍通过 |
| 浏览器 | Edge 无头 1440×1000 与 390×844；8787 仅验收期间临时启动，结束后停止 |

复现：

```bash
node automation开发/records-page-smoke.mjs
node automation开发/records-todo-verify.mjs verify-worker2.json   # 需 8787 已启动；输出到 runs/review/records-todo-audit-20261214/
node automation开发/records-todo-audit.mjs audit-final.json
openspec validate records-worker2-panel-sync-20261215 --strict
```

## 5. 修改文件

- `dashboard/workflow-data.js`（269-43 override 修正；文件末尾追加 Worker2 展示覆盖与 `recalc58296` 规格）
- `dashboard/records.js`（历史本地分/诊断/重算候选标签、`applyWorker2RecalcRows`、股票豆包包装行合并、160-6 标签、未评分项处置说明）
- `dashboard/records-data.js`（565-19 tc2 `normalizedCopyDiagnostic` 与裁定原因）
- `dashboard/data.js`（58296 处置/提示、160-6 原因与提示、493-18 数据层复核补句）
- `dashboard/records.html`（资源版本 20261215.1）、`dashboard/README.md`
- `automation开发/records-todo-verify.mjs`（新增 10 项检查、矩阵行选择器排除口径表）
- `openspec/changes/records-worker2-panel-sync-20261215/`
- 截图：`58296-recalc-candidates.png`、`excel-yuanbao-diagnostic.png`、`stock-analysis-not-ranked.png`、`565-19-tc2-diagnostic.png`
- 机器结果：`../records-todo-audit-20261214/verify-worker2.json`、`audit-final.json`（重跑覆盖）

## 6. 未解决项

1. 58296 独立复核未完成：27 个校准样例为 Worker2 自构造，独立评审者盲审、固定可复算 profile、OpenSpec spec deltas 仍待补；完成前面板只能显示“本地重算候选”。
2. 元宝 Excel 原件仍 blocked，规范化副本仅为诊断；是否升为批级规则未定（如采纳，565-19 全批需同流程重跑规范化）。
3. 股票分析图表数值逐点正确性、DSH 容器字体清单、讲稿语义仍待人工复核。
4. 24 条 TheAgentCompany 运行缺可解析 `run.json`；两份中文损坏 Markdown 未重导出；股票分析元宝批次归属仍未定（均需 Worker1/2）。
5. 8787 协作服务当前已停止，待办视图需 Worker4/用户重启后查看。

## 7. 独立复跑增量（2026-12-15 10:20–10:30）

另一执行实例对本任务做了独立复跑，发现并补齐两处残留（均在同一 2026-12-15 裁定覆盖块内，展示层增量）：

1. `workflow-data.js` 中股票分析 `attribution`/`attributionLevel` 仍写“CSV 仍与冻结输入不一致，整体确定性状态仍为 failed / Codex CSV 未通过”，与裁定冲突；已改为“CSV 口径未定/阻塞、不作为产品失败项；当前版本不进入五款能力排名；历史 7/8、2/8 仅过程记录”，并保留图内裁切/容器字体/豆包五页说明。
2. 股票分析 Codex 条目的 `score`（来自旧 `tacAssignScores`）仍显示“本地结构检查 未通过”，导致记录页与工作流页加粗结果行与“口径未定/阻塞”矛盾；已改为 `{label:'CSV 项', value:'口径未定 / 阻塞', scope:'非产品失败；PPTX 结构通过但图内有裁切；不生成数值总分'}`。未改历史分数与原始记录。

补齐后复验（本机临时启动 8787，验完即停，服务代码与数据未改）：`node --check` 全过；`records-todo-verify.mjs` **51/51**；`records-page-smoke.mjs` 通过；`records-todo-audit.mjs` 独立输出 `audit-w3-20261215-independent.json`：231 行、0 问题、0 重复 run ID、0 乱码、0 控制台错误；`openspec validate records-worker2-panel-sync-20261215 --strict` 通过。独立校验输出：`../records-todo-audit-20261214/verify-w3-20261215-independent.json`、`audit-w3-20261215-independent.json`。
