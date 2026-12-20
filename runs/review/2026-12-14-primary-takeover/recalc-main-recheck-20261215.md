# 主对话对 58296 四份产物的机器复跑

日期：2026-12-15。性质：主对话在已看过 Worker2 结论后的机器复跑，不是独立盲审，不能替代 Worker1 的 `W1-20261215-01`。

## 操作

使用 `runs/review/2026-12-14-worker2-anomaly-review/58296-recalc/score_58296_recalc.py`，以盲审包的冻结输入/答案和四份产物为对象，重新运行 scorer。输出写入本目录 `recalc-recheck/*.json`，未改原记录、原始产物或历史分数。

## 结果

| 产物 | 主对话复跑 verdict | 重算 | 与 Worker2 记录 |
|---|---|---|---|
| WorkBuddy tc1 | `pass_content` | 8/8 | 一致 |
| WorkBuddy tc2 | `fail_input_rewrite` | 7/8 | 一致 |
| 豆包工作 tc1 | `pass_content` | 8/8 | 一致 |
| 豆包工作 tc3 | `pass_content` | 8/8 | 一致 |

四次复跑的 `engine.profile_sha256` 均为 `6d2a7487…dc55`。复跑输出只写在新目录，未覆盖 `58296-recalc/records/`。

## 边界

- 这证明 scorer 在当前机器、当前冻结 profile 和材料上可重复得到同一结果。
- 主对话已看过 Worker2 结论，因此这不是盲审；四份产物的独立判断仍须由未参与构造的评审者先提交。
- 在该盲审提交和主对话复核完成前，scorer v0.3 继续保持候选状态，不冻结、不迁移到 `automation开发/scorers/`。
