# 2026-12-14 主对话接管证据与盘点

本目录只保存本次只读盘点的脚本与页面行快照。接管结论与统一待办见 [docs/2026-12-14-统一待办清单.md](../../../docs/2026-12-14-统一待办清单.md)。

## 读取范围

- 已读：`AGENTS.md`、`docs/评测流程与协作规范.md`、`docs/评测协调状态.md`、两个评测 Skill（`.agents/skills/harness-eval-coordinator/SKILL.md`、`automation开发/skills/harness-eval-launch/SKILL.md`）、`openspec/changes/evaluation-continuous-completion/`、`reports/weekly/2026-12-13.md`。
- 已对账：`dashboard/data.js`、`dashboard/workflow-data.js`、`dashboard/records-data.js`、`dashboard/records.js` 的当前记录行；两份 `codex`/`Mac` work-items 包；`runs/review/` 中 12 月 12 日至 14 日的关键记录。
- 未启动任何产品，未运行评分器，未修改原始运行、评分、题目输入或面板。

## 记录页行数

在本地用 Node 加载四个面板脚本，并让 `fetch` 从仓库读取 JSON/CSV 后，`records()` 与异步补充逻辑共得到 **231 行**；其中 SpreadsheetBench 11 题、TheAgentCompany 12 题。

关键命令：

```powershell
node runs/review/2026-12-14-primary-takeover/records-inventory-full.cjs
```

逐行快照：`records-rows-full.json`。该文件只含题目、产品、实例、批次、结果、状态、run ID 与证据路径，不含会话正文。

## 关键核对结果

1. **当前没有一道题同时满足“题面已冻结、五款同条件、具有正式共同比较准入”。** 269-43 与 283-7 的内容检查 30/30 通过，但准入审计确认题面存在多个字节版本，WorkBuddy 部分实例没有提示哈希或输入副本，不能把多版本合并成正式结果。493-18 的专项审计确认“连续上移”要求只在答案中，题面未写明；周报采用项目调整 14/15，但审计结论明确该结果不能用于能力排名。两者需要主对话统一口径。
2. **Mac 边界是当前最大单点阻塞。** WorkBuddy、豆包工作、元宝的会话级文件/命令访问范围没有可核验的关闭或限制证据；旧预检的 synthetic canary 没有上传，也没有产品拒绝读取的记录。该阻塞同时影响 565-19 WorkBuddy 三例、TheAgentCompany 会议表格与会议反馈的 Mac 六例，共 9 个单例。
3. **已有候选结果可验收。** TheAgentCompany 2026-12-13 cross-harness 批次中，DSH 三任务与 Mac SQLite 三产品都有唯一 run、产物哈希与固定本地评分；但 DSH 批次汇总曾写“无候选提交”，与逐例记录矛盾，且任务级 API 请求状态无法单独证明，需 Worker2 先补更正说明。
4. **work-items 覆盖不完整且存在重叠。** `runs/review/work-items/` 为空；现有两份包共 21 项，其中 Mac 的 9 个题目 × 产品项重复，6 个会议表格/会议反馈项的状态不同。`advance-work-items.mjs` 无校验错误，但对两份包都输出 `blocked_for_user` 且所有项 `completed=false`。
5. **记录页有若干展示问题。** 269-43 元宝的历史预检行、Mac 批次未尝试行与真实完成行并列；283-7 元宝保留两条不同 run 的历史记录；TheAgentCompany 出现 `taskId` 为空的股票分析任务卡；会议表格/会议反馈的 Mac 阻塞状态没有显示；元宝 Excel 12 月 13 日诊断副本未显示；177-6 缺排除提示；493-18 的报告列仍待统一口径。

## 证据入口

- 493-18 专项审计：[README](../../../runs/review/spreadsheetbench-493-18-teacher-followup-20261213/README.md)
- 269-43 / 283-7 准入审计：[README](../../../runs/review/spreadsheetbench-269-43-283-7-admission-audit-20261213/README.md)
- cross-harness synthetic 批次：[FINAL-RESULTS](../../../runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/FINAL-RESULTS.md)
- Mac SQLite 回收与评分：[mac-sqlite-scoring-review](../../../runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/mac-sqlite-scoring-review.md)
- Mac 下一步交接：[MAC-COMPUTER-USE-HANDOFF](../../../runs/review/mac-meeting-followup-prep-20261214/MAC-COMPUTER-USE-HANDOFF.md)
- WorkBuddy 565-19 运行卡：[MAC-RUN-CARD-v3](../../../runs/review/mac-workbuddy-565-19-transfer-20261214/MAC-RUN-CARD-v3.md)
- L6 校准：[README](../../../runs/review/tracetrial-l6-calibration-20261210/README.md)
- E6 盲审交接：[HANDOFF-20261211](../../../runs/review/tracetrial-e6-blind-v5-20261211/HANDOFF-20261211.md)
- 准备队列：[preparation-queue.json](../../../runs/review/admission-closure-20261212/preparation-queue.json)
