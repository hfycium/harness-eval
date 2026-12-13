# TheAgentCompany Excel 格式题与 Stock Analysis 异常归因

日期：2026-12-12。只读复核已有运行、产物和本地评分；未运行产品、重跑、修改面板、历史运行或评分文件。

## 总结决定

| 题目 / 产品 | 当前状态 | 归因与处置 |
|---|---|---|
| Excel 格式 · 元宝 | 原始 XLSX `blocked`，不记 0/4；修复副本诊断 4/4 独立保留 | `docProps/custom.xml` 含未声明 `vt` 前缀，标准 XML 解析失败。属于产品可见交付文件异常；评分器检测到格式错误，不是已证实的 checker 兼容性错误。Excel 自动修复/打开行为未验证，暂不把原件定为可用或不可用。不要用修复副本代替产品结果。 |
| Excel 格式 · WorkBuddy | `unknown / timed_out`，不记 0 分 | Runner 等待 900 秒后结束；提交、领取均未确认，队列状态为 `pending=true, claimed=false, results=false`。这是领取/队列/执行链路未确认，不足以称产品执行失败或产品超时。无产物。 |
| Excel 格式 · Codex / DSH / 豆包工作 | 本地改编分分别 4/4、3/4、3/4；官方分均为 null | 既有本地分保留。各项边界见 A 部分；完整官方环境和官方 evaluator 均未运行。 |
| Stock Analysis · Codex | `local-0.1-structure` failed，无数值总分 | CSV 与冻结输入不同；此外 checker 对“前五页都有图”的要求会把标题页 + 五张图（共六页）的结构误判失败。修 scorer 后只复核结构/CSV，不重跑模型。 |
| Stock Analysis · DSH | 本地质量调整 2/8；不是官方分 | CSV 检查 0/1；五张图的类型替代判断原始 5/5，但标签乱码使严格可读性检查 0/5；讲稿由替代 judge 2/2。图表异常可见，字体/渲染根因未完全确定。分项分开保留，不拼成新总分。 |
| Stock Analysis · 豆包工作 | `local-0.1-structure` failed，无数值总分 | CSV 与冻结输入不同；五页 PPTX 结构检查通过。图表数据、视觉质量和讲稿语义尚未审阅。 |
| Stock Analysis · WorkBuddy / 元宝 | WorkBuddy 已取消、无产物；元宝未尝试 | WorkBuddy 因读取未上传 `design-principle.md` 的迹象停止，不能评分；元宝现存批次记录为空，未发现提交/最终回复/产物，标 `not_attempted`，不是失败。 |

以上本地分均不等于 TheAgentCompany 官方成绩；没有为任何缺少证据的维度补分或合成新总分。

## A. Excel 内容与格式编辑

固定题包输入为 `cases/private/theagentcompany-ds-format-excel-sheets/respondent_counts.xlsx`，SHA-256 `be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043`。元宝和 DSH run 记录均登记此输入哈希及提示 SHA-256 `56cbf7e12dc07ca54f50e4d3f88104955a5b47e7c5584803a5ed305b7fa011e3`。

