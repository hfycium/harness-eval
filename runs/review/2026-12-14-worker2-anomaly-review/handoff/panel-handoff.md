# 面板交接清单（交给主对话 / 面板负责人）

依据：[主对话 2026-12-15 裁定](../../../docs/2026-12-15-评分口径与交付裁定.md)。本文件只描述**需要写进评测记录页的字段与值**，不改 `dashboard/` 任何文件。所有结论可回溯到本目录记录；历史分与原件未改。

## A. 58296（四份既有产物）

统一口径：显示 **"本地重算候选（非官方，独立复核待完成）"**；`official_benchmark_score = null`；任务保持当前准入状态（不恢复五款共同题、不生成任务级分或排名）。

| # | 题 / 实例 | 面板字段 | 建议值 |
|---|---|---|---|
| 1 | 58296 · WorkBuddy tc1 | 结果状态 | `本地重算候选 · 本地候选通过 · 重算 8/8`；官方分 null |
| 2 | 58296 · WorkBuddy tc2 | 结果状态 + 原因 | `本地重算候选 · 本地候选失败 · 重算 7/8`；原因：产物改写输入 E4（冻结 44008 → 产物 43983），同一公式在冻结输入上重算 8/8 → 输入改写，不是公式错误，**不记 0、不作弊处理** |
| 3 | 58296 · 豆包工作 tc1 | 结果状态 + 原因 | `本地重算候选 · 本地候选通过 · 重算 8/8`；原因：原始缓存全缺，官方比较器会按缓存误判 |
| 4 | 58296 · 豆包工作 tc3 | 结果状态 | `本地重算候选 · 本地候选通过 · 重算 8/8` |
| 5 | 58296 · WorkBuddy tc3 | 保持不变 | 已排除（读取未上传归档迹象）；补充说明与本轮重算无关 |
| 6 | 58296 · 豆包工作 tc2 | 保持不变 | 已取消（提示正文未确认）；无产物 |
| 7 | 58296 · 任务级 | 准入状态 | 不改：无 Codex/DSH/元宝有效结果，不恢复五款共同题 |

依据：`58296-recalc/records/*.json`（2026-12-15 重生成，profile 指纹统一 `6d2a7487…`）。

## B. 交付规范化（仅诊断，不作批级规则）

| # | 对象 | 建议值 |
|---|---|---|
| 8 | TheAgentCompany Excel · 元宝 2026-12-05 原件 | `blocked_delivery_defect`（不记 0）；诊断字段 `normalized_copy_diagnostic = 4/4`（另一份原件，两批不可互引） |
| 9 | TheAgentCompany Excel · 元宝 2026-12-13 原件 | `blocked_delivery_defect`（不记 0）；诊断字段 `normalized_copy_diagnostic = 3/4`（丢分原因：12 格额外填色，属内容差异） |
| 10 | SpreadsheetBench 565-19 · 元宝 tc2 原件 | `blocked_delivery_defect`；诊断字段 `normalized_copy_diagnostic = passed`；批次合计仍写 **"原件 2/3 通过 + 1 blocked"**，不得写成 3/3 |
| 11 | 规则字段 | 不升为批级规则；副本必须附原件/副本哈希、规范化器哈希、只改 1 个成员的记录 |

依据：`ooxml-delivery/README.md`、`ooxml-delivery/normalized/*.repair.json`、`*.normalized-score.json`。

## C. 股票分析（当前版本不进能力排名）

| # | 对象 | 建议值 |
|---|---|---|
| 12 | CSV 检查项（三款） | `口径未定/阻塞`，**不作为失败项**；说明"三款共有 6 个数值列逐行一致（各 3,735 行），Date 字符串表示、列集合、列序、派生列不同；题面未定义清理 schema" |
| 13 | 任务级标注 | `当前版本不进入能力排名`；保留历史 7/8、2/8 为过程记录，不重算总分 |
| 14 | 图表观察（可保留） | Codex 四页图内文字裁切/重叠（位于嵌入位图内）；DSH 图表文字整体豆腐块 → 容器字体环境；豆包五页无新增缺陷；整页渲染器已排除 |

依据：`stock-analysis/README.md`、`stock-analysis/render/`。

## D. 维持已有裁定（不改）

| # | 对象 | 保持 |
|---|---|---|
| 15 | 493-18 | 四套口径并列：官方 11/15、污染调整 10/15、排除污染分母 10/14、项目布局调整 14/15；豆包 tc3 计 0 为诚信调整分，与原始分并列 |
| 16 | 160-6 · Codex tc2/tc3 | 内容通过 + "Runner 未自动回收：产物名含字面 `${i}`，提示/收件名合同问题，非产品失败"；分数保持，不重跑 |
| 17 | 160-6 · WorkBuddy tc3 | 停止/未评分，不补 0、不自动重跑 |
| 18 | WorkBuddy tc3（58296）等中止项 | 不补 0、不自动重跑 |

## E. 明确不要改的

- 任何历史 `score.json`、原始产物、运行日志、哈希清单；不把候选写成最终结论。
- 元宝两批 Excel 原件与 565-19 tc2 原件的 blocked 状态（副本分只进诊断字段）。
- `dashboard/`、`automation开发/collaboration/`、`docs/评测协调状态.md`（有其它工作区并行改动，本 Worker 未触碰）。

## F. 建议新增的两个字段（不改变现有状态枚举）

- `delivery_conformance`：`ok` / `blocked_delivery_defect` / `unknown`。
- `normalized_copy_diagnostic`：副本诊断分或 `null`，附副本 SHA-256 与规范化器哈希。

## G. 复算命令

```bash
# 58296 重算复评（四例，各约 30–60 秒；引擎与 profile 见 58296-recalc/README.md）
python runs/review/2026-12-14-worker2-anomaly-review/58296-recalc/score_58296_recalc.py \
  --case WorkBuddy-tc1 \
  --input .cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/58296/1_58296_input.xlsx \
  --answer .cache/spreadsheetbench/e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2/sample_data_200/spreadsheet/58296/1_58296_answer.xlsx \
  --output runs/review/mac-pending-batch-log-20261211/recovered/outputs/WorkBuddy/SpreadsheetBench/58296/tc1/58296_1_output.xlsx \
  --out /tmp/wb-tc1.json

# 交付格式：扫描全仓 + 规范化单件
python runs/review/2026-12-14-worker2-anomaly-review/ooxml-delivery/scan_ooxml_defects.py \
  --label rescan --out /tmp/scan.json runs cases
python runs/review/2026-12-14-worker2-anomaly-review/ooxml-delivery/normalize_ooxml_namespace.py \
  --src <原件> --out <副本> --record <记录.json>
```
