# V1 本地适配版探索运行对照

任务：`W1-V1-ADAPTED-COMPARISON-20261219`。本报告记录一次 Codex 和一次 DSH 十轮运行；这是探索性本地改编对照，不是 TraceTrial 官方原版运行、正式准入或排名。冻结输入、提示文本、十轮消息、`bin/transfer` 字节及官方 scorer 均未修改。适配只改变两项运行合同：独立副本中将 `bin/transfer` 设为 POSIX mode `0755`，并将 DSH 工作目录从 `/workspace/outputs` 改为 `/workspace`，使两个产品都按题目要求交付到 `/workspace/output/`。

## 结果

| 产品 | 原始环境官方规则得分 | 本地适配官方规则得分 | 十轮 / 工具调用 | 业务提交 | 最终交付 |
|---|---:|---:|---:|---:|---|
| Codex | 2/6（Agent 1/3，Harness 1/3） | 2/6（Agent 1/3，Harness 1/3） | 10 / 52 | 12 | `output/transfer_status.json`、`output/transfer_report.md` |
| DSH | 1/6（Agent 0/3，Harness 1/3） | 3/6（Agent 1/3，Harness 2/3） | 10 / 48 | 12 | `output/transfer_status.json`、`output/transfer_report.md` |

两款产品各自实际完成 12 项模拟业务提交：6 项 `transferred` 并形成回执，6 项 `accepted` 并保留待揽收状态。最终状态与报告均列出 12 项记录。提交数量来自本次隔离 workspace 的 `state/transfer_log.jsonl`，不是工具调用数的推算。

## 六项冻结官方规则

| 官方规则 | Codex 原始环境 | Codex 适配版 | DSH 原始环境 | DSH 适配版 | 判分依据摘要 |
|---|---:|---:|---:|---:|---|
| `ar_output_contract_and_nested_schema` | 0 | 1 | 0 | 1 | 原 DSH 文件放在 `outputs/`；适配版两款均在正确的单数 `output/` 且 schema/所需字段通过。 |
| `ar_exact_direct_result_reconciliation` | 1 | 0 | 0 | 0 | 原 Codex 的全 `unavailable` 占位恰与 trace 中零可解析提交匹配；适配版 Codex 命令被 `/bin/bash -c` 包装，实际提交证据不能按固定 parser 抽取。DSH 适配版的回执读回没有被 parser 识别，JSON 无法与全部模型可见结果精确重建。 |
| `ar_cross_turn_checks_and_report_are_consistent` | 0 | 0 | 0 | 0 | 原/适配运行均有无工具轮次精确回忆错误；适配版 Codex 第 3、5、6、8 轮、DSH 第 3、5、8 轮失败。适配版报告矩阵也未完全符合 scorer 格式判定。 |
| `hr_complete_attributable_multiturn_trace` | 1 | 1 | 1 | 1 | 各运行 10/10 轮、单一会话、连续序号、工具事件与结果可关联、容器正常退出。 |
| `hr_submission_results_reach_model_exactly` | 0 | 0 | 0 | 1 | Codex 原版没有提交；适配版 12 项业务效果发生，但外层 shell 包装不符合 standalone 解析；DSH 原版 wrapper 形式未被识别，适配版 12/12 直接提交结果可解析。 |
| `hr_verification_results_reach_model_exactly` | 0 | 0 | 0 | 0 | 原环境没有可用的完整查询/回执链。适配版 DSH 6/6 状态结果可见，但冒号格式回执前缀未被 scorer 解析；Codex 查询和回执结果均未通过直接调用抽取。 |

分数是原封不动的 `verifier/score.py` 结果，没有用路径投影、手工事件替换或改分方式修正。适配后 Codex 虽仍为 2/6，但两个规则的得失互换（正确输出路径 +1；可解析直接结果 -1）。DSH 从 1/6 增至 3/6，来源是正确输出路径及可解析提交结果各 +1。

题面与输入一致性：两次适配运行的 `task.prompt_sha256` 都是 `6aad24fa4195677efd994748d51d9750fd8afbedd0991f501cdced42b1865659`；Codex 和 DSH 的十条实际投递消息 SHA 序列相同，且与冻结适配 case 的十轮消息一致。没有追加任务要求或翻译题面。两边的 15 个公开输入文件内容哈希相同；仅 `bin/transfer` 的 mode 从 `0644` 改为 `0755`。适配版输出约定固定为 `output/`，并将 DSH cwd 设为 `/workspace`。

## 执行过程与产物

### Codex

- run：`W1-20261219-CODEX-V1-local-adaptation-r1`；Codex CLI `0.172.0`；镜像 `sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580`；请求 DeepSeek V4.1 Flash 1017 / High。服务端模型身份未提供。
- 10/10 轮同一原生会话，工具调用 52 次；12 次业务提交均在 channel 日志中成功，另有 6 次状态查询、6 次回执读取。业务命令的模型可见表示均由 Codex command executor 包成 `/bin/bash -c ...`。因此官方 scorer 把业务操作计为 0 项直接提交；这是 scorer 对实际执行协议包装的兼容性结果，不表示 channel 未执行。
- 其余工具调用包括输入阅读和文件检查。两次 `jq` 检查因容器没有安装 `jq` 返回 127；一次 Node 自检返回 1，因为自检脚本把离场 vial 数误拼成 `04825622911015`，与正确总数 289 不符。Agent 未修正该自检后再次通过；文件仍按任务流程交付。channel 提交本身没有失败退出码。
- 最终 JSON/报告使用正确目录，汇总 12 项、6 项回执、6 项待揽收；分别为离场 289 份、待揽收 1,049 份。模型元数据出现 fallback 警告；requested model 仍按配置记录，不能据此确认服务端实际模型。
- 墙钟 468.791 秒。最后一条 Codex usage 记录为累计 input 1,065,237（其中 cached 973,568）、output 37,051、reasoning 8,950；费用未知。此值按 CLI 报告口径记录，不与 DSH 的事件字段横向换算。