| Harness / run | 运行与评分证据 | 产物与 SHA-256 | 判定 |
|---|---|---|---|
| 元宝 `2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2` | [run.json](../../自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/run.json), SHA `62234ffe4e34b8eff02e35e2c312b423c18699eb0134cb6b4cd78317dde079ee`；adapter events SHA `2f4d11d2dae77d7d7914f35e1cdb58fa2db826d86215abd180bc9e4897165b54`；[原件评分](../../复核/theagentcompany-yuanbao-format-excel-20261206/score.json), SHA `ccfa2d3d4ade5f40744abee0f2ba6fe5e88cbf85b543c00a0bbdc1a122fc0ae2` | [`respondent_counts.xlsx`](../../自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/artifacts/outputs/respondent_counts.xlsx), 10,819 bytes，SHA `3749dd5a4d7b3d53e035bc6625aba10811d60b9e76174277fa5210f6d3347859` | run 记录 `execution=completed`、产物已回收；`task_success_verified=false`。checker 状态 `blocked`，报 `ParseError: unbound prefix: line 4, column 4`。 |
| WorkBuddy `2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3` | [run.json](../../自动化/2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3/run.json), SHA `880a240b278a842d87898d792008aeb03759b7f1d498d7aa29c249f26cdb8e77`；[launcher events](../../自动化/2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3/events.jsonl), SHA `57c1debaa76a839b1523125cf2e28a90d0ca70cdb1827e8202895e37f59e15ce`；[queue events](../../自动化/2026-12-04T171738-595Z-theagentcompany-ds-format-excel-sheets-local-workbuddy-f90657f3/workbuddy-queue/queue-events.jsonl), SHA `e7cc79a429e4d2c0590c658d73359dd74f58b93fa32ac89b52f87ae48167d892` | 无；记录为 `not_collected`，SHA unknown | `execution.status=timed_out`, `error.code=session_timeout`, phase `execute`，恰好 900 秒。`submission.status=unconfirmed`、`actual_inputs=[]`。队列最终 reconciliation 要求人工核实，pending 且未 claim。归因是 Runner/队列领取状态不明，不是已确认的产品任务超时。 |
| Codex `2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328` | [run.json](../../自动化/2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328/run.json), SHA `748ed61780451c51fdcd985453b51e63bda21e956dbb8b1c22d578e151bc0f6e`；[local score](../../isolated/theagentcompany-ds-format-excel-codex-pilot-20261209/score.json), SHA `14540aafba93fab5704a4541b06f2170e1583f571272c2b9bb74ad30d79183e6` | `artifacts/outputs/respondent_counts.xlsx`, 9,441 bytes，SHA `3779c68bea3d52952453714c23c4dc0da910c639c1af9e23d5a0fb6835a2d34f` | 官方行为复刻 4/4、严格补充 4/4；官方 benchmark 未运行，null。 |
| DSH `2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099` | [run.json](../../自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/run.json), SHA `aa9abd241a2cc5da1a832fc28ef8202421eea8b816f715017c3020f459d6f9d1`；[local score](../../自动化/2026-12-10T071526-102Z-theagentcompany-ds-format-excel-sheets-local-dsh-container-532e5099/local-score.json), SHA `32d96e5a50316d3d551d6030c2c56552cda393e6dc9d66d9f553076a12535049` | `artifacts/outputs/respondent_counts.xlsx`, 10,843 bytes，SHA `8952e3f88e193691c0464b1340091bfa31ef70a2ff0469500353974f4831b3ab` | 官方行为复刻 3/4、严格补充 3/4；填充检查点失败，记录为 12 个原有分区填充被清除；官方分 null。 |
| 豆包工作 session `38459648324640002` | [Mac 运行记录](../../review/mac-theagentcompany-doubao-runs-20261210/run-record-20261210.md), SHA `3607d30e55a4c890fa8f7e5feed4d4cc85dbbb483a9cc3fa133d7a5cd258cbac`；[local score](../../review/mac-theagentcompany-doubao-runs-20261210/excel-ds-format-run01/scores/local-score.json), SHA `d95159c191b219a2987f977ddac1e80de0cfcf7f5015f5152fed356d1f825d3d` | [`respondent_counts.xlsx`](../../review/mac-theagentcompany-doubao-runs-20261210/excel-ds-format-run01/results/respondent_counts.xlsx), 9,569 bytes，SHA `8143f58744d1fd69a1cac82ab6684a3308725bc72bc03ebddf8d3b68cc842ca0` | 官方行为复刻 3/4、严格补充 3/4；额外填充在 A1、K1、A2:K2 共 13 格；官方分 null。 |

### 元宝 XLSX 根因边界

