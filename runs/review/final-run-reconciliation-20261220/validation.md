# 对账结果校验

- JSON 解析通过。
- 29 行，29 个非空且唯一的 run_id。
- 产品计数：Codex 15、DSH 14。
- 完整执行 28；提交后中断 1（DSH CE-STATE stable_goal，1/4 轮后 Runner 快照目录 ENOENT）。
- 逐行检查原始运行证据引用：全部存在。score 引用如有填写：全部存在。
- D13 SQLite ledger 以只读方式核对：本表全部 19 个 `W1-` run ID 命中 claim；没有缺失。相关的两个 DSH CE-STATE stable 启动前失败 claim 单独保存在排除/历史核对区，不进入真实提交清单。
- 任务计数：E7 2、L6 1、V1 总计 4（原始 2 + 适配 2）、CE-TOOLFAIL-001 4、CE-TOOLFAIL-004 6、CE-VERIFY-001 4、CE-STATE-001 4、CE-GOAL-REVISION-001 4。
- 对账未写回或修改原始 run、trace、产物、评分、周报或旧索引。

核验脚本：`build-reconciliation.mjs`。脚本检查行数及 ID 唯一性；最终文件由只读路径存在性核查确认原始和评分证据引用。
