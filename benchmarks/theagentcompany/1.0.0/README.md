# TheAgentCompany 1.0.0 静态登记

来源源码 commit：`98b68ef82a47690c316f42fddb05baafaab56851`  
源码压缩包 SHA-256：`9227f57ed34790c3cc76d7398587f600a7d6cf004fd753ff16e8f279f275da86`

`inventory.json` 和 `tasks/*.json` 由 `automation开发/benchmark-adapters/theagentcompany/build_registry.py` 从该固定源码扫描生成。扫描得到 175 个任务镜像目录：174 个正式评测任务和 1 个 `example` 镜像；example 记录保留作来源审计，但不进入正式任务计数或得分。

当前记录是来源索引，不等于产品准入。固定版本的任务源文件哈希已与 checkout 内容按 LF 规范化核对；Dockerfile、任务资产、evaluator 导入/检查点函数等静态信号见 [`source-environment-audit.json`](source-environment-audit.json)。五款当前入口的 174×5 首版静态分类见 [`adaptation-matrix.json`](adaptation-matrix.json) 和 [`adaptation-matrix.csv`](adaptation-matrix.csv)。逐项 evaluator 语义、NPC/环境模型真实调用、镜像 digest、服务网络和产品任务入口仍需继续核验。全部登记 `runtime_status` 仍为 `unvalidated`，尚未调用产品或启动这些任务镜像。

重新生成示例：

```powershell
python automation开发/benchmark-adapters/theagentcompany/build_registry.py `
  --source-root <固定源码 checkout> `
  --output benchmarks/theagentcompany/1.0.0
```

只有确认源码 revision 一致后才能重建；重建会更新机器生成的登记记录，不应覆盖运行结果或人工评审笔记。

## 全题环境审计与适配分类

原始固定版本源码只在本机忽略目录 `.cache/theagentcompany-98b68ef82a47690c316f42fddb05baafaab56851/` 留存，不提交 evaluator 原文、答案或服务凭据。静态审计索引记录 175 个目录的源文件哈希、Dockerfile 信号、任务资产路径、Makefile 目标和 evaluator 检查点函数；适配矩阵据此和当前 Harness 入口合同生成。

```powershell
node automation开发/benchmark-adapters/theagentcompany/audit_source_metadata.mjs
node automation开发/benchmark-adapters/theagentcompany/build_adaptation_matrix.mjs
```

矩阵只用于筛选和列出准入核验项。`direct`、`minor_conversion`、`adapted_tradeoff`、`not_runnable` 描述当前静态条件；`not_assessed` 表示证据不足。所有动态准入与运行状态需要单独更新，不由生成脚本自动提升。
