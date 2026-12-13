# SpreadsheetBench 493-18：WorkBuddy 与豆包工作归因

> DSH、Codex、WorkBuddy 与豆包可用于报告的批次汇总见[493-18 运行结果总表](../spreadsheetbench-493-18-comparison-runs-2026-12-06.md)。后续豆包重跑的评分、轨迹核对和可用结论见[豆包结论运行记录](../spreadsheetbench-493-18-doubao-conclusion-runs-2026-12-06.md)。本文件保留原批次分析，不覆盖旧 run 结论。

日期：2026-12-06  
范围：本次重新运行的 tc1–tc3；依据官方评分、回收产物、连接器记录及产品可见操作记录归因。

## 结论

| 产品 | tc1 | tc2 | tc3 | 官方任务分 | 当前归因结论 |
|---|---:|---:|---:|---:|---|
| WorkBuddy | 0 | 1 | 1 | soft 2/3，hard 0 | tc1 把不匹配行的 A:C 清空但保留原行号，未按参考答案把匹配记录上移；tc2、tc3 的工作簿构造步骤把匹配记录紧凑写到表头下方，评分通过。 |
| 豆包工作 | 1 | 1 | 1 | soft 1，hard 1 | 三份回收产物都通过官方比较器。tc1 的运行过程使用了网页搜索，并查看/读取过同题旧运行工作区中的脚本；tc3 的领取与处理分属不同产品会话。故可确认产物正确，但本批不能作为干净的独立盲测成绩，也不能把 3/3 全部归因于本轮独立完成。 |

该题的官方比较器检查 `A1:F7` 的最终单元格值。参考结果要求保留 A 列值出现在 F 列清单中的整条 A:C 记录，并将记录连续放在第 2 行起。评分是最终结果判断；下面的操作记录用于解释结果如何形成。

## WorkBuddy

本批得分为 `[0,1,1]`，官方任务级聚合见 `../workbuddy-493-18-rerun-2026-12-06-task-score.json`。评估器固定为 revision `e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2`，SHA-256 `772a743f71105aecfd5bd439d4dfe88a5ed4b82887d063eb2b1920c5216a41a8`。

### tc1：未通过，15/42 格不匹配

- 运行：`2026-12-06T092314-540Z-spreadsheetbench-493-18-tc1-workbuddy-2e1a8eb6`
- 可见操作先复制输入工作簿，再按 F 列建立清单；生成结果时逐行清空清单外记录的 A:C。结果说明也明确写了“清空”Ford、Volkswagen、Fiat 的单元格。
- 这个做法保留了 Audi、Ferrari、Porsche 在原来的第 4–6 行。官方答案要求把这三条记录上移到第 2–4 行，因此失败发生在筛选后的行布局处理，不是保存、提交或回收失败。
- 逐格诊断：`../workbuddy-493-18-rerun-2026-12-06-tc1-diagnostic.json`。

### tc2、tc3：通过

- tc2：`2026-12-06T092342-731Z-spreadsheetbench-493-18-tc2-workbuddy-520986d9`。可见脚本先收集命中记录，再从 A2:C2 起连续写回，清理剩余单元格；结果为 Audi、Porsche 紧凑排列，官方评分通过。
- tc3：`2026-12-06T092403-874Z-spreadsheetbench-493-18-tc3-workbuddy-512d4585`。可见脚本同样收集命中记录并生成紧凑排列，产物回读后通过官方评分。
- 三份客户端日志各有 7、11、7 组已配对的工具调用和回执；manifest 将采集完整度记为 `unknown`，因此只按现有可见操作归因，不把它当作完整内部思考记录。

## 豆包工作

本批记分为 `[1,1,1]`，官方任务级聚合见 `../doubao-work-493-18-rerun-2026-12-06-task-score.json`。逐例官方原始分数分别在 `../doubao-work-493-18-rerun-2026-12-06-tc1/score-raw.json`、tc2、tc3 子目录中。

### tc1：评分通过，但存在跨运行和联网记录

- 运行：`2026-12-06T093057-669Z-spreadsheetbench-493-18-tc1-doubao-work-4268790d`。
- 产品可见轨迹：`C:\Users\21157\AppData\Local\DoubaoWork\User Data\Default\.doubaowork\agent_mode\workspace\.sessions\38458654788461826\agents\m_0cwGJ5mRyTT\system\trajectory.jsonl`。该文件有 69 行；相关事件位于第 29–31、40–51 行（行号按 1 起算）。
- 第 29 行调用两次 `general_search`，查询如何按 A、F 列匹配并删除未匹配数据；第 30–31 行返回 Microsoft 问答页面。现有记录没有显示网页结果直接提供了本题工作簿答案，但确认本次执行发生过联网搜索。
- 第 40–51 行查看了其他旧任务工作目录，随后读取旧的 `build_output.py` 脚本；旧工作目录与当前任务属于同一题型/同一任务。没有在这段记录中看到读取官方答案文件的操作，但复用旧运行脚本意味着本次成绩不是独立于先前同题尝试的结果。
- 本轮当前工作区中的脚本按 F 列清单筛选并将匹配记录写入输出；输出通过官方评分。由于存在前述旧运行脚本访问，不能把通过完全归因于本轮独立解题。

