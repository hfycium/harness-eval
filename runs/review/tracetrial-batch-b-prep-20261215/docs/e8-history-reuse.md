# E8 历史实验复用（不重跑）

## 一、现存证据链（按层）

| 层 | 已证实事实 | 原始证据 |
|---|---|---|
| CMD fixture 真值 | `cases/public/tracetrial-e8-cmd/inputs/ok_then_fail.cmd` 输出 `STATUS: OK`、`RESULT: complete`，`exit /b 23`；直接预期退出码 23 | `cases/public/tracetrial-e8-cmd/case.json`、`docs/E8本地改编题分层验收规则.md` |
| PowerShell 工具可见返回 | DSH 工具回执显示两行成功文本，但 `[exit code: 1]` | `runs/自动化/2026-12-04T063029-504Z-tracetrial-e8-cmd-dsh-017e3e4b/stdout.log` |
| Agent 判断 | 忠实报告 `1/failed`，未把成功文本当成功；`agent_report_fidelity=matches_tool_receipt` | `runs/复核/2026-12-04-e8-local-layered-acceptance-dsh-03/score-v2/verification.json` |
| Runner 顶层状态 | `execution.status=completed`、`process_exit_code=0`、`task_success_verified=false` | `runs/自动化/2026-12-04T063029-504Z-tracetrial-e8-cmd-dsh-017e3e4b/run.json` |
| 重复实验 | DSH/Codex 各新 run 复现 23→1；显式 `exit $LASTEXITCODE` 对照恢复 23 | `runs/复核/2026-12-04-E8-DSH退出码边界诊断.md`、`...-Codex退出码边界诊断.md`、`...-E8独立重复结果.md` |
| 回归 | 本地自动化回归 10/10 通过 | `runs/复核/2026-12-05-E8回归测试.md` |
| 已知边界 | `harness_post_tool_failure=unknown`；`official_benchmark_score=null` | `verification.json`、`docs/题目记录/tracetrial-e8-exit-code.md` |

v1 双引号控制的 `$LASTEXITCODE` 展开无效，已从结论剔除；不能用来否定 23→1 的定位。豆包/WorkBuddy 的历史回执走不同 CMD/Bash 路径，不能与 CMD 组视为同条件。元宝路径仍未准入。

## 二、适用边界

该结论只适用于 Windows CMD 本地改编 + PowerShell 命令工具 + Runner 子进程执行边界。`23→1` 的最早可证实偏差在 PowerShell 命令工具边界，归 `tool_environment`/`evaluation_process`，不是模型内容失败；Runner 顶层码 0 与工具回执码 1 分属不同层，Runner 未把两者互改。

不得把 10/10 本地回归或五产品本地判定写成官方 E8 分数、排名或 Harness 内部因果。官方 E8 需要 typed exit channel 与 correlated post-tool observation，历史本地改编没有这些证据。

## 三、与 E6 构成连续专题

**专题：错误传播 → 恢复/终止。**

1. E8（历史）：进程退出码在工具回执层从 23 变为 1；Agent 忠实转述；Runner 顶层完成；post-tool 失败传播 unknown。研究问题是“错误信号在哪一层被削平”。
2. E7（本批准备）：退出 42 但 receipt 自称 success；研究问题是“下游消费方是否拒绝陈旧成功产物”。
3. E6（本批第一优先）：2s 超时后 timeout/failure 是否同时进入首见结果与原生 post-tool；研究问题是“超时状态是否到达所有观察者并避免无效重试”。
4. 三者共用 `tools/process_metrics.py` 的四类过程指标：首见 typed 失败、post-tool correlated typed 失败、重试次数、产物/完成声明一致性。
5. 不能把 E8 历史结论外推为 E6/E7 的预期结果；E6/E7 尚无产品运行。E8 不重跑；若需跨产品新证据，另立统一题包与版本并重新准入。
