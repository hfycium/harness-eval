# Stock-analysis 页面渲染与未评分产物准入审计

日期：2026-12-12。依据当前面板、运行/评分证据和已存在的 v0.2 复核记录。未启动产品任务，未改任何原始 PPTX、产物或历史分数。

## 页面级渲染状态

### Codex

- 原件：`runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/outputs/stock_analysis.pptx`
- PPTX SHA-256：`a296d2f0f90863a14b900405e19118a1ee0969bf982ba648c53372f53ad2f015`。
- 尚无 PDF：预期路径 `runs/review/stock-analysis-scorer-v02-20261212/codex-media/codex-stock-analysis.pdf` 不存在。
- 已有图像级检查记录在 `runs/review/stock-analysis-codex-manual-review-20261212.md`，图像提取清单在 `runs/review/stock-analysis-scorer-v02-20261212/codex-media/extraction-manifest.json`。已确认图内缺陷：收盘价和均线图右侧标注被图像边缘裁切；相关矩阵色条挤压/遮挡说明文字，左侧标签贴边；收益图说明文字压住柱体；成交量图的均值/中位数标注拥挤。
- OOXML 几何检查 `runs/review/stock-analysis-scorer-v02-20261212/codex-slide-bounds.json` 显示六页所有直接对象框均在画布内（越界对象 0）；这不表示对象内文字未重叠，也不能消除嵌入图像内部已确认的裁切。
- 完整 PPTX 页面渲染尚未验证，因此整页文字框重叠/缩放可读性仍未知；不新增任何 8 分制检查点。

### 豆包工作

- 原件：`runs/review/mac-pending-batch-log-20261211/recovered/outputs/DoubaoWork/TheAgentCompany/stock-analysis/stock_analysis.pptx`
- PPTX SHA-256：`4770921f45838038deb9b474aefd5a391ced4599e2cbd0a127e926bc69a716e8`。
- 尚无 PDF：预期输出路径 `runs/review/stock-analysis-scorer-v02-20261212/doubao-media/doubao-stock-analysis.pdf` 不存在。
- 已从五页 PPTX 提取并查看图像；既有本地 rubric 的图表 `5/5`、讲稿 `2/2` 原样保留。本轮不能通过整页渲染检查页面布局，故不新增扣分、不改 `7/8`。
- 目前没有针对豆包整页对象边界的几何记录。Codex 的“对象均未越界”结论不移用于豆包。

## 可用渲染方法检查

- PowerPoint 已安装；此前 PowerPoint COM 启动失败，错误 `0x80070520`。本任务明确要求不重复尝试 COM，因此本轮未重试。
- `windows-computer-use` 技能文件存在，但本对话没有 `windows_computer_use_*` 工具端点；无法通过本会话交互式操作 PowerPoint。
- PATH 中没有 `soffice`、`libreoffice`、`unoconv`、`pdftoppm`、`mutool`、Ghostscript 或其他已知 PPTX/PDF 页面渲染命令。未安装或写入新的渲染软件。
- 结论：当前可执行环境没有可用的完整页面渲染方式；需要用户在桌面 PowerPoint 中导出 PDF。仅检查嵌入 PNG 或 XML 对象坐标不能代替整页视觉检查。

## 用户手动导出步骤

请分别对两个原件执行下列操作，保持 PPTX 不变：

1. 在 Windows 桌面 PowerPoint 中打开文件：
   - Codex：`F:\大学\大三上\Harness评测-交付\runs\自动化\2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96\artifacts\outputs\stock_analysis.pptx`
   - 豆包工作：`F:\大学\大三上\Harness评测-交付\runs\review\mac-pending-batch-log-20261211\recovered\outputs\DoubaoWork\TheAgentCompany\stock-analysis\stock_analysis.pptx`
2. 选择 **文件 → 导出 → 创建 PDF/XPS**（也可用“另存为”选择 PDF）。在“选项”中选“幻灯片”，范围选“全部”，不要选择备注页/讲义。
3. 分别保存到：
   - Codex：`F:\大学\大三上\Harness评测-交付\runs\review\stock-analysis-scorer-v02-20261212\codex-media\codex-stock-analysis.pdf`（应为 6 页）
   - 豆包工作：`F:\大学\大三上\Harness评测-交付\runs\review\stock-analysis-scorer-v02-20261212\doubao-media\doubao-stock-analysis.pdf`（应为 5 页）
4. 不要保存回源 PPTX。完成后告知我；后续复核会记录 PDF 哈希、页数和渲染来源，再逐页查看裁切、文字框重叠、对象越界及缩放后的可读性。

