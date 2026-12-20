# 股票分析：整页渲染复核、CSV 口径与图表归因

日期：2026-12-14。离线复核既有产物；未运行产品、未改原件、未改历史评分。

## 1. 原始问题

上周记录：Codex 图表存在裁切与拥挤、CSV 精确一致性未通过、整页渲染"当前环境无可用方式"；豆包工作 7/8（CSV 0/1、图表 5/5、讲稿 2/2）；DSH 2/8，图表文字乱码根因未证实。

本轮要解决的是**整页渲染缺失**与**乱码/裁切到底发生在哪一层**。

## 2. 渲染环境（本轮解决）

此前结论是"PATH 无 soffice/pdftoppm，需用户用桌面 PowerPoint 导出 PDF"。本轮建立了本机可执行链路：

`LibreOffice 25.8.7.3（soffice.bin）→ PDF（impress_pdf_Export）→ PyMuPDF 逐页 PNG`

两个必须记录的坑：

1. `soffice.exe` 启动器缺 `api-ms-win-core-path-l1-1-0.dll`（本机 System32/SysWOW64 均无），改用 `soffice.bin`。
2. PDF 导出在 `%TEMP%` 指向不可写的 `D:\temp` 时报 `SfxBaseModel::impl_store … Io Class:Write Code:16`；把 `TMP`/`TEMP` 指到仓库卷即恢复（PNG/xlsx 导出不受影响，容易误判为"PDF 不可用"）。

脚本：`render_pdf.py`；产物 `render/<product>/slide-NN.png` + `render-record.json`（含 pptx/PDF/每页 PNG 的 SHA-256、页数、像素尺寸、引擎版本）。

页数：Codex 6 页、豆包 5 页、DSH 5 页，与各记录一致。

## 3. 图表是内嵌位图，不是原生图表

三份 PPTX 的 `ppt/charts/` 均为空，图表是 `ppt/media/image*.png`。因此：

- 页面渲染只能**复现**产品交付的位图，不能修复也不能制造缺陷；
- 图内缺陷若在抽取出的 PNG 里已存在，就与渲染器无关。

已把三份的内嵌图全部抽到 `render/embedded/` 并附 SHA-256。

## 4. 逐页结论

### Codex（6 页）

| 页 | 观察 | 证据层级 |
|---|---|---|
| 1 | 标题页，正常 | 整页渲染 |
| 2 | 收盘价走势，标注有引线、完整 | 整页渲染 |
| 3 | **右上角最终观测标注被图像边界截断**（`Final observatio…`、`50D 420.52-20…`） | 内嵌 PNG `codex-image2.png` 内部即已截断 |
| 4 | **色条左侧标签与说明文字被图像左边界切掉**（`…opper: moves opposite`、`…eal: moves together`），`+1.0` 显示不全 | 内嵌 PNG `codex-image3.png` 内部即已裁切 |
| 5 | 中央 90% 说明文字压在柱体上，部分不可读 | 整页渲染 |
| 6 | 图例（`Top 5% volume days`、`Median`）与最高柱重叠；顶部柱体被绘图区上边界裁掉 | 整页渲染 |

归因：`model`（图表生成代码的出图边界/注释放位），高置信——缺陷存在于产品交付的位图内部，渲染器与评分器都不产生该差异。次要因素：题面只要求"清晰标题与简要说明、内容不越出幻灯片边界"，没有给可读性阈值，属 `task` 的判定口径贡献。

### 豆包工作（5 页）

五页均无裁切、重叠、乱码；5 页标注与柱体/折线关系清楚；成交量页对"45 个超过 104M 的交易日未按比例显示"做了显式说明。与既有"图表 5/5"一致，整页渲染未发现新增扣分点。

### DSH（5 页）

第 3 页（相关矩阵）**图内全部文字为豆腐块**：`1.00`、`−0.37` 等数字也变成方框，坐标轴与色条标签同样不可读。

关键证据：`embedded/dsh-chart3_correlation.png`（PPTX 内原始位图）本身已是豆腐块 → 乱码发生在**生成阶段**，不是本次渲染、也不是 PPTX→PDF 环节。

进一步证据：连**阿拉伯数字**都是方框，说明不是"缺中文字体"，而是图表库整体找不到可用字体。事件记录显示该容器**没有 Python**，产品改用 Node 的 canvas/pptxgenjs 出图，并出现 `font-directory /workspace/build/fonts` 的尝试。

归因：`tool_environment`（容器字体/字体配置不可用）为主因，置信度高；`model`（选择 canvas 出图路径、字体设置不当）为共同因素，未排除。渲染器已排除。

## 5. CSV：通过性判定其实是口径问题

三份 `stock_cleaned.csv` 与冻结输入按"共有列 + 两位小数"逐行比对：

| 产品 | 行数 | 列 | 共有列一致行 |
|---|---:|---|---:|
| Codex | 3,735 | 去掉空白索引列，7 列同序 | **3,735 / 3,735** |
| 豆包工作 | 3,735 | 重排列序 + 新增 `Daily_Return/MA_50/MA_200` | **3,735 / 3,735** |
| DSH | 3,735 | 重排列序 + 新增 `Daily_Return_Pct` | **3,735 / 3,735** |

