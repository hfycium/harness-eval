# TheAgentCompany stock-analysis scorer v0.2 与产物复核

日期：2026-12-12。范围仅为既有候选产物的离线评分器修正及复核；未启动产品任务，未改原始产物、旧评分或面板。TheAgentCompany 官方分均保持 `null`。

## 结论

- **Codex PPTX：**修正后的结构规则通过。该演示文稿有 6 页：第 1 页是无图标题页，第 2–6 页分别含 1 张图和文字。原 local-0.1 “前 5 页都有图”的条件会把标题页误判为失败。修正只改变 PPTX 页结构检查。
- **Codex CSV：**仍不匹配冻结输入。输入与输出都有 3,735 数据行，但输出删除空白索引列、改变列顺序并新增派生列；表头和全部行精确相等均为 false。因此 v0.2 的综合确定性状态仍是 `failed`，不产生数字总分。
- **豆包工作：**按本地改编题包既有 1+5+2 rubric 复核为 CSV `0/1`、图表 `5/5`、讲稿结构/内容 `2/2`；这是本地人工复核，不是官方分。五张图表的数据标注与冻结 CSV 在展示精度内相符。讲稿有两条数据集无法证实的解释性说法，已单列，不擅自新增扣分维度。
- **DSH：**原本地质量调整 `2/8` 及分项均未改；标签乱码根因仍未证实。本轮没有为 DSH 重评分。
- **其他未评分项：**Codex 的图表数据、整页视觉和讲稿语义未按人工 rubric 评分；豆包完整幻灯片页面布局未能渲染检查。WorkBuddy 股票任务先前已取消且无产物，元宝无该题运行记录；二者仍无可评分产物。官方分未运行。

## v0.2 scorer

- 实现：[`score_stock_analysis_v02.mjs`](score_stock_analysis_v02.mjs)
- scorer ID：`theagentcompany-stock-analysis-local-v0.2`
- SHA-256：`3e76464a6f85a974b66f5c911949cfeb725f3d147186a13ffd0922c7a7dd000f`
- 本机没有可用 Python runtime；本轮实际执行和校准的是上述 Node.js `.mjs` scorer。目录中的 `score_stock_analysis_v02.py` 是早期未执行草稿，不属于已校准交付，不应调用。
- 变更规则：按 `ppt/presentation.xml` 的实际顺序检查整份演示文稿；统计含图片的不同幻灯片，要求恰好 5 页各含图片，并要求每个图页有文字。允许额外的纯文字标题页/过场页。它不以“前五页必须含图”代替题目要求。
- 其他判定：保留输入 CSV 与冻结输入的严格表头/所有行比较；五节讲稿只做结构检查。脚本不评图表数值、可读性、讲稿语义，不产生数值总分。
- 复评分：[`codex-v02/score.json`](codex-v02/score.json)，该输出同时记录运行 ID、输入和三个既有产物哈希、scorer 哈希、逐项检查结果。旧 `local-0.1` JSON 未修改。

运行命令（只读取旧 run，输出写入本目录）：

```powershell
node .\runs\review\stock-analysis-scorer-v02-20261212\score_stock_analysis_v02.mjs `
  --run-dir .\runs\自动化\2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96 `
  --input .\cases\private\theagentcompany-ds-stock-analysis-slides-local\inputs\stock_data.csv `
  --score-out .\runs\review\stock-analysis-scorer-v02-20261212\codex-v02\score.json
