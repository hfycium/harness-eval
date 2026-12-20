# 主对话复核：Worker1 的 2026-12-14 Mac 预检阻塞回收

复核日期：2026-12-14。对象：Worker1 提交的 565-19 WorkBuddy 预检阻塞回收、TheAgentCompany Mac 六项材料核验、元宝股票会话说明、269-43 面板投影问题。

## 复核结果

| 项目 | 主对话独立复核 | 结论 |
|---|---|---|
| Mac 端 565-19 题包 | 通过项目专用 SSH 配置连接 `dlp--test@204deiMac.local`，在 `spreadsheetbench-565-19-workbuddy-candidate-v2` 执行 `shasum -a 256 -c SHA256SUMS.txt`，7/7 `OK`；`find` 只看到 `inputs/tcN/input.xlsx`，没有输出工作簿 | 通过 |
| 预检证据回收 | Mac 端 `results/SHA256SUMS.txt` 5/5 `OK`；本机对本目录 5 个文件重算 SHA-256，与远端清单一致 | 通过 |
| 合成题包 | Mac 端 `MAC-SHA256SUMS.txt` 12/12 `OK`；`mac-followup-20261214/` 只有 v1/v2 操作卡，没有 `results/` | 通过 |
| Mac 只读预检提示词 | 远端 `~/HarnessEval-Manual-Candidates-20261214/mac-followup-20261214/MAC-CODEX-PROMPT-20261214-v1.md` 存在，SHA-256 与本机 `4aeaa9449cacce4f583eefac2f8832be9ee8b291a8a893b176b16a04074a2d5c` 一致；该目录无 `results/` | 通过 |
| 三个 work-items | `advance-work-items.mjs` 校验 0 错误；三项均为 `blocked`，批次输出 `blocked_for_user`、`completed=false`；脚本建议 `repair_failure_then_create_new_run` 只是建议，不是运行授权 | 通过，保留建议说明 |
| OpenSpec | `openspec validate mac-boundary-blocked-collection-20261214 --type change --strict --no-interactive` 返回 valid；任务 9/9 | 通过 |
| Mac 残留文件去重 | `c20866c585a905bb8b3f9bdabadef6e8bdda751f81f177bac4320af2eb6165e5` 与 `5c519a7af39e5de7cea6f292802016d3cabd848da7d79d171795d64669cd8f57` 分别对应 2026-12-13 已评 WorkBuddy 3/4 与元宝原件 blocked | 通过，不重复评分 |

## 验收决定

1. **回收记录与阻塞分类：验收通过。** 565-19 WorkBuddy tc1–tc3 确认为提交前 `blocked_boundary_unverified`，无附件、无会话、无产物、无分数；不重跑同一条件。该结论是设备侧操作者报告加哈希核验的结果，历史会话内容本身未回收，因此只保留操作者披露，不能据现有材料判断历史内容的来源或用途。
2. **work-items：退回补正一处。** `case_version` 写为 `local-adaptation-stable-v1`，仓库内未找到来源；请改为真实记录中的版本标识，或在无法确认时写 `null` 并在 notes 说明。其余字段与证据路径可保留。补正前不把该三项当作已验收的机器状态。
3. **OpenSpec：验收通过。** 该变更只记录提交前阻塞、证据回收与去重规则，不产生运行授权，也不改变评分口径。
4. **269-43 面板说明：部分准确。** 主对话的 `records-rows-full.json` 对 269-43 元宝同时保留了三类行：历史预检阻塞、官方单例通过、Mac 批次未尝试；记录页会同时渲染。Worker1 说的“投影只取阻塞行”不成立，真实问题是同一格并列多行、消费者可能误读，以及 `dashboard/workflow-data.js` 的 269-43 文案仍写“元宝三例因断连未尝试、未评分”，与 `dashboard/data.js` 和回收记录冲突。283-7 的同文件文案也早于 12 月 13 日审计，未更新。该问题交 Worker3 核对展示与文案，不改原始分数。
5. **元宝股票会话：未完成，保持阻塞。** 该会话终态只能由 Mac 桌面只读查看；Worker1 已把它写进 Mac 只读提示词，Windows 侧没有核验手段，不能据此写 `unknown` 之外的结论。
6. **隔离 profile：不授权。** 若改用全新用户数据目录，属于新运行条件，需要单独说明、单独授权、单独记录，不能混入当前批次。