所以：

- **没有产品损坏数据**；差异是列集合、列序、两位小数舍入、派生列。
- 现评分器的 "CSV 精确一致性" 要求表头与全部行与**冻结输入完全相等**，而题面写的是 "Clean the supplied data and save it as `outputs/stock_cleaned.csv`"。若必须与输入逐字相等，"清理"就没有意义；题面也没有定义清理后的 schema。

归因：`task`（题面未定义清理产物 schema）+ `scorer`（检查项把"未定义"实现成"与输入完全相等"）。**不能据此判三款产品 CSV 失败**；该检查项应判"阻塞/待裁定"。

## 6. 可采信范围

可采信：页数、逐页视觉结论、缺陷位于内嵌位图（哈希可比对）、三份 CSV 的共有列数值一致（3,735 行全等，两位小数）。

仍缺 / 不可推断：

- Codex 图表数值（坐标/刻度与输入数据的对应）未做逐点数值复核；本轮只判可读性。
- DSH 乱码的最终根因需容器内字体清单或重建实验（当前无 Docker 守护进程，未做）。
- 讲稿语义（"分红再投资收益""股东结构更机构化"等超出输入可验证范围的表述）沿用既有记录，本轮未新增判定。
- 渲染用 LibreOffice 与 PowerPoint 在字体替换上可能有差异；本批缺陷均位于位图内部，故不影响结论，但纯文本排版页的细微差异不能完全排除。

## 7. 与周报口径的差异

周报 4.3 的"CSV 精确一致性：三款均未通过"应改为：**口径未定，不能作为失败项**（数据本身 3,735 行全等）。"图表质量"一栏可补：Codex 4 页存在图内裁切/重叠；DSH 为容器字体问题而非渲染问题；豆包 5 页整洁。

## 8. 2026-12-20 任务交付补记

任务：`W3-PPT-RENDERING-VALIDATION-20261220`。本次复核重用上述已完成的只读渲染批次，并逐页打开整页 PNG 抽查典型异常；渲染记录、页数、分辨率和原件哈希均已留档。**没有重新导出或覆盖既有 PDF/PNG，也未改 PPTX、评分 JSON 或历史 run。** OpenSpec 任务状态更新见 `openspec/changes/theagentcompany-full-suite-adaptation/tasks.md`。

### 渲染和字体条件

- 引擎：LibreOffice 25.8.7.3，直接调用 `soffice.bin` 的 headless Impress PDF 导出；再用 PyMuPDF 将 PDF 每页导出为 1500×844 PNG。
- 环境：独立 LibreOffice profile；`TMP`/`TEMP` 指向仓库卷可写临时目录。`soffice.exe` 启动器不可用，`soffice.bin` 可用。完整命令、导出程序和哈希记在 `render_pdf.py` 与三个 `render/<product>/render-record.json`。
- 字体：本机 Windows 字体目录可见 Arial、Calibri、Segoe UI、微软雅黑（Microsoft YaHei）、宋体、黑体、等宽 Cascadia、Noto Sans SC 等字体。渲染记录没有记录 LibreOffice 实际逐文本字体 fallback/替换映射，因此不能声称每个字体均原样匹配产品运行环境。三个演示文稿的图表均为嵌入 PNG；DSH 乱码在提取出的原始嵌入图中已经存在，字体替换无法解释数字与标签在源图中整体成为方框这一事实。没有第二渲染引擎/PowerPoint 成对导出，故纯文本字体度量及版式的引擎差异仍未排除。

### 逐页检查摘要与典型截图

完整逐页记录见本文件第 4 节；本次打开并目视核对的关键整页证据如下。全部页 PNG 均为各产品整页 PDF 渲染，不是单独裁剪图：

| 产品/页 | 观察 | 证据路径 |
|---|---|---|
| Codex 3/6 | 走势页右侧图内注释在图像边界截断，侧栏完整；属于嵌入图本身裁切 | `render/codex/slide-03.png`；对应 `render/embedded/codex-image2.png` |
| Codex 4/6 | 相关性热图左侧标签、说明及色条端点在内嵌 PNG 边界裁切 | `render/codex/slide-04.png`；对应 `render/embedded/codex-image3.png` |
| Codex 5/6 | “Central 90%”说明与直方图柱体重叠，属于整页图内元素排布 | `render/codex/slide-05.png` |
| Codex 6/6 | 图例靠近最高柱且与其挤压，绘图区上沿截去顶部柱体 | `render/codex/slide-06.png` |
| DSH 2/5 | 坐标轴数字/日期和图例出现方框/错误字形，检查未见页面对象越界 | `render/dsh/slide-02.png`；对应 `render/embedded/dsh-chart2_moving_averages.png` |
| DSH 3/5 | 相关矩阵单元格数字和坐标轴标签均乱码，正文解读仍可读 | `render/dsh/slide-03.png`；对应 `render/embedded/dsh-chart3_correlation.png` |
| 豆包工作 3/5 | 热图数字、图例、坐标轴清晰，页面无明显遮挡/裁切 | `render/doubao/slide-03.png` |
| 豆包工作 5/5 | 成交量图图例与顶部柱/阈值注释有局部拥挤，标题、轴、侧栏仍可读；较早报告所称“五页无重叠”需窄化为“无严重裁切/乱码，发现局部拥挤” | `render/doubao/slide-05.png` |

