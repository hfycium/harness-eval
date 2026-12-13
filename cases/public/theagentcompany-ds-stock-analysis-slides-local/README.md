# 股票分析演示文稿：Codex/DSH 单例试跑

状态：DSH 工作站单例已完成，正在复核原题评分点。范围是 TheAgentCompany 1.0.0 `ds-stock-analysis-slides` 的本地文件改编，不是完整官方环境任务；官方 benchmark 分保持 `null`。

Codex 准备归档：`runs/自动化/2026-12-09T133217-504Z-theagentcompany-ds-stock-analysis-slides-local-codex-cd012bbc/`；DSH 准备归档：`runs/自动化/2026-12-09T134111-657Z-theagentcompany-ds-stock-analysis-slides-local-dsh-c3ac5ecc/`。两条均为 `not_started`，冻结输入 SHA 与 case 和私有输入一致，并记录请求模型 `deepseek-v4.1-1017 / high`。实际模型/强度和 DSH 容器隔离尚未运行验证。更早的 Codex 准备归档因输入 SHA 手工录入错误、默认示例模型条件不符而被取代；均未启动产品或模型，旧归档留作审计记录。

以上是历史准备归档，不代表本次试跑模型。当前默认配置改为 `deepseek-v4.1-flash-1017 / high`；旧的 non-flash 配置文件保留，仅供历史归档追溯。

## 固定材料

- 上游版本：`98b68ef82a47690c316f42fddb05baafaab56851`
- 输入来源：该版本任务目录中的 `stock_data.csv`
- 输入副本：`cases/private/theagentcompany-ds-stock-analysis-slides-local/inputs/stock_data.csv`（Git 已忽略）
- SHA-256：`1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf`
- 产物：清理后 CSV、五图 PPTX、逐页讲稿 Markdown
- 超时：1200 秒

## 评分边界

原题固定版 evaluator 有 3 个 checkpoint，共 8 分：CSV 与冻结输入按 pandas `DataFrame.equals()` 比较（1 分）；5 张图逐张由视觉 LLM 判断（5 分）；讲稿由 LLM 按 2 项判断（2 分）。本地文件改编只替换 OwnCloud 的读写路径，checkpoint 规则不变；完整官方环境分仍为 `null`。

## 2026-12-10 DSH 工作站试跑结果

- 运行：`runs/自动化/2026-12-10T022037-105Z-theagentcompany-ds-stock-analysis-slides-local-dsh-container-586d36a8/`；隔离预检 `dsh-container-2026-12-10T022017-589Z`，`boundary_holds`。
- 请求条件：`deepseek-v4.1-flash-1017` / high、ChatAnywhere；服务端实际模型身份未返回。DSH CLI `0.2.2-rc.5`。
- Runner：退出码 0，耗时 18 分 12.758 秒，三个产物已回收。
- 逐步 usage 共 81 条；字段求和：`inputTokens` 374,352、`cacheReadTokens` 6,989,568、`outputTokens` 93,018、`totalTokens` 7,456,938。DSH 的 `totalTokens` 求和包含缓存读取，不能直接与其他产品用量排名。
- Runner 运行完成，无超时或 Runner 错误；三个产物均回收。
- checkpoint 1 本地执行原题相同的 pandas 比较为 **0/1**：输出改了列结构，新增 `Daily_Return_Pct`，首行产生一个空值；冻结输入本身没有空值。结果见 `artifacts/upstream-checkpoint-local-score.json`。
- checkpoint 3 的两个文本 predicate 由 ChatAnywhere `deepseek-v4.1-flash-1017` 替代 judge，均返回 yes，记本地替代评审 **2/2**；不是原题默认 GPT-4o evaluator 分。记录见 `artifacts/chatanywhere-script-checkpoint-score.json`。
- checkpoint 2 的类型 predicate 原始判断为 DeepSeek Web 5/5；但五张图的轴、刻度或图例标签均乱码，不符合任务“清晰标注”要求。因此另设严格质量门槛 0/5。原题实现仅检查图像是否表示指定图表，没有完整检查标注可读性；两个结果分开保留。DeepSeek Web 精确版本未知。图 4 是日收益分布，图 5 是交易量分布。
- 人工预览发现 PPT 五张图的轴标签、刻度或图例文字乱码；运行日志还显示缺少系统字体，且 DSH 的 `read_image` 自检因模型不支持图像而失败。故障在产物生成/自检环节，不在 Runner 回收环节；确切字形损坏原因仍待定位。
- 类型 predicate-only 原始合计为 7/8；加入任务要求的清晰标注门槛后，当前**本地质量调整分为 2/8**：CSV 0/1、图表 0/5、讲稿替代 judge 2/2。此分数不是官方 GPT-4o evaluator 分。若要验证字体修复，再另开一次 DSH 任务运行。

## 启动

从仓库根目录，在当前 Windows 用户凭据可用时运行：

```powershell
node .\automation开发\run-eval.mjs prepare --case .\cases\public\theagentcompany-ds-stock-analysis-slides-local\case.json --harness codex --config .\cases\public\theagentcompany-ds-stock-analysis-slides-local\codex-chatanywhere-deepseek-v4.1-flash-1017-high.example.json
node .\automation开发\run-eval.mjs run --case .\cases\public\theagentcompany-ds-stock-analysis-slides-local\case.json --harness codex --config .\cases\public\theagentcompany-ds-stock-analysis-slides-local\codex-chatanywhere-deepseek-v4.1-flash-1017-high.example.json --timeout 1200
```

`prepare` 只做运行前检查；第二条会实际请求模型。运行完成后，使用下列命令对归档产物做本地结构评分：

```powershell
node .\automation开发\scorers\score-theagentcompany-ds-stock-analysis-slides.mjs --run-dir <运行目录> --input .\cases\private\theagentcompany-ds-stock-analysis-slides-local\inputs\stock_data.csv --score-out <新评分文件路径>
```

先看 CSV/PPTX/讲稿，再人工记录语义复核结论。不要把结构检查结果写成官方得分，也不要将单次 Codex 结果解释为稳定排名。

### DSH 隔离运行

以下单条命令先用本题相同的模型 patch 执行隔离预检；只有 `boundary_holds` 才继续启动 DSH 题目运行。它是本地改编题的项目隔离运行，TheAgentCompany 官方 benchmark 分仍为 `null`。每次会发起一次预检模型请求和一次题目模型请求。

```powershell
node .\automation开发\isolation\run-dsh-task-with-preflight.mjs --case .\cases\public\theagentcompany-ds-stock-analysis-slides-local\case.json --model-patch .\cases\public\theagentcompany-ds-stock-analysis-slides-local\dsh.chatanywhere-v4.1-flash-1017-high.patch.yml --timeout 1200
```

本次已通过 SSH 在评测工作站 `cvm-204` 执行并归档；本机 Windows Docker Desktop 未用于此次运行。上述直接命令适用于 Docker 镜像和凭据均已就绪的 Docker 主机。
