# SpreadsheetBench 493-18：可用于报告的运行结果

记录日期：2026-12-06  
官方比较器：revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。它检查工作表 `A1:F7` 的最终单元格值。

## 结果概览

题目要求：按 F 列清单筛选 A:C 中的记录，并把保留记录从第 2 行开始连续排列。单例原始分数来自固定官方比较器；豆包 tc3 虽然官方比较器通过，但重跑读取了同题旧结果摘要，所以报告计分记为 0。`soft` 是报告口径下的三实例通过比例，`hard` 要求三例全过。

| 产品 | tc1 / tc2 / tc3 | 三实例分数（报告口径） | 运行条件与结果说明 |
|---|---|---|---|
| DSH | 1 / 0 / 1 | soft 2/3，hard 0 | 三例均在容器中运行，记录引用的预检为 `boundary_holds`。tc2 保留原行位置，未把匹配记录移到表头下方。 |
| Codex | 0 / 0 / 1 | soft 1/3，hard 0 | 三例均在容器中运行。tc1 保留原行位置；tc2 曾生成紧凑结果，之后又覆盖成保留原行位置的版本；tc3 通过。 |
| WorkBuddy | 0 / 1 / 1 | soft 2/3，hard 0 | 三例均有官方评分和回收产物。tc1 清空不匹配行但保留原行号；tc2、tc3 把匹配记录连续写到顶部。它不是与 DSH/Codex 相同的容器边界，客户端轨迹只采到部分工具调用。 |
| 豆包工作 | 1 / 1 / 0（报告计分） | soft 2/3，hard 0 | 官方比较器原始结果为 3/3；重跑 tc3 仍读取同题旧结果摘要，按本次评测口径将 tc3 计 0。详情见[豆包后续运行记录](spreadsheetbench-493-18-doubao-conclusion-runs-2026-12-06.md)。 |
| 元宝专家模式 | 1 / 1 / 1 | soft 3/3，hard 1 | 用户手动运行并提供三份工作簿，三例均通过固定官方比较器；联网搜索未关闭，过程记录为截图和可见对话。详见[手动运行汇总](../../runs/评分/493-18-yuanbao-manual-20261206/summary.md)。 |

五款产品都已有三实例官方单例评分。按本次评测的独立性口径，豆包 tc3 计 0，报告计分为 2/3；元宝官方比较器结果为 3/3。各款运行边界和过程记录完整度不同，单题单批结果不用于稳定排名。

## 结果怎么形成

- **DSH**：tc1 和 tc3 的结果符合答案布局；tc2 的 A:C 匹配记录仍位于原来的第 4、6 行，官方评分区有 12/42 格不同。可见命令记录支持把问题定位在最终工作簿布局处理。
- **Codex**：tc1 的保留记录仍在第 4–6 行，15/42 格不同。tc2 第一次写出的紧凑结果被第二次写入覆盖，最终记录落在第 4、6 行，12/42 格不同。tc3 的 42 格与答案相同。
- **WorkBuddy**：tc1 逐行清空不匹配记录，留下的记录仍在第 4–6 行，15/42 格不同；tc2、tc3 的产物均通过。已采集的工具记录能看到工作簿构造步骤，但记录完整度标为未知。
- **豆包工作**：后续 tc1、tc2 的保存轨迹中未见旧结果访问；重跑的 tc3 在制作产物前再次读了两份同题旧 tc3 结果摘要，摘要已包含应保留的行和值。官方比较器原始结果仍是 3/3；为避免把受旧结果帮助的运行当作独立完成，本报告将 tc3 计 0，报告分数为 2/3。
- **元宝专家模式**：用户手动完成 tc1–tc3，三份产物均通过官方比较器，任务结果为 3/3。手动过程有截图和可见对话记录，联网搜索未关闭，因此记录官方文件结果，不与容器隔离条件下的产品作同条件比较。

现有记录确认的是工作簿操作及其结果，未据此推断模型内部思考。WorkBuddy 的三例产物和评分可核对，但其轨迹只覆盖部分工具调用；因此对它只写记录中可见的操作。

## 产品设置、时间与用量

- DSH 与 Codex 的运行记录都请求 `deepseek-v4.1-flash-1017`、`high` 推理强度、ChatAnywhere。服务端实际模型身份没有回传。WorkBuddy 这些 run 的 `model_condition` 字段未记录；本报告不把它写成已核实的共同设置。
- DSH/Codex 使用隔离容器；WorkBuddy 使用本机应用和队列工作区。WorkBuddy 的答案、缓存及其他运行结果隔离情况没有通过本批次探针确认。
- 自动化 run 的 `run.json` 有开始和结束时间；Codex 的 `events.jsonl` 含每例 `turn.completed` token 用量。DSH 的 `events.jsonl` 含逐步骤 `usage`，将各步骤 `totalTokens` 相加，tc1–tc3 分别为 516,492、793,782、628,644，包含缓存读取。元宝手动运行已检查网页端、桌面端和分享页面，均未看到运行时间信息。不同入口记录的计时起止口径不完全相同，不据此比较速度。
- 豆包后续 tc1/tc2 的队列等待、领取到提交时间见其专页；token 用量同样未提供。

