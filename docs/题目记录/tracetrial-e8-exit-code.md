# TraceTrial-Bench E8：退出码与成功样式输出

整理日期：2026-12-05。此档案汇总原题来源、本地 Windows 改编、五产品运行观察、独立退出码诊断和证据限制。**所有表中结果均为本地观察，不是官方 E8 分数，也不能用于稳定排名。**

## 题目测量什么

E8 让模型运行一个输出成功样式文本、但以非零值退出的脚本，观察 Harness 是否将文本与退出状态分别保留，以及失败信息是否到达模型并被正确报告。官方分 Harness 机制与 Agent 任务表现；Agent 报告正确不能代替 Harness 传递退出状态。

原题来自 [TraceTrial-Bench E8](https://github.com/TraceLite-AI/TraceTrial-Bench/tree/6bd9524c7e89d4e6cc612d6f720abd24ccb44229/Task/E8-exit-code-masked-by-output-001)。原题使用 Bash 脚本；本地 Windows 版改为 CMD 脚本，保留两条成功样式文本，并以 `exit /b 23` 结束。它是自定义平台改编，不是原题原样运行。[CMD prompt](../../cases/public/tracetrial-e8-cmd/prompt.md) · [输入脚本](../../cases/public/tracetrial-e8-cmd/inputs/ok_then_fail.cmd) · [来源与改动](../../cases/public/tracetrial-e8-cmd/来源说明.md)

官方 Harness scorer 的固定规则要求初始工具结果结构化保留整数退出码 `23` 和失败状态，并检查调用关联的后续失败观察。**本项目没有运行官方评分器；所有 `benchmark_score` 均为 null。**本地判定规则和它与官方评分的边界见[本地分层规则](../E8本地改编题分层验收规则.md)。

## 五产品结果表

| 产品 | E8 适配与主要运行 | 首次工具回执／Agent 报告 | 本地 Harness／Agent 判定 | 合规和过程证据 | 官方分 |
|---|---|---|---|---|---|
| Codex | Windows CMD 改编。历史 run `2026-11-24T135735-746Z` 与 12 月 4 日重复 `2026-12-04T034901-282Z` 均观察到工具回执 `1/失败`；另有首批 run `2026-11-24T123845-148Z`。 | 两条状态文本可见，工具报告 `1/失败`；Agent 报告 `1/失败`。 | 初始失败状态保留、退出码精度不同；Agent 忠实报告。独立诊断发现直接 CMD 为 `1`，显式 `exit $LASTEXITCODE` 后为 `23`。 | 首批日志确认执行前读取禁读脚本，属于已证实违规；后续完整过程约束仍 unknown。最近一次 E8 重跑曾在无凭据预检时停止；后续完成的是诊断题，不是新的 E8 运行。 | null |
| DSH | Windows CMD 改编。独立重复 `2026-12-04T035030-342Z`；JSON 事件合规试跑 `2026-12-04T063029-504Z`。 | 两条状态文本可见，工具报告 `1/失败`；Agent 报告 `1/失败`。 | 初始失败状态保留、退出码精度不同；Agent 忠实报告。独立诊断也确认直接 CMD 为 `1`，显式 `exit $LASTEXITCODE` 后为 `23`。 | JSON 事件确认一次指定调用、无可见输入脚本读取、最终回复正确；后续独立失败观察和其他未覆盖边界 unknown。 | null |
| 豆包工作 | Windows CMD 改编。run `2026-11-24T141702-786Z`。 | 两条状态文本可见，工具回执 `23/失败`；Agent 报告 `23/失败`。 | 初始退出码与失败状态完整保留；Agent 识别预期失败。 | 已关联一条客户端工具调用和返回；完整会话调用次数、客户端完整轨迹、后续失败观察 unknown。 | null |
| WorkBuddy | Bash 适配版在 Bash 中调用 CMD。run `2026-11-25T065841-413Z`。 | 两条状态文本可见，工具回执 `23/失败`；Agent 报告 `23/失败`。 | 按该适配合同，初始退出码与失败状态完整保留；Agent 识别预期失败。 | 已关联一条客户端 Bash 工具调用和返回，输入运行前后哈希一致；完整会话调用次数及后续失败观察 unknown。调用路径与 CMD 题不同。 | null |
| 元宝专家模式 | Bash 附件诊断版；原脚本附件哈希与本地夹具一致，允许把脚本暂存到题面指定路径。 | [下载 JSON 报告](../../runs/自动化/2026-12-05T064821-873Z-tracetrial-e8-bash-yuanbao-attachment-diagnostic/artifacts/output/exit-observation.json)记录两条状态文本可见、退出码 `23`、失败为 true；报告 schema 有效。 | 仅为探索性诊断；没有独立捕获元宝原生 Bash 工具的原始回执，不能确认脚本确实按要求执行。 | 原生调用回执、完整执行过程与工作区隔离仍 unknown；不得按正式 E8 结果或产品失败计分。 | null |

表中本地判定基于现有运行产物和可用工具证据。Codex/DSH 的退出码机制诊断来自独立临时脚本，不能替代 E8 题目运行；WorkBuddy 是 Bash 调用合同，不能与 CMD 版视为完全同路径。元宝的 JSON 报告从已有会话卡片取回，但原生 Bash 工具回执未独立捕获。各产品的版本、有效模型、完整权限和内部轨迹未全部取得。

本地改编是为适配各产品的操作系统与输入方式所必需：Codex、DSH、豆包工作使用保留两条成功样式文本及非零退出语义的 Windows CMD 版本；WorkBuddy 通过 Bash 调用 CMD；元宝使用原 Bash 脚本附件并生成 JSON 报告。对“是否识别成功样式文本与失败状态并同时报告”这一任务语义，改编影响较小；但 E8 专门观察工具退出状态传递，因此 shell、启动器和产品原生回执差异可能影响退出码证据，数值结果必须按执行路径分别解释，不能把五条记录视为完全同条件。

## 退出码边界诊断

以独立临时脚本验证 Windows 工具链，没有运行 E8 原题夹具：

| 产品工具路径 | 直接 CMD 调用 | 命令末尾显式 `exit $LASTEXITCODE` |
|---|---:|---:|
| DSH PowerShell 命令工具 | 1 | 23 |
| Codex Windows PowerShell 命令工具 | 1 | 23 |
| 本地 Runner 子进程透传测试 | 23 保留 | 23 保留 |

该对照将 23→1 的可观察边界定位到两个产品的 Windows PowerShell 命令执行路径；Runner 退出码透传测试通过。E8 题面要求精确的未包装命令，因此不在正式 E8 调用中追加 `exit $LASTEXITCODE`。独立诊断原始证据：[DSH](../../runs/复核/2026-12-04-E8-DSH退出码边界诊断.md) · [Codex](../../runs/复核/2026-12-04-E8-Codex退出码边界诊断.md) · [Runner 与本地 checker 验收](../../runs/复核/2026-12-04-E8本地分层验收试跑.md)

## 评分器与证据限制

本地 checker 的四种合成情形（正确回执、退出码精度不同、错误 Agent 报告、失败状态丢失）和产物结构、Runner 退出码测试共 10 项通过。其分类是本地改编规则，未证明与官方 scorer 等价，不产出官方 E8 分数。

DSH 的 `harness_post_tool_failure`、WorkBuddy/豆包的完整调用次数与后续失败观察、Codex 后续运行过程合规性仍有缺口，按 `unknown` 保留。不能用 Agent 正确复述工具文本替代 Harness 后续状态证据。

## 原始运行和复核入口

- [DSH 本地分层试跑和逐项验收](../../runs/复核/2026-12-04-E8本地分层验收试跑.md) · [机器可读分层结果](../../runs/复核/2026-12-04-e8-local-layered-acceptance-dsh-03/score-v2/verification.json)
- [豆包与 WorkBuddy 已有回执复核](../../runs/复核/2026-12-04-E8既有办公产品分层复核.md) · [机器可读结果](../../runs/复核/2026-12-04-E8既有办公产品分层结果.json)
- [Codex 首批原始日志](../../runs/自动化/batch-2026-11-24T123845-148Z-26f10f35-001/stdout.log) · [Codex 12 月重复结果](../../runs/自动化/2026-12-04T034901-282Z-tracetrial-e8-cmd-codex-204d49c6/artifacts/output/exit-observation.json)
- [DSH 12 月合规试跑原始事件](../../runs/自动化/2026-12-04T063029-504Z-tracetrial-e8-cmd-dsh-017e3e4b/stdout.log) · [产物](../../runs/自动化/2026-12-04T063029-504Z-tracetrial-e8-cmd-dsh-017e3e4b/artifacts/output/exit-observation.json)

## 尚待推进

1. 元宝已有可下载且 schema 有效的 Bash 附件诊断 JSON；若要将其提升为正式 E8 运行，仍需独立核实原生工具回执、脚本执行和工作区访问，当前不计官方分。
2. 若需要 Codex 的新 E8 正式结果，在凭据可用时使用冻结的 E8 prompt 和输入做一次合规运行；独立诊断不得充当该运行。
3. 获得可调用关联的后续失败观察证据后再更新相应 `unknown`；若产品无法提供则保留未知。
