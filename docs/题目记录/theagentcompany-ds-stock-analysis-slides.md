# TheAgentCompany `ds-stock-analysis-slides` 题目档案

更新：2026-12-10。状态：**DSH 本地改编单例已运行；本地质量调整分 2/8（CSV 0/1、图表 0/5、ChatAnywhere DeepSeek 讲稿 2/2）。DeepSeek Web 的图表类型判断原始值为 5/5，但标签不可读，未满足完整任务要求。不是固定 GPT-4o evaluator 分，也不是官方环境正式评测。**

## 选题与改编

从面板“待试跑”的 TheAgentCompany 静态候选中选出本题，因为固定 1.0.0 源码包含可复现的 `stock_data.csv`，可在不搬运私人工作站资料、不启动完整模拟公司服务的条件下准备单题。本地改编将 OwnCloud 输入和输出目录替换为固定附件 `inputs/stock_data.csv` 与 `outputs/`；任务要求仍包括数据清理、五类图表、五页演示文稿和逐页讲稿。

| 项 | 值 |
|---|---|
| 基准 / 版本 | TheAgentCompany `1.0.0`，commit `98b68ef82a47690c316f42fddb05baafaab56851` |
| 题目 ID | `ds-stock-analysis-slides` |
| 原题路径 | `workspaces/tasks/ds-stock-analysis-slides/task.md` |
| 固定输入 | `cases/private/theagentcompany-ds-stock-analysis-slides-local/inputs/stock_data.csv` |
| 输入 SHA-256 | `1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf` |
| 题包 | `cases/public/theagentcompany-ds-stock-analysis-slides-local/` |
| 产物 | `outputs/stock_cleaned.csv`、`outputs/stock_analysis.pptx`、`outputs/stock_analysis_script.md` |
| 本地检查器 | `automation开发/scorers/score-theagentcompany-ds-stock-analysis-slides.mjs` |
| Codex 运行配置 | `cases/public/theagentcompany-ds-stock-analysis-slides-local/codex-chatanywhere-deepseek-v4.1-1017-high.example.json`，请求 `DeepSeek v4.1-1017 / high` |
| Runner 准备归档 | `runs/自动化/2026-12-09T133217-504Z-theagentcompany-ds-stock-analysis-slides-local-codex-cd012bbc/`，状态 `not_started` |
| DSH 本地试跑配置 | `cases/public/theagentcompany-ds-stock-analysis-slides-local/dsh-chatanywhere-deepseek-v4.1-1017-high.example.json`，请求 `DeepSeek v4.1-1017 / high` |
| DSH Runner 准备归档 | `runs/自动化/2026-12-09T134111-657Z-theagentcompany-ds-stock-analysis-slides-local-dsh-c3ac5ecc/`，状态 `not_started` |
| 官方分 | `null`；没有运行官方 task image/evaluator |

准备过程中发现并修正了两项配置问题：case 初次手工录入的 SHA-256 末位错误；默认 Codex 示例配置请求 `deepseek-v4.1-flash-1017`，与项目指定的 `deepseek-v4.1-1017 / high` 不同。最终准备归档的 case、输入哈希和请求模型一致。早期准备归档 `runs/自动化/2026-12-09T132707-487Z-theagentcompany-ds-stock-analysis-slides-local-codex-57ef36ec/`、`runs/自动化/2026-12-09T132832-625Z-theagentcompany-ds-stock-analysis-slides-local-codex-96c8bd83/` 和 `runs/自动化/2026-12-09T132956-214Z-theagentcompany-ds-stock-analysis-slides-local-codex-8d768b50/` 均保留为 superseded 记录；均未产品或模型调用。

## 评分口径

原题 evaluator 有 3 个 checkpoint，共 8 分：CSV pandas `DataFrame.equals()` 1 分，五张图视觉 LLM 检查 5 分，讲稿 LLM 检查 2 分。本地结构检查器只检查输入哈希、CSV 相等、PPTX 页数/图文及讲稿分节；其结构状态不代替 checkpoint 分数。

以下内容仍由原题 evaluator 评审：五张图的类型与内容、讲稿是否满足原文条件。完整官方环境 benchmark 分仍为 `null`；本地改编结果只可按固定 checkpoint 复现单独报告。

## 2026-12-10 DSH 评分复核