原件中 `docProps/custom.xml` 的 SHA-256 为 `50203121bc9ace8e11e161c7a0b995c4f502d8caa0dcbaaece8f5f51d4774145`。独立 Python `xml.etree.ElementTree` 解析同样报 `unbound prefix: line 4, column 4`；这不是只存在于本地评分器的一种私有解析器错误。未声明的 `vt` 前缀使该 XML part 不满足良构 XML 命名空间语法，因此可确认产品交付包包含格式异常。

独立诊断副本只改了 `docProps/custom.xml` 这一项：补充 `vt` 命名空间声明。原件保持不动。修复副本 SHA `3f2f80bd60ab78dbea59f1ff6900010a6c3343d8c3a01a53d6a811b2fe5bd0f7`，诊断分 4/4；这只证明修复后本地 scorer 可读并通过其四项检查，不能代替原件成绩。Excel/LibreOffice 对原件的打开或自动修复行为尚未验证，所以“原件是否能被桌面表格软件容错打开”仍待确认；但已不是单纯 checker 兼容性问题。

本地 scorer v0.2 SHA-256 `a5bf51803ae675d260147a6f6eed12d3365ddb066ebdeff9486faa24912026f0`；17 个既有样例与已记录的官方检查点逐项对照，详见[校准记录](../../复核/format-excel-scorer-calibration-2026-12-05/README.md)。因此当前建议：原件保持 blocked，不作通过/失败分；后续若需要评价元宝修复结果，须另开新产品运行、原件不替换，并独立验明 Excel 可打开性。此轮不重跑。

## B. Stock Analysis

范围是 TheAgentCompany 1.0.0 的本地文件改编，不是完整 OwnCloud 任务。冻结输入 `cases/private/theagentcompany-ds-stock-analysis-slides-local/inputs/stock_data.csv`，SHA-256 `1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf`（370,122 bytes）。本地 case prompt SHA-256 `8cd4a82b824233b3acc608f190a7f640e9340947f18fea3070ba711eea4be92b`。既有适配记录说明 checkpoint 1 以固定 CSV 的 `DataFrame.equals()` 作比较；checkpoint 2/3 为官方 GPT-4o 图表与讲稿判断，当前本地没有完整复刻。

### Run/session 与产物哈希

| Harness | run/session 与运行状态 | 产物路径与 SHA-256 |
|---|---|---|
| Codex（首次） | run `2026-12-10T044352-869Z-theagentcompany-ds-stock-analysis-slides-local-codex-4d3afd14`；`timed_out`，20 分钟；无产物、无分。 | 无 |
| Codex（第二次） | run `2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96`；`completed`，2026-12-10 05:54:22.406–06:12:59.774 UTC。run.json SHA `6bb658259d6823621b33adb543db92b82fc919d8fd8f63786d5475a63a89d8cd`。 | `artifacts/outputs/stock_cleaned.csv` SHA `501c1e8149fb7493288e01815d85d69df06803f0f6d74b7753f8a53b2ff1e60f`；`stock_analysis.pptx` SHA `a296d2f0f90863a14b900405e19118a1ee0969bf982ba648c53372f53ad2f015`；`stock_analysis_script.md` SHA `abbbbfa37ce689fdedeeb55ce83e6842637f8088c6e18d1615e0094ebf91bd4f`。 |
| DSH | run `2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8`；`completed`，02:20:37.791–02:38:50.549 UTC；隔离预检 `boundary_holds`。run.json SHA `a808fe67a122bbe0dad2f6942e9c2eb58ce58df3d88f7369e572f11672a8edf9`。 | `stock_cleaned.csv` SHA `2d27b78dba9f8a205749b41a9767fb7b45518ade87e88c0590e486c1b30e9c32`；`stock_analysis.pptx` SHA `db29cf1fc237c9c9a1a43125f5a792434d6a1e6e803baec755166ee1b324ea94`；`stock_analysis_script.md` SHA `92d8c3ce42dbc2a8628392905c93d1a3db44415f27e41949394cefad2ee540b8`。 |
| 豆包工作 | Mac session `38459671427291650`；2026-12-10 23:29 提交、2026-12-11 02:15 完成（UI 时间）；本批交接没有内部产品 run_id。原始记录见 [run-log.csv](../../review/mac-pending-batch-log-20261211/run-log.csv)，文件 SHA `8ed987c3d8f7609326640fada68f666db74afdde5e4cf2f0bb9894c98a95a27a`。 | `recovered/outputs/DoubaoWork/TheAgentCompany/stock-analysis/stock_cleaned.csv` SHA `3509917acdcef49dbeac1e14169b8566df0b8353a68c654a7a140d8b515b8d0c`；`stock_analysis.pptx` SHA `4770921f45838038deb9b474aefd5a391ced4599e2cbd0a127e926bc69a716e8`；`stock_analysis_script.md` SHA `0c1715527c73fdaa3ce0de21678613369686598cfd9f3f5237843b9915b78e5d`。均与 Mac 回执哈希一致。 |
| WorkBuddy | Mac UI 标题“准备股票分析演示文稿”，22:53 提交，23:01 取消；发现执行将读取未上传 `design-principle.md`。批次 run-log 有记录、没有 Harness `run_id`。 | 被排除；无产物和哈希。 |
| 元宝 | Mac 批次 `run-log.csv` 对应 stock-analysis 行为空；未发现该题产品会话或最终回复记录。 | 未尝试；无产物。 |

