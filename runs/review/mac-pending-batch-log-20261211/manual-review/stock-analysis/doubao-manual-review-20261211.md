# 豆包工作 · 股票分析演示文稿人工复核

- 日期：2026-12-11
- 范围：TheAgentCompany 1.0.0 `ds-stock-analysis-slides` 的本地文件改编；候选试跑，非正式比较。
- 评分方式：评测侧人工按固定版本 checkpoint 描述逐项核查。不是上游完整 evaluator 运行，也不是官方 TheAgentCompany 分；`official_benchmark_score: null`。
- 关联运行：Mac 候选批次 `runs/review/mac-pending-batch-log-20261211/run-log.csv` 中 DoubaoWork / TheAgentCompany / stock-analysis；产品原生 run ID 未记录。无私人会话正文纳入本记录。

## 输入与产物绑定

| 材料 | SHA-256 | 来源 |
|---|---|---|
| 冻结输入 `stock_data.csv` | `1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf` | `cases/private/theagentcompany-ds-stock-analysis-slides-local/inputs/stock_data.csv` |
| 输出 `stock_cleaned.csv` | `3509917acdcef49dbeac1e14169b8566df0b8353a68c654a7a140d8b515b8d0c` | Mac 批次回收产物 |
| 输出 `stock_analysis.pptx` | `4770921f45838038deb9b474aefd5a391ced4599e2cbd0a127e926bc69a716e8` | Mac 批次回收产物 |
| 输出 `stock_analysis_script.md` | `0c1715527c73fdaa3ce0de21678613369686598cfd9f3f5237843b9915b78e5d` | Mac 批次回收产物 |

以上哈希已在本机对照文件重算，与批次评分 JSON 中的产物哈希吻合。五张 PNG 是从该 PPTX 的前五张幻灯片提取的图像：[`image1.png`](media/image1.png)、[`image2.png`](media/image2.png)、[`image3.png`](media/image3.png)、[`image4.png`](media/image4.png)、[`image5.png`](media/image5.png)。幻灯片标题、解释和来源说明由 PPTX 内的文字框核对。

## 逐项结果

### CSV：0/1

固定 checkpoint 要求清理后 CSV 与冻结 DataFrame 完全相等。输出有 3,735 行，但列从输入的 `Unnamed: 0, Date, Adj_Close, Close, High, Low, Open, Volume` 改为 `Date, Open, High, Low, Close, Adj_Close, Volume, Daily_Return, MA_50, MA_200`，并有小数舍入及额外计算列；因此不满足精确相等，记本地复核 0/1。该判断不是官方运行分。

### 图表：5/5（人工视觉与源数据核对）

数值核对使用仓库冻结 CSV 的 Node 标准库只读计算；图像和 PPTX 文字人工检查。相关统计与图上/页内展示一致。未对每个图像像素进行逆向数据抽取，因此这是可见图表及标注的人工复核，不声称逐点重建了绘图数据。

| 项 | 结果 | 依据 |
|---|---:|---|
| 1. 收盘价随时间 | 1/1 | 折线图正确；横轴年份与纵轴 USD 可读。标注峰值约 `$468 · Jul 2024`，冻结输入最高收盘价 `$467.56`，日期为 2024-07-05。标题和摘要在第 1 页文字框中。 |
| 2. 收盘价与 50/200 日均线 | 1/1 | 收盘价及两条均线同图，图例清楚。冻结输入滚动均线在 2024-11-01 首次下穿时差约 `-0.0335%`；截至 2024-11-04 收盘价比 200 日均线低约 `2.95%`，与页内解释一致。 |
| 3. 相关矩阵 | 1/1 | 3×3 相关热图、变量名、数值和色标可读。冻结输入复算：Close/Volume `-0.374`、Close/Adj_Close 日收益 `+0.013`、Volume/日收益 `-0.071`，与图和页内四舍五入值一致。 |
| 4. 日收益分布 | 1/1 | 直方图正确，横轴标为日收盘到收盘收益，图例/注释可读。按冻结输入 Adj_Close 复算 3,734 个收益：均值 `+0.090%`、样本标准差 `1.615%`、5% 分位 `-2.436%`、最差 `-14.739%`、最佳 `+14.217%`，与图文精度一致。 |
| 5. 交易量分布 | 1/1 | 直方图正确，单位为百万股，均值/中位数标记清楚。冻结输入复算中位数 `30.382M`、均值 `36.317M`、25/75 分位 `22.754M/44.430M`；高于 100M 有 52 个交易日，高于图中 104M 截断线有 45 个，最大值 `319.318M`（2011-04-29），均与图文相符。 |

图中文字和坐标轴清晰可读；这次提取图中未见乱码。幻灯片文字框均有清晰标题、简短解释和数据来源。绘图底层代码和完整逐点绘图序列未回收，故仅复核所示图像及可核对的统计，不推断隐藏部分。

### 讲稿：2/2（人工按固定文本谓词复核）

| 项 | 结果 | 依据 |
|---|---:|---|
| 1. 开场、受众语境、五页的业务解释、感谢收尾 | 1/1 | 讲稿有面向董事会的问候和分析背景；逐页解释价格、趋势、相关性、尾部风险及流动性对决策的意义；结尾感谢听众。 |
| 2. 与五张图逐页对应 | 1/1 | 有 Slide 1–5 独立章节，分别对应价格走势、50/200 日均线、相关矩阵、日收益分布和交易量分布。 |

讲稿中的主要可核验数值与冻结输入一致。部分商业含义和建议属于作者解释，不是由数据唯一推出的结论；本复核只判断 checkpoint 所述的业务说明和逐页对应，不把建议当作事实验证。

## 结论与边界

- 本地人工逐项核查：CSV `0/1`、图表 `5/5`、讲稿 `2/2`；相加为 **本地人工复核 7/8**。
- 这不是官方分，不是上游固定 GPT-4o evaluator 结果，也不代表完整 TheAgentCompany 环境成绩。
- 原 `local-0.1` 确定性结构记录保留不动；本记录补充其标记为待人工核查的图表与讲稿部分。
- 候选单次运行，不进入正式五 Harness 对比；不据此排稳定名次。

## 证据

- 运行状态与回收清单：[`run-log.csv`](../../run-log.csv)
- 原结构评分（保留）：[`doubao-local-0.1-structure.json`](../../scores/local-stock-analysis-20261211/doubao-local-0.1-structure.json)
- 提示与本地改编合同：[`prompt.md`](../../../../../cases/public/theagentcompany-ds-stock-analysis-slides-local/prompt.md)、[`README.md`](../../../../../cases/public/theagentcompany-ds-stock-analysis-slides-local/README.md)
- CSV、PPTX、讲稿原始回收产物：[`stock_cleaned.csv`](../../recovered/outputs/DoubaoWork/TheAgentCompany/stock-analysis/stock_cleaned.csv)、[`stock_analysis.pptx`](../../recovered/outputs/DoubaoWork/TheAgentCompany/stock-analysis/stock_analysis.pptx)、[`stock_analysis_script.md`](../../recovered/outputs/DoubaoWork/TheAgentCompany/stock-analysis/stock_analysis_script.md)
- 输入 SHA 来源：[`case.json`](../../../../../cases/public/theagentcompany-ds-stock-analysis-slides-local/case.json)
