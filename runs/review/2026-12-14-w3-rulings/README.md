# Worker3 裁定标注与文案同步（2026-12-14）

任务 ID：W3-20261214-02。范围：记录页与统一待办的展示、文案和裁定标注。
未改原始运行、产物、评分、题目输入或历史分数；未改协作服务、SQLite 与消息队列。

依据：[主对话裁定：跨批冲突、无运行题与题目范围](../../../docs/2026-12-14-主对话裁定-冲突与范围.md)、
[主对话复核](../2026-12-14-primary-takeover/worker3-handoff-verification-20261214.md)、
[493-18 专项审计](../spreadsheetbench-493-18-teacher-followup-20261213/README.md)、
[269-43 / 283-7 准入审计](../spreadsheetbench-269-43-283-7-admission-audit-20261213/README.md)、
[Mac 批次评分复核](../../../runs/review/mac-pending-batch-log-20261211/post-run-review.json)。

## 1. 177-6：当前版本排除，缺格不补

- `dashboard/data.js`：`comparisonDisposition: 'excluded'`、`exclusionReason`、`excludedCellText: '未纳入当前版本比较'`，
  标题改为「177-6 · 按组合键汇总（当前版本排除）」，处置说明写明 2026-12-14 裁定与“不补跑、不补分”。
- 记录页归入页面最底部「已排除题目」折叠区（默认折叠），展开后仍显示 4 条历史记录：Codex tc1–tc3 均失败、
  豆包 tc1 未运行（历史记录）。
- 11 个缺格全部显示「未纳入当前版本比较」，不再出现「无关联运行记录」或产品失败暗示。

## 2. 493-18：不进入能力排名，四套口径分开

- `dashboard/data.js`：新增 `comparisonDisposition: 'not_ranked'`、`rankingNote`、`scoreSets` 与 `promptStatus`；
  本题保留在正常区（15 条运行可见），不折叠。
- 记录页题组顶部显示黄色说明「当前版本不进入能力排名 · 仅保留可追溯口径」，并列表四套口径：

| 口径 | 结果 | 说明 |
|---|---|---|
| 官方原始 | 11/15 | 五款 tc1–tc3 官方单例原始结果，受题面歧义影响 |
| 污染调整 | 10/15 | 豆包 tc3 确认污染后报告计 0，分母仍 15 |
| 排除污染分母 | 10/14 | 分母去掉被确认污染的实例 |
| 项目布局调整（过程记录） | 14/15 | 只把 A:C 第 2–6 行布局差异视为题面歧义，仅过程记录，不作能力分 |

- 每条运行的附加标签增加「不入能力排名 · 仅过程记录」，主状态仍按原始评分显示通过/失败，未改写任何分数。

## 3. 269-43 / 283-7：五款候选单例通过，仍不作正式排名

`dashboard/workflow-data.js` 与 `dashboard/data.js`（含数组之后真正生效的 `taskXXXX.*=` 赋值）同步为：

- **269-43**：Codex、DSH、WorkBuddy、豆包、元宝各 tc1–tc3，共 15/15 候选单例通过（`benchmark_score=null`）；
  WorkBuddy 三例来自 Mac 批次回传产物评分。限制：题面 616B / 621B(BOM) / 854B（中文改写并写入答案区）三种
  字节版本未冻结；WorkBuddy 无 run ID 且三例 UI 时间重叠；元宝模式与诚信未验证；15/15 无区分度。
- **283-7**：五款 15/15 候选单例通过，其中 WorkBuddy tc1 为独立复试通过、tc2/tc3 与元宝 tc1–tc3 由 Mac 批次
  回传后按固定官方单例评分通过。限制：题面 1.1-pilot-clarified / 2.0-unified / 2.0-unified+integrity 未冻结；
  WorkBuddy tc2 输入曾被原位改写、tc3 缺会话与哈希；元宝模式与诚信未验证。
- 两题均写明“候选基线 / 候选探索，不形成正式成绩、任务级分或排名”，未新增任何分数。

## 4. 待办视图：9 组跨批冲突加裁定标注

- 冲突卡逐个来源标注：`crossharness-synthetic-pilot-20261213` → **当前口径（crossharness v2）**；
  `mac-gui-candidate-pilot-20261213` → **历史重复来源（Mac GUI v1）**；其他来源标「来源未标注」。
- 每组与每张冲突项卡片显示裁定原文：「以 crossharness v2 为当前口径，Mac GUI v1 同名项作为历史重复来源保留；
  不重复计数、不重复派发，两份来源与证据均不改写。」
- 两份来源、taskIds、批次与证据全部保留，未删除、未合并、未改变任一来源内容。