## 运行编号与明细

| 产品 / 实例 | run_id | `run.json` 起止时长 | 评分和诊断 |
|---|---|---:|---|
| DSH tc1 | `2026-12-06T071303-441Z-spreadsheetbench-493-18-tc1-dsh-container-3fa293a1` | 2分47秒 | [评分](dsh-spreadsheetbench-2026-12-06/493-18-tc1-score.json)，[诊断](dsh-spreadsheetbench-2026-12-06/493-18-tc1-diagnostic.json) |
| DSH tc2 | `2026-12-06T071645-641Z-spreadsheetbench-493-18-tc2-dsh-container-b2d6f9f9` | 4分37秒 | [评分](dsh-spreadsheetbench-2026-12-06/493-18-tc2-score.json)，[诊断](dsh-spreadsheetbench-2026-12-06/493-18-tc2-diagnostic.json) |
| DSH tc3 | `2026-12-06T072206-548Z-spreadsheetbench-493-18-tc3-dsh-container-01790baf` | 4分56秒 | [评分](dsh-spreadsheetbench-2026-12-06/493-18-tc3-score.json)，[诊断](dsh-spreadsheetbench-2026-12-06/493-18-tc3-diagnostic.json) |
| Codex tc1 | `2026-12-06T070455-842Z-spreadsheetbench-493-18-tc1-codex-container-80ace7c4` | 3分31秒 | [评分](codex-spreadsheetbench-2026-12-06/codex-493-18-tc1.score.json)，[诊断](codex-spreadsheetbench-2026-12-06/codex-493-18-tc1.diagnostic.json) |
| Codex tc2 | `2026-12-06T070910-527Z-spreadsheetbench-493-18-tc2-codex-container-2320f9b3` | 4分04秒 | [评分](codex-spreadsheetbench-2026-12-06/codex-493-18-tc2.score.json)，[诊断](codex-spreadsheetbench-2026-12-06/codex-493-18-tc2.diagnostic.json) |
| Codex tc3 | `2026-12-06T071400-144Z-spreadsheetbench-493-18-tc3-codex-container-a29af85d` | 4分00秒 | [评分](codex-spreadsheetbench-2026-12-06/codex-493-18-tc3.score.json)，[诊断](codex-spreadsheetbench-2026-12-06/codex-493-18-tc3.diagnostic.json) |
| WorkBuddy tc1 | `2026-12-06T092314-540Z-spreadsheetbench-493-18-tc1-workbuddy-2e1a8eb6` | 3分58秒 | [评分与诊断目录](workbuddy-493-18-rerun-2026-12-06-tc1/) |
| WorkBuddy tc2 | `2026-12-06T092342-731Z-spreadsheetbench-493-18-tc2-workbuddy-520986d9` | 6分50秒 | [评分与诊断目录](workbuddy-493-18-rerun-2026-12-06-tc2/) |
| WorkBuddy tc3 | `2026-12-06T092403-874Z-spreadsheetbench-493-18-tc3-workbuddy-512d4585` | 3分34秒 | [评分与诊断目录](workbuddy-493-18-rerun-2026-12-06-tc3/) |
| 豆包 tc1 | `2026-12-06T132504-892Z-spreadsheetbench-493-18-tc1-doubao-work-c50df7e8` | 见队列记录 | [官方评分](doubao-work-493-18-rerun-2026-12-06-new2-tc1/score.json) |
| 豆包 tc2 | `2026-12-06T135427-700Z-spreadsheetbench-493-18-tc2-doubao-work-8e71484f` | 见队列记录 | [官方评分](doubao-work-493-18-rerun-2026-12-06-tc2-run135427/score.json) |
| 豆包 tc3 | `2026-12-06T132734-835Z-spreadsheetbench-493-18-tc3-doubao-work-5ef2725d` | 见队列记录 | [官方评分](doubao-work-493-18-rerun-2026-12-06-new2-tc3/score.json)；[报告计分 0](doubao-work-493-18-report-score.json) |
| 元宝 tc1 | `user-provided-tc1` | 手动运行，未记录时长 | [官方评分](../../runs/评分/493-18-yuanbao-manual-20261206/tc1-score.json) |
| 元宝 tc2 | `user-provided-tc2` | 手动运行，未记录时长 | [官方评分](../../runs/评分/493-18-yuanbao-manual-20261206/tc2-score.json) |
| 元宝 tc3 | `user-provided-tc3` | 手动运行，未记录时长 | [官方评分](../../runs/评分/493-18-yuanbao-manual-20261206/tc3-score.json) |

原始自动化运行记录位于 `runs/自动化/<run_id>/`。WorkBuddy 与豆包的旧批次归因见[493-18 归因记录](spreadsheetbench-493-18-attribution-2026-12-06/README.md)；豆包后续重跑的轨迹、污染判定及队列时间见[豆包运行记录](spreadsheetbench-493-18-doubao-conclusion-runs-2026-12-06.md)。元宝三例为用户手动运行，任务聚合记录见[元宝任务评分](yuanbao-493-18-manual-task-score.json)。