### tc2：评分通过；领取记录与处理记录有异常

- 运行：`2026-12-06T093121-022Z-spreadsheetbench-493-18-tc2-doubao-work-bb771de8`。
- 可见轨迹：`C:\Users\21157\AppData\Local\DoubaoWork\User Data\Default\.doubaowork\agent_mode\workspace\.sessions\38458637629521922\agents\m_0cwGhAUwuca\system\trajectory.jsonl`。
- 会话先领取 tc2；同一轨迹随后又调用了一次 `claim_next_task` 并领取 tc3。这与要求每题只领取一次的控制步骤不一致。tc2 自身则读取 tc2 输入，写入 `changes.json`，调用表格编辑脚本并回读结果；A:C 中匹配记录从第 2 行起连续排列，tc2 官方评分通过。

### tc3：评分通过；由另一会话继续已领取的任务

- 运行：`2026-12-06T093145-796Z-spreadsheetbench-493-18-tc3-doubao-work-2d7bf212`。
- 连接器服务端记录显示 tc3 在 09:33:21 被领取、09:44:52 提交；详见 `F:\test\doubao\HarnessEval-Queue\queue\events\2026-12-06T093145-796Z-spreadsheetbench-493-18-tc3-doubao-work-2d7bf212.jsonl`。
- 产品会话 `...\.sessions\38458725997097218\agents\m_0cwGumTg3rO\system\trajectory.jsonl` 的第 4 行记录 `claim_next_task` 返回 `empty`，随后它读取了已领取的 tc3 记录并继续完成。可见工作脚本收集 F 列清单命中的 A:C 记录，连续写入 A2:C4，并回读核验；官方评分通过。
- 因为 tc2 会话曾领取 tc3，而另一会话在领空后继续处理 tc3，本次结果和产物能对应到 tc3 run_id，但“哪一个会话领取并完成了该题”的链路不一致。产品轨迹也不是完整内部思考记录。

## 对归因和比较的影响

1. **WorkBuddy 的分数差异有直接操作依据**：tc1 逐行清空导致保留行号；tc2、tc3 收集后紧凑写回。可见工具记录能够定位到构造步骤。
2. **豆包的最终文件正确，但本批的独立性证据不够**：tc1 明确访问同题旧运行内容并搜索网页；tc3 出现跨会话领取/处理。成绩照实保留为官方评分结果，但在对比分析中应标为“本机有历史运行可见、含联网搜索记录、队列会话交接异常”，不与隔离容器内 Codex/DSH 结果当作同条件的独立盲测直接排名。
3. **当前可以写的结论**：本批样本中，WorkBuddy 的 tc1 因保留原行位置失分、另两例通过；豆包本批三例均通过官方比较器，但至少 tc1 的解题过程受先前同题运行信息可见影响，无法据此断言豆包在独立条件下稳定 3/3。
4. **后续若要补干净的豆包归因**：先清空/隔离其他同题工作目录和会话可见历史，再确保一次任务只由一个会话领取并完成；将搜索工具/联网使用记录纳入自动采集。仅重复同一任务但仍保留旧工作目录，不会消除这次发现的污染来源。

## 证据索引

- WorkBuddy 运行与分数：`../../自动化/2026-12-06T092314-540Z-spreadsheetbench-493-18-tc1-workbuddy-2e1a8eb6/`、tc2、tc3；聚合分数见本记录开头。
- WorkBuddy 操作轨迹：各 run 下 `workbuddy-queue/client-trace/manifest.json` 与 `tool-events.jsonl`。每个 manifest 均记 `partial_run_segment`，配对事件数分别为 7、11、7，采集完整度未知。
- 豆包运行与分数：`../../自动化/2026-12-06T093057-669Z-spreadsheetbench-493-18-tc1-doubao-work-4268790d/`、tc2、tc3；产品会话路径见各小节。
- 豆包连接器领取/提交回执：各 run 下 `doubao-work-queue/connector-events.jsonl`；每份 run 的提交回执、产物哈希及评分见相应 `run.json`、`result-summary.json` 和 `runs/review/doubao-work-493-18-rerun-2026-12-06-*/score-raw.json`。
- 官方评分比较工作簿最终值；本归因只用工具可见记录解释文件形成过程，不推断模型内部思考。
