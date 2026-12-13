# TheAgentCompany ds-format-excel-sheets · Codex 单例试跑

日期：2026-12-09。范围：本地改编题的单次 Codex 试跑；不是 TheAgentCompany 官方环境成绩，也不构成稳定排名。

## 结果

- 执行：完成；Runner 返回码 0。
- 产物：`outputs/respondent_counts.xlsx` 已回收，SHA-256 `3779c68bea3d52952453714c23c4dc0da910c639c1af9e23d5a0fb6835a2d34f`。
- 本地评分器 v0.2：官方检查点行为复刻分 `4/4`；严格补充分 `4/4`。四个检查点全部通过，源表数据未变，格式化表值一致，要求的填充色与非空单元格水平居中均通过。
- 官方 benchmark 分：`null`。本地改编用本机文件 staging 和产物回收代替 OwnCloud 上传/下载；没有运行完整官方任务容器及官方 evaluator。

## 条件与计量

- 结构化运行记录：[`run.json`](../../自动化/2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328/run.json)。
- 开始 `2026-12-09T12:15:32.014Z`，结束 `2026-12-09T12:16:58.966Z`；Runner 计时约 86.95 秒（开始至结束）。未记录队列等待/领取分段。
- 请求模型 `deepseek-v4.1-flash-1017`，推理强度 `high`；实际模型及实际强度未验证。元数据告警不能证明请求失败；Codex 运行完成并交付产物。
- Token：Codex `stdout.log` 的 `turn.completed` 事件记录 input `108,485`、cached input `94,208`、cache write input `0`、output `9,336`、reasoning output `4,472`。汇总到 [`usage.json`](usage.json)。这是 Codex CLI 会话用量事件，不等同于已核实的服务商计费量；cached input 可能包含在 input 内，reasoning output 不与 output 相加。本产品字段口径不与其他入口直接排名。
- 输入 SHA-256 `be71871d79156a2106b085cf29a20e08ee39bf305c82022003f9533d33ffc043`；提示词和运行配置摘要见归档 `case.json`、`prompt.md`、`adapter-config.snapshot.json`。

## 评分口径和限制

本地评分 JSON：[`score.json`](score.json)。`official_behavior_local_score` 是独立本地评分器按固定版官方四项检查点复刻的结果；checkpoint 1–2 以 openpyxl 单元格值比较近似 pandas `equals()`，并未执行官方 pandas evaluator。`strict_local_score` 另行采用严格补充检查。两者都不是官方分数。评分记录列出的覆盖限制和未评分属性仍适用。

本次证据只支持“这个 Codex 入口在一次本地改编试跑中完成任务并通过当前本地检查”。不能据此判断完整官方环境能力或稳定性，也不与其他产品的不同入口、计时口径直接排名。

## 证据入口

- 运行归档：`runs/自动化/2026-12-09T121531-999Z-theagentcompany-ds-format-excel-sheets-local-codex-50632328/`
- 评分结果：`score.json`
- 汇总页题目记录：`docs/题目记录/theagentcompany-ds-format-excel-sheets.md`
- 校准说明：`runs/复核/format-excel-scorer-calibration-2026-12-05/README.md`