```

## 校准

校准脚本：[`calibrate-v02.ps1`](calibrate-v02.ps1)。它只复制既有文件到 `calibration-temp/`，并仅修改临时副本的 PPTX XML；源产物不变。结果见 [`calibration/calibration-results.json`](calibration/calibration-results.json)。6/6 个 PPTX 结构预期均符合：

| 样例 | 预期 | 观察 | 说明 |
|---|---|---|---|
| Codex：标题页 + 五个图页 | 通过 | 通过 | 正例；覆盖本次误判结构 |
| 豆包：五个图页 | 通过 | 通过 | 正例 |
| 删除一个图页的唯一图片 | 失败 | 失败 | 只剩四个含图的不同页面 |
| 图页保留图片但删除全部文字 | 失败 | 失败 | 缺少图页文字 |
| 一个页面加第二张图片、另一页删图 | 失败 | 失败 | 图片数不等于含图的不同页面数 |
| 所有页面去掉图片 | 失败 | 失败 | 无图页 |

复现校准：

```powershell
powershell.exe -NoProfile -ExecutionPolicy Bypass -File .\runs\review\stock-analysis-scorer-v02-20261212\calibrate-v02.ps1
```

因为 CSV 维度在 Codex/豆包两个真实正结构例中都不匹配，整体状态仍为 `failed`；校准报告单独记录 PPTX 条件的预期/观察，不把该整体状态混作 PPTX 校准结果。

## Codex 既有运行绑定与 v0.2 结果

- run：`2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96`；既有 `run.json` SHA-256：`6bb658259d6823621b33adb543db92b82fc919d8fd8f63786d5475a63a89d8cd`。
- 冻结输入 SHA-256：`1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf`。
- 产物 SHA-256：CSV `501c1e8149fb7493288e01815d85d69df06803f0f6d74b7753f8a53b2ff1e60f`；PPTX `a296d2f0f90863a14b900405e19118a1ee0969bf982ba648c53372f53ad2f015`；讲稿 `abbbbfa37ce689fdedeeb55ce83e6842637f8088c6e18d1615e0094ebf91bd4f`。
- v0.2 PPTX：6 页、5 个不同的含图页面（位置 2–6），且每个图页均有文字；通过。
- CSV：3,735 行对 3,735 行；输入首列为空标题，输出去掉此列，且输出重排字段并新增 `Daily_Return`、`MA_50`、`MA_200`；严格相等失败。
- 讲稿包含五个 Slide 1–5 章节；仅结构通过。未给 Codex 的图表视觉、数值或讲稿语义补分。
- `official_benchmark_score` 和 `numeric_total` 均为 `null`；没有产品重跑。

## 豆包工作既有 PPTX、图表和讲稿

运行关联：Mac 批次记录 `runs/review/mac-pending-batch-log-20261211/run-log.csv`，SHA-256 `8ed987c3d8f7609326640fada68f666db74afdde5e4cf2f0bb9894c98a95a27a`；可见 session `38459671427291650`，模型 DeepSeek V4.1 Flash（高），UI 提交时间 2026-12-10 23:29、完成时间 2026-12-11 02:15（Asia/Shanghai）。没有产品原生 run ID。

冻结输入 SHA-256 为 `1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf`。Mac 回收产物 SHA-256：CSV `3509917acdcef49dbeac1e14169b8566df0b8353a68c654a7a140d8b515b8d0c`；PPTX `4770921f45838038deb9b474aefd5a391ced4599e2cbd0a127e926bc69a716e8`；讲稿 `0c1715527c73fdaa3ce0de21678613369686598cfd9f3f5237843b9915b78e5d`。本轮重算哈希与运行记录一致。独立证据：

- [`doubao-manual-review-20261212.json`](doubao-manual-review-20261212.json)：逐项 rubric、运行绑定、哈希、限制和状态。
- [`doubao-data-audit.json`](doubao-data-audit.json)：用 Node.js 标准库从冻结 CSV 复算，比较调整收盘价/收盘价收益口径，并记录输出 CSV 严格差异。
- [`doubao-media/extraction-manifest.json`](doubao-media/extraction-manifest.json)：从该 PPTX 每张幻灯片关系中提取图像的来源、SHA-256、页序及文字框文本。图像文件在同目录 `slide-01-image-1.png` 至 `slide-05-image-1.png`。

人工查看的图像具清晰的图例/坐标轴和可读注释。相关性、收益分布及成交量数字均与冻结数据在显示精度内吻合；收益统计以 `Adj_Close` 复算，与 PPTX 页内脚注的 dividend-adjusted 口径一致。视觉复核只覆盖嵌入图和从 PPTX 读取的文字；PowerPoint COM 在当前非交互会话启动失败（HRESULT `0x80070520`），所以完整页面布局、文字框重叠、页面缩放后的可读性没有验证。讲稿/页内关于“分红再投资后的收益”及“股东结构更机构化”的说法无法从本输入验证；既有 rubric 没定义相应独立扣分项，故作为语义审阅限制记录，不另造扣分。

本地改编题包的既有人工 rubric 结果复核为 CSV `0/1`、图表 `5/5`、讲稿 `2/2`（合计 `7/8`，非官方分、非官方 evaluator 结果）。原 `local-0.1` scorer JSON 和这条历史人工记录均保留。

## DSH 与其它边界

DSH 已有本地质量调整分 `2/8` 及 CSV/图表/讲稿分项原样保留；不运行新检查、不改分。已有证据显示图中文字可读性门槛未过，但具体字体或渲染根因未证实。本轮没有足够证据可将原分更改为其他结论。

WorkBuddy 股票任务因出现读取未上传材料迹象而取消，无产物；元宝没有该题最终回复/产物记录。Codex 只有本轮确定性结构复核；豆包人工图表及讲稿复核按本地 rubric 留档。所有产品的官方分仍是 `null`。

## OpenSpec

只在已有 `openspec/changes/theagentcompany-full-suite-adaptation/` 中补充本次 v0.2 评分器、校准、Codex 复评、豆包复核及限制说明；不改 `dashboard/workflow-data.js`、历史运行、旧评分、原始产物或共享总表。