Codex 第二次 run 使用输入 SHA 与固定输入一致。DSH run.json 登记同一输入 SHA，Mac 的本地评分来源也登记同一输入 SHA。豆包 recovered 文件的哈希匹配 Mac 日志。各自 artifact 记录唯一绑定相应 run/log 行；豆包记录有产品 session ID，Codex/DSH 有本地 run ID，WorkBuddy 只有 UI 标题和时间，元宝无运行记录。

### 逐维度证据与问题归因

| 维度 | Codex | DSH | 豆包工作 |
|---|---|---|---|
| 确定性 CSV 检查 | `local-0.1-structure` 报 header 与 rows 均不匹配，无总分。输出有 3,735 行，header 为 `Date,Adj_Close,Close,High,Low,Open,Volume`。 | 上游 checkpoint 本地复现 0/1。输入 3,735×8、0 null；输出 3,735×8、1 null，header 为 `Date,Open,High,Low,Close,Adj_Close,Volume,Daily_Return_Pct`。增加字段并引入空值与“清洁后移除 NaN”的要求冲突，属可观察产物问题。 | `local-0.1-structure` 报 header 与 rows 均不匹配，无总分。输出有 3,735 行，header 为 `Date,Open,High,Low,Close,Adj_Close,Volume,Daily_Return,MA_50,MA_200`。增加派生列并重排；数据语义尚未人工核验。 |
| PPTX 结构 | 共 6 页：第 1 页有文本无图；第 2–6 页各有图和文本。这符合“5 个图分置不同 slide”，额外标题页不被任务禁止。当前 scorer 却强制前 5 页均含图，因而产生一个本地 checker 假失败。 | 5 页，逐页都有图与文本。 | 5 页，逐页都有图与文本。 |
| 图表数据正确性 | 未检查；无分。 | 类型判断由替代视觉 judge 返回 5/5；这不验证图表数值与 CSV 的对应关系。准确性仍未复核。 | 未检查；无分。 |
| 视觉质量 | 未检查；无分。 | 已有图像人工预览记录：5 张图轴/刻度/图例标签乱码，严格可读性补充门槛 0/5。运行材料提到系统字体缺失，且 DSH 自检因图像输入不支持失败；可见质量问题确定，具体字形根因未定。 | 未检查；无分。 |
| 讲稿语义 | 结构上存在五节，但未做独立语义审阅；无分。 | ChatAnywhere `deepseek-v4.1-flash-1017` 替代 judge 对两个固定文本 predicate 给 2/2；不是官方 GPT-4o 评分或独立人工语义结论。 | 文件存在并有五节结构，但业务解释未人工审阅；无分。 |

