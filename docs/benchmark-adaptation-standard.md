# 公开基准适配目录规范

本规范适用于多套公开题集的长期适配。基准登记、可运行 case、适配实现、评分代码和运行证据分开放置；benchmark-specific 规则不放进 Harness 通用适配器。

## 目录约定

```text
benchmarks/<benchmark_id>/<version>/
  README.md                 # 来源 revision、许可、状态、计数和限制
  benchmark.json            # 数据集级清单和公共环境/评分约定
  inventory.json            # 任务索引和状态汇总
  tasks/<task_id>.json      # 每题静态登记记录

cases/public/<benchmark_id>-<task_id>/
  case.json                 # Runner 执行合同、输入/输出和 scorer 引用
  prompt.md                 # 实际交给产品的提示词或生成规则
  来源说明.md               # 原题、固定版本、许可、改编和输入哈希
  inputs/                   # 可公开分发且不含答案的输入；无需时不复制

cases/private/<benchmark_id>-<task_id>/
  ...                       # 私有原始输入、隐藏答案及敏感评测材料

automation开发/benchmark-adapters/<benchmark_id>/
  ...                       # 基准环境生命周期、官方 init/evaluator 调用

automation开发/adapters/<harness_id>/
  ...                       # 产品入口、任务交接、文件/服务访问和证据采集

automation开发/scorers/
  ...                       # 独立评分包装器；共享包装器与基准插件分别标识

runs/<状态或批次>/<run_id>/
  ...                       # 原始 prompt、run/trace、产物、日志和哈希清单

runs/复核/<评测批次或run_id>/
  ...                       # 官方评分、补充评分和独立验收结果
```

尚未选定或固定 release/commit 的候选只进入 `benchmarks/catalog.json`，不创建伪造的版本目录。固定来源后，再按上述结构建立版本化目录；上游变化时创建新版本，不覆盖已有清单。

## 各层职责

`benchmarks/` 保存来源与静态元数据：题集版本、任务清单、输入/产物合同、依赖和评分规则。它不保存可变运行状态，也不因产品试跑而修改源任务记录。

`cases/public/` 保存 Runner 可执行的单题合同。输入路径、服务或任务语义发生变化时，必须在 case 和来源说明中登记改编及比较影响。`cases/private/` 受 `.gitignore` 保护，隐藏答案不得进入 Harness 工作区。

`benchmark-adapters/` 负责 Docker/服务初始化、任务复位、官方 evaluator 调用和基准专有结果解释。`adapters/<harness_id>/` 负责和产品交互、回收产物及记录产品可见过程。二者通过通用 Runner 合同连接；不得为一道题复制一套产品 adapter，也不得把业务工具调用伪装成任务队列 Connector。

评分优先调用固定版本的官方 evaluator。官方分和项目补充检查分别保存；补充 scorer 不覆盖官方分数。

## 版本、命名和状态

- `benchmark_id` 使用稳定的小写标识；`version` 固定 release 或 commit。上游 revision 改变时新建版本目录，旧目录保持不变。
- `task_id` 使用上游原 ID；改编条件体现在 case ID/version 和 `adaptations`，不能沿用官方条件名称掩盖差异。
- 机器字段使用稳定英文键；中文说明与来源备注放 Markdown。
- `static_status` 与 `runtime_status` 分开。静态值可用 `source_indexed`、`review_pending`、`static_ready`；运行值可用 `unvalidated`、`environment_smoke`、`harness_admitted`、`task_run`、`scored`、`blocked`、`not_admitted`、`unknown`。
- 单题评分记录带 `run_id`、任务记录哈希、产品入口/版本、环境/镜像摘要、官方 evaluator 身份及输出哈希。无法判断的项标为 `unknown` 或 `blocked`，不折为 0 分。

## TheAgentCompany 当前映射

现有 `benchmarks/theagentcompany/1.0.0/tasks/*.json` 是**静态来源索引**。逐题审阅后，入选任务才新增 `cases/public/theagentcompany-<task_id>/`；不要求将所有题的输入、prompt 和 Docker 文件复制进交付仓库。175 个镜像目录中的 `example` 保留在 inventory 并标记不计正式得分。

每套题开始适配时，先建立 `benchmarks/<id>/<version>/` 清单和 task registry；随后按入选题创建 case，再实现或复用该题集的环境与 evaluator adapter。其他题集可复用 Runner、状态、证据、报告和 Harness adapter，但必须独立登记上游来源、任务合同和评分插件。