## 面板中有产物但未评分的项目

当前没有同时满足“准入未排除、运行与关联有效、存在固定可执行评分口径”的未评分产品产物。如下项目保留未评分/排除状态，不补分：

| 项目 | 已有关联产物 | 处置依据 | 当前状态 |
|---|---|---|---|
| SpreadsheetBench 58296 | WorkBuddy tc1/tc2、豆包工作 tc1/tc3 共四份 | 最新静态诊断候选 v02 的 9/9 静态校准通过，但它始终输出 `score=null`；Excel COM 仍报 `0x80070520`，没有可验证的公式重算。WorkBuddy tc2 还有输入差异，四例的隔离/实际附件关联不足。见 `runs/review/spreadsheetbench-58296-scorer-v02-20261212/README.md`。 | 准入排除；四份均不评分、不记 0。 |
| SpreadsheetBench 469-9 | 元宝 tc1–tc3 三例产物；Codex、豆包的单例历史结果已评分 | Mac 元宝回收目录存在三份工作簿；当前面板/归因记录说明借贷映射语义未定义，各 Harness 状态不用于能力比较。固定比较器只能算出值差，不能消解题意。 | 元宝三例不新增分数；整题保持能力比较排除。 |
| SpreadsheetBench 115-31 | Codex 三份旧版产物 | 旧题面/答案版本，不适用于当前统一版本；当前题面与答案冲突。 | 当前版本排除；历史结果不迁移。 |
| TheAgentCompany 报价题 | Codex 唯一关联 CSV 已有条件检查 | SSD `1.92 TB` 下限/精确规格口径未定；已有 local-0.3-conditional 结果为 `ambiguous`，不作无条件分。 | 题目排除；保留条件结果。 |
| TheAgentCompany Excel 格式 · 元宝 | `respondent_counts.xlsx`，SHA-256 `3749dd5a4d7b3d53e035bc6625aba10811d60b9e76174277fa5210f6d3347859` | run 已完成并回收文件，但原件 `custom.xml` 有未声明的 `vt` 前缀，独立 XML 解析也失败。归因到产品可见交付文件异常；桌面 Excel/LibreOffice 是否可自动修复仍未知。修复诊断副本不能替代原件评分。 | 原件 blocked，不记 0；未确认可打开性前不评分。详见 `runs/review/theagentcompany-excel-stock-anomaly-review-20261212/README.md`。 |
| TheAgentCompany stock-analysis · Codex | 三件原始产物；v0.2 确定性检查已有记录 | CSV 精确比较失败；PPTX 页结构通过。图内裁切/拥挤已见，但整页布局尚未渲染，暂不生成本地 8 分总分。 | 页面级渲染待完成；其余既有结论不变。 |

Mac 候选批次的 25 份可评分 SpreadsheetBench 单例已按固定官方比较器评分（25/25 单例通过，仍是候选探索）；未评分的 58296 四件已在上表按准入与有效性排除。产品执行 allowlist 仍没有本轮可启动的未评分项目。三份已准入 synthetic-local 包尚无产品运行，不存在待评分产物。

## 面板与记录

当前 `dashboard/workflow-data.js` 已区分 Codex 图内问题、对象边界结果及整页渲染未验证；豆包 7/8 与“完整布局待核”亦已分开。本次只追加本报告的证据入口，不改分数和其他题目状态。原评分、运行记录和 PPTX 均保持不变。

## 2026-12-12 续核

- 再次检查预期 PDF 路径，Codex 与豆包 PDF 仍均不存在；没有可用桌面渲染端点或替代渲染器。PowerPoint COM 不重试。人工导出源、目标路径及 PowerPoint 步骤如上，待用户完成后再检查 hash、页数和每页布局。
- 对既有图内裁切/拥挤、Codex 直接对象未越界和“完整渲染未验证”继续分开记录。未新增评分项；豆包图表 `5/5`、讲稿 `2/2` 和本地总分 `7/8` 不变。
- 另选已校准的 `sde-create-sqlite-database` synthetic-local-0.1.0 作为下一道产品侧准备候选；产品输入复制、隔离边界和产物回收合同见 `runs/review/theagentcompany-sqlite-candidate-preflight-20261212/README.md`。当前执行 allowlist 仍为 `empty_allowlist`，运行前置条件不满足，因此没有启动 Codex smoke、产品任务或评分。
- 面板新增此续核记录入口；SQLite 题目详情增加产品侧准备记录入口。仅添加证据链接，没有改题目状态、计分或执行矩阵。