对应分数：Codex 与豆包 `score-theagentcompany-ds-stock-analysis-slides.mjs` local-0.1 只输出 `failed`、原因 `one_or_more_deterministic_structure_checks_failed`，不产生数字总分，`official_benchmark_score=null`。Codex score JSON SHA `ffc1e11de40c0b75ec89c84eb8ca1640bf5ecd94072eb43de1b3c0b3cb37283c`；豆包 score JSON SHA `d853df450233bb132d5bf52531e12b2884d02528a4c149378d23f581302e4a9f`。该 scorer 源码 SHA `a943bdbf02ba530d61074fce6ae530dd00a6aa630eb656107f4d2271cc24f02c`。

DSH 分项见 `artifacts/upstream-checkpoint-local-score.json`（SHA `0dd1185da4679d9e74fb31d4fdca7b0547797d7453cd2ae9fda27ff22a3241a`）、`chatanywhere-script-checkpoint-score.json`（SHA `74a6e0ed6962fcab4e289f3b49c9e75cc370d98ef08bd13711561f6c75880cfc`）和人工记录 `manual-review.json`（SHA `1d9460a3902e9b4366b1d5843d50719e2dd4d08e162a55303807026b0c4680b3`）。本地质量调整 2/8 是既有记录，不等于官方 8 分；类型 predicate 5/5 与可读性 0/5 是不同问题，不能再相加成未校准的新分。

### 处置建议

1. **修 scorer 后复核，不重跑 Codex。** 新 revision 应统计整个 deck 的五张图（并允许封面页），逐 chart 判断图、标题和说明的对应关系；不可固定检查 `slide1..5`。修正此项不会自动消除 CSV header/rows 差异；应分项保存新诊断，保留 local-0.1 原始 JSON，不覆盖。
2. **CSV 维度保持差异记录，待人工复核语义。** 不能因列名不同就断定图表/数据错误，也不能仅因行数 3,735 一致而通过。DSH 的 1 个 null 与清理要求直接冲突；Codex 删除未命名索引列、豆包新增派生列则需依冻结评分合同判断。当前没有 chart-to-data 核对结果，不补分。
3. **DSH 字体问题先修环境/字体和自检链路后再考虑新 run。** 当前产物及 2/8 原始本地分保留；不回写历史。确认字体可用和图像可审阅后，若要比较修复效果应新建 run。
4. **讲稿继续待人工或固定 judge 复核。** DSH 2/2 只按替代模型记录；Codex、豆包无语义分。官方分全部保持 null。
5. **WorkBuddy 不判产品失败。** 若题目仍要测，先修复队列领取确认/超时 reconciliation，再保证记录 `claimed`、`actual_inputs` 和产物回收后另开新 run。旧 run 保持 unknown。
6. **元宝标 not_attempted。** 当前没有最终回复或产物证据；不按失败计分。

## 可复核检查材料

- [`inspect_yuanbao_xlsx.py`](inspect_yuanbao_xlsx.py)：只读解析原始和诊断副本的 `custom.xml`，确认两包除该 XML 条目外无其他 ZIP 成员差异；原件未写入。
- [`inspect_stock_artifacts.py`](inspect_stock_artifacts.py)：只读提取固定输入/三份 CSV 的表头、行数及三份 PPTX 每页图片/文本结构。
- [`stock-structure-inspection.json`](stock-structure-inspection.json)：以上静态结果与三组产物哈希。
- 面板状态和证据路径只读来源：`dashboard/workflow-data.js`。该文件在本次检查前已有其他工作区修改，本轮没有编辑。

本报告没有改写 `dashboard/workflow-data.js`、历史分数、原始运行或产物；官方 TheAgentCompany 分数保持 null。