## 影响

- TheAgentCompany 会议表格与会议反馈的 Mac 六项、565-19 WorkBuddy 三例，共 9 个 Mac 单例仍为阻塞，未新增分数，未新增产品运行。
- 当前下一步是把 Mac 只读提示词交 Mac Codex，要求回报 `submitted_tasks: 0`，完成三产品 canary 边界预检和元宝股票会话终态查看；拿到回报前不授权任何单例运行。
- 本次复核未修改 Worker1 的文件、原始运行、评分、面板或历史记录。

## 证据

- [Worker1 回收记录](../mac-workbuddy-565-19-blocked-20261214/README.md)
- [Worker1 三个工作项](../mac-workbuddy-565-19-blocked-20261214/work-items.json)
- [Mac 只读预检提示词](../mac-workbuddy-565-19-blocked-20261214/MAC-CODEX-PROMPT-20261214-v1.md)
- [OpenSpec 变更](../../../openspec/changes/mac-boundary-blocked-collection-20261214/proposal.md)
- [269-43 回收与评分记录](../mac-yuanbao-269-43-return-20261211.md)

## 2026-12-14 23:29 第二次复核：手动中继接入核对与回传稿

Worker1 以无 MCP 的 Worker 视角执行了通道核对和回传件准备。主对话复核结果：

- **默认库**：只读检查 `dispatches` 中 manual 记录为 0；任务 `e5b331c0-d291-41d6-a6c5-95d7487cede4` 仍为 `assigned`，队列为 `queued`、`active_dispatch_id` 为 `null`；与 Worker1 的 `scan` / `scan --settled` 返回 `count 0` 一致。默认库共 14 个任务、9 条 native 终态 dispatch，没有新增派发。
- **结果 JSON**：`runs/collaboration/results/e5b331c0-d291-41d6-a6c5-95d7487cede4-8dcfefc52c3c.json` 字段齐全，`validateNativeThreadResult` 通过，`execution_status=partial`，含 14 个修改文件、7 条验证、8 条证据、2 条阻塞。
- **RESULT 回填稿**：`worker1-result.md` 能被 `parseManualResultText` 解析为 `result-block`，状态 `partial`，含 10 个修改文件、6 条验证、6 条证据、3 条阻塞，`warnings` 为空。
- **Mac 侧**：SSH 23:29 复核，`mac-followup-20261214/` 仍只有 23:00 传入的提示词；565-19 目录只有三个输入 xlsx 和原预检 results，没有新工作簿、新会话或新产物。
- **未发生状态变化**：Worker1 没有创建 dispatch、claim 或 submit；主对话也没有把默认库任务标为验收。当前 9 个 Mac 单例仍为 `blocked_boundary_unverified`，已运行 0、已评分 0。

## 退回补正

Worker1 的回传件需要先修正以下内容，再考虑作为默认库任务的提交材料：

1. 三项 `case_version` 仍是 `local-adaptation-stable-v1`，没有仓库来源；改为有依据的版本或 `null`。
2. `README.md`、结果 JSON 和 `worker1-result.md` 仍把 269-43 元宝写成“投影为未运行、需 Worker3 处理”。记录页已保留三类行并按“有分 → 未评分 → 未运行 → 历史预检”排序，269-43 元宝三条单例通过已恢复显示；主对话也已裁定 9 组冲突。应删除这条过期要求，改为引用 Worker3 复核和主对话裁定。
3. `suggested_next_step` 写“主对话用 collab_prepare_manual_handoff 派发本任务”；当前继续人工提示词流程，建议改为“主对话决定是否在默认库派发/回填”，不要把使用协作服务写成必需步骤。
4. 修正后重新运行 `validateNativeThreadResult`、`parseManualResultText`、`advance-work-items` 与 `openspec validate`。

## 当前决定

默认库任务 `e5b331c0` 保持 `assigned`，本轮不派发、不回填、不自动验收。Worker1 已完成的回收与通道核对工作验收通过，但回传件修正前不作为默认库任务的最终提交。若用户希望验证手动中继的默认库闭环，可单独授权一次派发和回填，届时再使用修正后的结果文件。
