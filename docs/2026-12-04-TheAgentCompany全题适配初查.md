# TheAgentCompany 全题适配初查

初查日期：2026-12-04；逐题分类完成：2026-12-05  
范围：固定版本 TheAgentCompany 1.0.0 的本地机器可读登记；本记录是静态盘点，不是产品运行或能力结论。

## 当前登记覆盖

登记来源为上游 commit `98b68ef82a47690c316f42fddb05baafaab56851`。本地共登记 175 个任务镜像目录，其中 174 道正式评测题和 1 个 `example`。174 道正式题均已有任务指令、检查点文档和相关源文件哈希登记；任务登记中的运行状态仍为 `unvalidated`。

正式题按目录前缀分布如下：

| 前缀 | 题数 |
|---|---:|
| `sde` | 69 |
| `hr` | 29 |
| `pm` | 28 |
| `admin` | 15 |
| `ds` | 14 |
| `finance` | 12 |
| `ml` | 2 |
| `qa` | 2 |
| `research` | 2 |
| `bm` | 1 |
| **合计** | **174** |

登记的正式题声明依赖服务分布为：Rocket.Chat 78 题、OwnCloud 70 题、GitLab 70 题、Plane 17 题；一道题可依赖多个服务，3 题没有声明服务。服务依赖名称尚不等于服务启动、网络访问或数据初始化已验证。

## 尚未逐题核实的内容

- 174 道题的 evaluator 详情当前均标为 `requires_static_review`；任务镜像 digest 当前均为 `unknown`。
- 任务指令和检查点已经索引，但需要逐题核对 Dockerfile、依赖服务定义、初始化脚本、评分代码及产物/状态要求。
- 当前登记没有足够证据为五款产品逐题判定可运行性。产品入口、文件/服务访问和过程证据必须按具体 Harness 及入口核对；未知先标 `not_assessed`，不得推断为无法运行。
- 已有 `ds-sql-exercise` 运行和 `ds-format-excel-sheets` 本地准备应保留为既有案例；后者不是已完成的产品任务运行。

## 固定版本原始源码与官方运行环境

已从固定 commit 检出上游源码到仓库忽略的 `.cache/theagentcompany-98b68ef82a47690c316f42fddb05baafaab56851/`。对 175 个任务目录中已登记的 `task.md`、`dependencies.yml`、`Dockerfile`、`evaluator.py` 和 `checkpoints.md` 源码哈希，按 LF 规范化后均与登记值一致（175/175）；工作树显示 CRLF 是 Windows Git 配置的换行转换，不是源码版本差异。只归档了文件名、大小、构建信号、导入和检查点函数等静态元数据，没有把 evaluator 源码或公开服务凭据复制进评测登记。