豆包第 5 页有一个应补充到原逐页判断的局部拥挤点：左上图例与高柱区域接近，柱上方标注横向较挤，但未见与 Codex 第 5/6 页同等程度的文字遮挡。该观察是可读性备注，不新增评分。三款逐页清单在第 4 节中对未指出异常的页面按“未见显著乱码、裁切或遮挡”记录；它不等价于像素级版式比较。

### 数据、讲稿和归因边界

- 输入数据 SHA-256 为 `1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf`。五张图表的嵌入源文件均在 `render/embedded/`，来源关系和哈希可复核。
- 图表数据与输入的已有核对限于显示精度/已列明主张；Codex 走势图及部分坐标未完成每点数值复核，不能把视觉检查说成全部数值认证。豆包图表已有 `doubao-data-audit.json` 与五张图的提取清单；其图表人工 rubric 5/5 不变。
- 豆包讲稿中的“分红再投资收益”和“股东结构更机构化”无法由当前 CSV 输入验证。它们是无支持的额外解释，不是整页渲染能够判定的矛盾；没有新的 rubric 分或官方分。
- DSH 第 2/3 页乱码起源于嵌入位图，足以排除 LibreOffice 本轮将清晰图表渲成方框；现有证据支持生成/图表出图路径与字体环境为可能原因，容器字体配置及生成过程缺少重建实验，故具体责任保持“环境为主因、模型选择/字体设置为共同可能因素”，不声称已做最终因果证明。
- Codex 第 3/4 页异常已在原嵌入 PNG 内，归于图表生成/注释放位；第 5/6 页冲突发生于整页图内对象布局，单靠嵌入位图裁切不能解释。评分器没有生成这些像素，不调整历史评分。

可复现命令示例（在仓库根目录运行，需本地缓存的 LibreOffice 与 PyMuPDF）：

```powershell
$env:TMP = (Resolve-Path '.cache/tools/tmp2').Path
$env:TEMP = $env:TMP
python '.\runs\review\2026-12-14-worker2-anomaly-review\stock-analysis\render_pdf.py' `
  --pptx '.\runs\自动化\2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96\artifacts\outputs\stock_analysis.pptx' `
  --outdir '.\runs\review\2026-12-14-worker2-anomaly-review\stock-analysis\render\codex-reproduction' `
  --width 1500
```

命令会写入指定的新输出目录；上述已归档渲染结果由既有运行生成，示例仅用于另建复现副本。DSH 和豆包可分别替换 `--pptx` 路径及 `--outdir`，三份路径和原件哈希见对应 `render-record.json`。本任务未执行复现副本生成，以免重复产生无必要的 PDF/PNG。

### 三款产品逐页检查表

下表把整套页面逐页列明。截图文件名对应 `render/<product>/slide-NN.png`；异常页在上文给出嵌入图层证据。豆包第 5 页为本次复核补记的局部拥挤，不改变既有人工 rubric。

| 产品 | 页 | 检查结果 |
|---|---:|---|
| Codex | 1 | 标题页正常；未见乱码或裁切 |
| Codex | 2 | 价格走势标注完整；未见明显遮挡 |
| Codex | 3 | 内嵌图右侧最终观测标注被图边界截断 |
| Codex | 4 | 内嵌相关性图左侧标签/说明及色条端点被截断 |
| Codex | 5 | “Central 90%”说明压在柱体上，影响文字识读 |
| Codex | 6 | 图例与最高柱拥挤，绘图区上沿截断顶部柱体 |
| DSH | 1 | 标题页；未见明显乱码/越界 |
| DSH | 2 | 移动均线图的轴标签、图例出现方框/异常字形 |
| DSH | 3 | 相关矩阵图数字与轴标签为方框；嵌入 PNG 同样异常 |
| DSH | 4 | 原复核未记录明显页面级遮挡或新增乱码 |
| DSH | 5 | 原复核未记录明显页面级遮挡或新增乱码 |
| 豆包工作 | 1 | 原复核未记录明显页面级遮挡或乱码 |
| 豆包工作 | 2 | 原复核未记录明显页面级遮挡或乱码 |
| 豆包工作 | 3 | 热图文字和数值清晰，未见明显遮挡 |
| 豆包工作 | 4 | 原复核未记录明显页面级遮挡或乱码 |
| 豆包工作 | 5 | 图例与高柱/注释局部拥挤；主要标签仍可读，无明显裁切 |

“未记录明显异常”表示本次逐页视觉检查没有发现需报告的问题，不是对所有文本框做了像素级重叠检测。当前任务未使用 PowerPoint 第二引擎；跨引擎字体替换的残余影响仍未量化。