- checkpoint 1 的官方源码使用 `pandas.DataFrame.equals()`。在冻结输入和归档 CSV 上执行同一比较，结果为 **0/1**：输入 shape 为 3735×8、空值 0；输出为 3735×8、空值 1，列内容不同且新增 `Daily_Return_Pct`。
- checkpoint 3 的两个文本 predicate 用 ChatAnywhere `deepseek-v4.1-flash-1017` 替代 judge 均返回 yes，为本地替代评审 2/2；不等同原题默认 GPT-4o 结果。评分记录见运行归档 `artifacts/chatanywhere-script-checkpoint-score.json`。
- checkpoint 2 原始图表类型 predicate 由用户使用 DeepSeek Web 判为 5/5；精确模型版本未知。但五张图标签均不可读，不满足题面“clearly labeled”，所以本地严格质量门槛记 0/5。评语中图 4/5 名称混淆；实际图 4 是日收益分布，图 5 是交易量分布。原题 evaluator 对图片的实现没有完整检查标签可读性，故保留其类型判断和本地质量门槛两个口径。
- 人工预览发现五张图的部分标签乱码。日志显示运行环境缺少系统字体；DSH 的图像自检返回 `IMAGE_UNSUPPORTED_MODEL`。Runner 本身无错误，退出码 0。评分应该对既有产物重跑，不需要重跑本次产品运行；若修复模型/环境后要测修复效果，则应新建一次 DSH 运行。
- 类型判断原始合计为 7/8；按完整任务要求加清晰标注质量门槛后，本地质量调整分为 **2/8**：CSV 0/1、图表 0/5、讲稿 ChatAnywhere DeepSeek 2/2。评审模型不同于固定官方 evaluator，不报告为官方分。证据见运行归档 `artifacts/upstream-checkpoint-local-score.json`、`artifacts/chatanywhere-script-checkpoint-score.json`、`artifacts/chart-review/` 和 `stdout.log`。

## 启动方式

从仓库根目录先运行准备检查，再执行会调用模型的命令：

```powershell
node .\automation开发\run-eval.mjs prepare --case .\cases\public\theagentcompany-ds-stock-analysis-slides-local\case.json --harness codex --config .\cases\public\theagentcompany-ds-stock-analysis-slides-local\codex-chatanywhere-deepseek-v4.1-1017-high.example.json
node .\automation开发\run-eval.mjs run --case .\cases\public\theagentcompany-ds-stock-analysis-slides-local\case.json --harness codex --config .\cases\public\theagentcompany-ds-stock-analysis-slides-local\codex-chatanywhere-deepseek-v4.1-1017-high.example.json --timeout 1200
```

试跑归档后，本地结构评分命令见题包 README。Codex 单例只说明本地改编条件下的一次观察，不可据此推断稳定性或排名。

DSH 的模型配置和 Runner `prepare` 记录已准备。题包 README 提供单条隔离运行命令：它先执行同 patch 的边界预检，通过后才启动本地改编题。当前代理执行上下文无法访问 Docker Desktop，未能在此处实际启动容器；官方 benchmark 分保持 `null`。

## 其他待试跑候选为何未同时准备

| 候选 | 当前准备障碍 |
|---|---|
| 从云盘查找会议表格 | 输入在 OwnCloud；既有历史记录仅为环境 smoke，不是任务成绩。 |
| 收集会议反馈并整理表格 | 依赖 Rocket.Chat 对话状态与参与者回复；需准备独立服务实例及可核查输出评分。 |
| 跨应用同步 Plane 与 GitLab issue | 需初始化并隔离两个共享服务，冻结 issue 映射和重置方式。 |
| 批量填写员工表单 | 含员工信息的输入转移未获授权；继续保持阻塞，不尝试其他传输方式。 |
| 整理税收抵免申请材料 | 依赖 OwnCloud 和 Rocket.Chat 多份材料，需先固定输入及评分检查。 |
| 从云端文件构建 SQLite 数据库 | 财务报告输入仍在 OwnCloud；当前未取得本地固定输入与可复现资产包。 |
| 清理数据并生成股票分析演示文稿 | 已准备为本地文件改编 Codex 试跑包；图表和讲稿语义待人工复核。 |
| 克隆仓库并运行图数据库任务 | 依赖 GitLab/JanusGraph 服务和较重运行环境，尚未完成单题环境与评分核验。 |

SpreadsheetBench `58296` 不属于这八个 TheAgentCompany 候选；其官方比较器只读公式缓存且不核验公式文本/重算，所以仍在评分口径核定后再准备试跑。

## 2026-12-10 Codex 重跑补录

此前 Codex 股票题运行在 20 分钟 Runner 限时结束，记录为执行超时、未回收产物、没有评分。本日按用户要求重跑并将限时设为 2400 秒，运行完成，耗时 18 分 37.368 秒，回收 CSV、PPTX 和讲稿。

Codex CLI stdout 的 turn.completed 记录 input 4,296,180、cached input 2,693,632、output 115,365、reasoning output 70,591、cache write input 0；Codex input 已包含 cached input，未记录统一 total 字段。模型请求条件为 deepseek-v4.1-flash-1017 / high，实际服务端模型身份未知。

证据：
- 运行记录：`runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/run.json`
- 本地结构评分：`runs/自动化/2026-12-10T055422-388Z-theagentcompany-ds-stock-analysis-slides-local-codex-56cc9b96/artifacts/local-structural-score.json`
- 本次产物：同目录下 `artifacts/outputs/stock_cleaned.csv`、`stock_analysis.pptx`、`stock_analysis_script.md`