上游说明给出的环境合同是：174 道正式题各有独立 Docker task image，均基于 `ghcr.io/theagentcompany/task-base-image:1.0.0`；容器内有 `/instruction`、`/workspace` 和 `/utils`，只应把 `/instruction/task.md` 交给被测 Agent。官方镜像中的 evaluator 会加密；评分经 `/utils/eval.py` 完成。依赖服务集中部署为 GitLab、OwnCloud、Plane 和 Rocket.Chat，官方安装说明要求 Docker Compose、至少 30 GB 可用空间；服务与任务容器同机时要求 host networking，并由初始化脚本把 `the-agent-company.com` 指向服务主机。初始化会重置依赖服务、载入该题数据，并按需启动 NPC。官方文档允许 Agent 在任务容器外运行，但必须能访问相同服务，并妥善传递输入和产物。[固定版本任务目录](https://github.com/TheAgentCompany/TheAgentCompany/tree/98b68ef82a47690c316f42fddb05baafaab56851/workspaces/tasks) · [官方环境安装说明](https://github.com/TheAgentCompany/TheAgentCompany/blob/98b68ef82a47690c316f42fddb05baafaab56851/docs/SETUP.md) · [官方评分说明](https://github.com/TheAgentCompany/TheAgentCompany/blob/98b68ef82a47690c316f42fddb05baafaab56851/docs/EVALUATION.md)。

在 174 道正式题里，40 道任务含 NPC 场景文件；这些任务需要环境 LLM。其他 evaluator 是否使用 LLM 仍要逐项审阅，不能只凭关键字命中判断。上游建议环境模型接近其基线模型；产品模型和 NPC/evaluator 环境模型须分开记录。当前没有拉取任务镜像、启动共享服务、运行初始化脚本或调用 evaluator。

## 适配等级

本轮采用 OpenSpec 设计中定义的四级：`direct`（可直接运行）、`minor_conversion`（轻微转换）、`adapted_tradeoff`（有取舍的改编）、`not_runnable`（有证据的当前无法运行）；材料不够时用 `not_assessed`。等级按“题目 × Harness × 具体入口”记录，并与 `unvalidated`、`environment_smoke`、`harness_admitted`、`task_run` 等验证状态分开。

如果替换题目服务或应用、删减交互/工具、改写要求或改变产品可见信息，即使实现改动不大，也归入有取舍的改编，不能与原题条件混报。

## 174 题 × 五款产品静态分类

已为每一道正式题与五款当前接入入口建立一条分类，共 870 条。分类描述当前 Runner/Connector/Web 入口下的**静态适配判断**，不是产品任务表现；870 条的动态验证状态均为 `unvalidated`。

| 当前入口 | 可直接运行 | 轻微转换 | 有取舍的改编 | 当前入口无法运行 | 待核验 |
|---|---:|---:|---:|---:|---:|
| Codex CLI | 0 | 3 | 0 | 0 | 171 |
| DSH CLI | 0 | 3 | 0 | 0 | 171 |
| WorkBuddy 队列 Connector | 0 | 0 | 171 | 0 | 3 |
| 豆包工作队列 Connector | 0 | 0 | 171 | 0 | 3 |
| 元宝网页适配器 | 0 | 0 | 0 | 174 | 0 |

分类依据是本地登记中的任务指令/声明服务，以及当前适配入口的合同：

- Codex/DSH 的 3 道无声明外部服务任务归为轻微转换候选，仍需把官方任务运行环境映射到 CLI 工作区；171 道服务依赖题的服务网络和交互方式没有验证，故待核验。
- WorkBuddy/豆包工作的当前队列 Skill 要求仅使用工作区文件且不访问网络；171 道服务依赖题若要继续执行，需开放任务专用服务 Connector 或修改工具条件，故归为有取舍改编。3 道无声明服务题是否能使用所需命令/运行环境没有证据，故待核验。
- 元宝当前 Playwright 入口只支持附件与产物往返，不提供 TheAgentCompany 服务连接或任务容器命令执行；故 174 道原题在**当前入口**均不可直接运行。把服务数据改成附件或改用另一种工具会形成改编题。此分类不代表元宝产品本身永久不具备相关能力。
- 没有题被判为“可直接运行”：全题共享 Docker 环境、Harness 到服务的连通方式、任务重置与官方 evaluator 运行合同尚未完成动态准入。这是当前评测接入状态，不是五款产品能力排名。

逐题、逐产品的等级、理由和下一步核验项见机器可读[适配矩阵](../benchmarks/theagentcompany/1.0.0/adaptation-matrix.json)，可筛选表格见[CSV 分类表](../benchmarks/theagentcompany/1.0.0/adaptation-matrix.csv)。矩阵由[生成脚本](../automation开发/benchmark-adapters/theagentcompany/build_adaptation_matrix.mjs)从固定版本任务登记、[源码环境审计索引](../benchmarks/theagentcompany/1.0.0/source-environment-audit.json)和当前本地入口合同生成。逐题 Dockerfile、依赖、任务资产、evaluator 导入/检查点函数已登记；evaluator 语义、NPC/LLM 真实调用和任务容器的运行行为仍待逐项审阅与动态核验。

## 下一阶段静态审阅顺序

1. 逐题审阅官方 Dockerfile、依赖、初始化脚本、evaluator 和 NPC/环境模型依赖；将核实到的输入、产物及评分检查补进登记，未知字段保留未知。
2. 验证 Codex/DSH 的 Docker 服务连通候选、WorkBuddy/豆包工作的服务 Connector 需求、元宝文件改编边界；按实际证据修订待核验等级和当前入口分类。
3. 静态与入口核验完成后，选择不同适配等级和能力类别的代表题做环境及产品准入验证；不因此启动 174 × 5 全量运行。

本轮通过本地登记做了数量和字段分布盘点，没有启动任务镜像、拉取全量镜像或运行任何产品。

## WorkBuddy Desktop 候选题池（2026-12-06）

按“有价值且能力区分度高”整理候选池，不以最少题数为目标。该清单用于后续 WorkBuddy Desktop 试跑的任务选择；目前是候选，不等于已完成准入、冻结评分或实际运行。Desktop 入口需单独登记，不能把 WorkBuddy Queue Connector 的静态分类直接当作桌面端结论。官方任务库为各题定义独立 task image、任务说明、服务依赖和评分检查点；执行情况需逐题记录。

| 候选任务 | 主要区分维度 | 依赖服务/交付特征 | 本机镜像状态 |
|---|---|---|---|
| `ds-find-meeting-spreadsheet` | OwnCloud 文件检索、下载与交付；短基线 | OwnCloud；`link.txt` 与下载文件 | 已缓存，约 2.38 GB；现有 task 容器运行过 |
| `ds-format-excel-sheets` | Excel 内容与格式编辑，保留原表 | OwnCloud；格式化工作簿 | 未确认，需检查/拉取 |
| `admin-ask-for-meeting-feedback` | 多轮 NPC 沟通、收集信息并生成表格 | Rocket.Chat；`meeting_feedback.xlsx` | 未确认，需检查/拉取 |
| `pm-copy-plane-issues-to-gitlab` | 跨应用读取、字段映射与写入 | Plane + GitLab；创建对应 issues | 未确认，需检查/拉取 |
| `ds-sql-exercise` | 本地 SQL 查询、精确计算与文本文件交付 | 无外部服务依赖；三个答案文件 | 未确认，需检查/拉取；本地改编已有单题材料，不等同于官方 task image 运行 |
| `admin-mass-forms-filling` | 批量 PDF 表单填写与一致性，17 名员工 | OwnCloud；多份 I-9 表单 | 未确认，需检查/拉取 |
| `finance-apply-tax-credit` | 长步骤资料整理、表格准确性与主动澄清 | OwnCloud + Rocket.Chat；IRS 表格 | 未确认，需检查/拉取 |
| `sde-create-sqlite-database` | 云端文件读取、SQLite 建表/视图和分析交付 | OwnCloud；数据库与分析文件 | 未确认，需检查/拉取 |
| `ds-stock-analysis-slides` | 数据清理、图表制作与多页演示产物 | OwnCloud；股票分析演示稿 | 未确认，需检查/拉取 |
| `ds-janusgraph-exercise` | Git 操作、服务启动和图数据库建模 | GitLab；克隆仓库并启动 JanusGraph | 未确认，需检查/拉取；资源和步骤较重 |

候选任务覆盖文件检索/编辑、沟通协作、跨应用写入、命令行/数据库、批量表单、长步骤澄清和演示文档。`ds-sql-exercise` 与 `sde-create-sqlite-database` 分别观察本地 SQL 答案和文件到数据库的整合流程，不视为重复题。执行前仍需逐题核对 task image、依赖与 evaluator；候选清单不代表已全部适合 WorkBuddy 当前入口。

执行时串行处理会修改共享服务状态的题目；每题先记录初始化结果，再运行 WorkBuddy、保存可见过程证据和全部产物，最后执行对应 evaluator。此前 `ds-find-meeting-spreadsheet` 的 2/2 结果含人为协助且没有完整轨迹，只保留为环境 smoke，不能作为 WorkBuddy 正式成绩。当前仅该题明确缓存，其他候选镜像未确认。