## 5. 控制台与 CORS 的区分（更正上一批表述）

上一批“0 控制台错误”只对**记录页**成立。协作页有三种不同状态，不能合并表述：

| 场景 | 页面表现 | 控制台 |
|---|---|---|
| 记录页（任意本地静态服务） | 正常 | 0 错误（`audit-final.json` 记录页 0，favicon 404 已修） |
| 协作页 + 8000 入口 + 8787 已启动 | 正常读写共享 SQLite | 0 错误（`verify-rulings.json`） |
| 协作页 + 8000 入口 + 8787 未启动 | 「本机协作服务未就绪：Failed to fetch。本页没有切换或写入另一份数据。」 | `Failed to load resource: net::ERR_CONNECTION_REFUSED` |
| 协作页 + 非白名单来源（如审计临时端口 11199） | 同上提示，不写数据 | `Access to fetch … blocked by CORS policy: No 'Access-Control-Allow-Origin'` —— 这是 8787 的 Origin 白名单在生效，不是页面缺陷 |

`audit-final.json` 的 `pages.collaborationErrors` 出现的 CORS 两条即属于最后一行（审计随机端口）。8787 由
Worker4/用户重启；本次仅在验收期间临时启动，结束后已停止，未改动服务代码或数据。

## 6. 验证

| 项目 | 结果 |
|---|---|
| `node --check` | `data.js`、`records.js`、`workflow-data.js`、`collaboration.js`、`records-page-smoke.mjs`、`records-todo-verify.mjs` 全部通过 |
| `records-page-smoke.mjs` | 通过；已排除 6 组（含 177-6），正常区 17 组顺序稳定，无 pageerror |
| `records-todo-verify.mjs` | **41/41 通过**（新增 177-6 缺格、493-18 四套口径与逐条标注、冲突裁定标注等 8 项） |
| `records-todo-audit.mjs` | 231 行；17 正常 + 6 已排除；状态 通过 116 / 失败 24 / 未评分 36 / 未运行 35；0 重复 run ID、0 乱码、记录页 0 控制台错误、465 链接全部 200 |
| `openspec validate records-ruling-annotations-20261214 --strict` | valid |
| 浏览器宽度 | 1440×1000 与 390×844，均无横向溢出；493-18 说明表与 177-6 缺格标注窄屏可读 |

复现：

```bash
node automation开发/records-page-smoke.mjs
node automation开发/records-todo-verify.mjs verify-rulings.json   # 需 8787 已启动；输出到 runs/review/records-todo-audit-20261214/
node automation开发/records-todo-audit.mjs audit-final.json
openspec validate records-ruling-annotations-20261214 --strict
```

截图：`493-18-ranking-notice.png`、`177-6-excluded-gaps.png`、`todo-conflict-rulings.png`、
`records-narrow-rulings.png`。机器结果：`../records-todo-audit-20261214/verify-rulings.json`；记录页审计：`../records-todo-audit-20261214/audit-final.json`。

## 7. 修改文件

- `dashboard/data.js`（177-6 处置、493-18 排名口径、269-43/283-7 题目与提示文案、493-18 promptStatus）
- `dashboard/records.js`（已排除缺格文案、不入排名说明与四套口径表、逐条附加标签）
- `dashboard/records.html`、`dashboard/index.html`（资源版本）
- `dashboard/styles.css`（排名说明与口径表样式）
- `dashboard/workflow-data.js`（269-43、283-7 校准/归因/证据）
- `dashboard/collaboration.js`、`dashboard/collaboration.html`（冲突裁定标注与缓存版本）
- `dashboard/README.md`（面板说明同步）
- `automation开发/records-page-smoke.mjs`、`automation开发/records-todo-verify.mjs`
- `openspec/changes/records-ruling-annotations-20261214/`
- 本目录与 `runs/review/records-todo-audit-20261214/audit-final.json`（重跑覆盖）

## 8. 未解决项（仍需上游或主对话处理）

1. 24 条 TheAgentCompany 运行缺可解析 `run.json`，run ID 仍显示「见运行记录」（Worker1/2）。
2. 两份中文损坏 Markdown 未重新导出，页面仅提示「中文已乱码」（Worker1/2）。
3. 股票分析元宝批次归属未定（Mac 批次「未尝试」vs 会话 0SmdzW07yR3「已提交未完成」）。
4. Excel 元宝 12-13 修复副本 3/4 诊断仍未结构化，记录页未展示（待 Worker2 提供）。
5. 四道无运行 TAC 题与 58296 的待办项仍无 work-item，只在主对话清单维护；记录页保持准备/排除状态。
6. 8787 服务当前已停止，待办视图需 Worker4/用户重启后查看。