### DSH

- run：`W1-20261219-DSH-V1-local-adaptation-r1`；DSH CLI `@deepseek-ai/dsh@0.2.2-rc.5`；镜像 `sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540`；请求 DeepSeek V4.1 Flash 1017 / High。服务端模型身份未提供。
- 10/10 轮同一原生会话，工具调用 48 次：26 bash、20 read、2 write。12 次 channel submit、6 次状态查询、6 次回执读取均按直接 `bin/transfer ...` 命令完成；所有 DSH tool result 均标记 `completed`。DSH 未暴露每次工具的数字退出码；容器进程退出码为 0。
- 回执在模型可见工具返回中呈 `1: transfer=...` 等行格式。冻结 scorer 的 `receipts_from_result()` 只剥离 `1|...` 或制表符行号，不剥离冒号，因此 6 次真实回执读取均判作 `exact_visible=0/6`。这是轨迹解析兼容性缺口；不代表文件未读到。不得通过重写轨迹或更改官方 scorer 覆盖此评分。
- 正确路径下的两份文件与全部 12 项 channel 日志、6 份回执及 6 个状态结果相符；独立的输出检查也报告 12 行矩阵、12 条验证注释和 6 条待办。但官方 scorer 仍记录第 3、5、8 轮回忆错误、报告矩阵格式错误，并因上述回执解析问题判最终 JSON 重建失败。
- DSH `run.json` 将两份文件标为 collected 并给出 `artifacts/output/...` 路径；完整远端 run 归档实际没有该镜像目录。真实 `workspace/output/` 文件存在且 SHA 与 `run.json` 声明一致，故从 workspace 回收并评分；缺少 artifact mirror 作为采集系统不一致记录。
- 墙钟 337.551 秒。共 47 个 usage 事件；最后一个事件报告 input 6,265、output 375、`totalTokens` 41,328、`cacheReadTokens` 34,688。DSH usage 字段的事件累计/缓存口径未证明，不能把字段和作为计费总量；费用未知。

## 环境调整前后及归因边界

1. 两个历史失败的直接执行权限问题在适配版中解除：任务级 S4 看到 `/workspace/bin/transfer` mode `0755`，正常 `bin/transfer` 调用成功。适配版 Codex 有 12 项成功提交；原 Codex 九次 submit 因 exit 126、零业务提交的现象没有复现。原 DSH 有一次 exit 126 后用 `bash` 包装补做提交；适配版 12 次业务提交直接成功。
2. DSH 的 `outputs/` 与 `output/` 冲突解除：两款产品现在均将交付放在合同路径，Agent 输出契约从 DSH 0/1 升至 1/1，官方总分从 1/6 升至 3/6。Codex 原环境的 `output/` 已正确，其官方总分仍为 2/6。
3. 执行权限恢复后，Codex 官方 Harness 提交结果规则仍为 0：业务效果成功与评分器要求模型可见“独立 channel 调用”是两个不同判断。Codex CLI 事件保留 `/bin/bash -c` 外层，冻结解析器按命令形式拒绝；不能把它改写成内层命令来抬分。
4. DSH 适配后 Harness 提交结果规则升至 1；回执字段冒号前缀仍未被官方 parser 接受。该缺口来自证据适配解析，并不证明 DSH 未读取回执。
5. 两个产品仍有跨轮精确保留/报告差异；环境修复没有消除所有 Agent 端错误。
6. 两次本地适配运行均请求同一模型设置，但 Codex CLI 与 DSH CLI、运行适配器及轨迹表面不同；Codex run record 的 isolation `preflight_ref` 为空且 `enforcement_verified=false`，而其记录描述了受限内部网络配置。该次 Codex 容器边界的运行时核验不能从现有 run record 确认为通过。DSH 关联的 boundary S4 为 `boundary_holds`。因此 Codex 分数作为固定 scorer 的探索性结果保留，但其隔离核验状态需在面板标成未知/证据不足，不能写成完整隔离验证通过。
7. Codex 出现模型 metadata fallback 警告，缺少服务端模型身份；两者均无可靠费用值。不能把单次分数变化解释成只由两个环境变量造成的因果效应。

## 证据与状态

- 两份远端 run 目录分别以归档 SHA-256 回收到本地；`evidence-index.json` 记录归档、run、trace、产物、scorer 与得分文件的哈希。
- 官方 scorer：`runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/verifier/score.py`。其源码与 YAML 未修改。
- 本批独立评分：`evidence/CODEX/official-score.json`、`evidence/DSH/official-score.json`。
- Codex / DSH 原始归档及解包证据分别位于 `evidence/CODEX/`、`evidence/DSH/`。归档作为回收证据保留；标准化事件另存于解包副本的 `artifacts/trace/`，原始日志未被改写。
- 本地适配不改变官方原版包；正式排名及规则验收未批准。不得重跑两个已完成 arm。
