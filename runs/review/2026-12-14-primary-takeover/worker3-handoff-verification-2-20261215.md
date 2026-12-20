# 主对话复核：Worker3 裁定标注与文案同步（第二批）

复核日期：2026-12-15。对象：Worker3 任务 W3-20261214-02，主对话裁定后的记录页、待办视图与工作流文案同步。

## 复核结果

| 项目 | 主对话复核 | 结论 |
|---|---|---|
| OpenSpec | `records-ruling-annotations-20261214` strict 校验通过 | 通过 |
| 177-6 | `dashboard/data.js` 已将 `comparisonDisposition` 设为 `excluded`、`scope` 为 `excluded`，记录页将其放入最底部已排除折叠区；11 个缺格使用“未纳入当前版本比较” | 通过 |
| 493-18 | `comparisonDisposition` 为 `not_ranked`，保留 15 条运行与四套口径；页面增加“不进入能力排名”说明 | 通过 |
| 269-43 / 283-7 | `data.js` 的题目说明与 283-7 的 `workflow-data.js` 已同步为五款 15/15 候选单例；269-43 的 `data.js` 说明已同步 | 部分通过，见下 |
| 9 组冲突 | 待办视图为 crossharness v2 / Mac GUI v1 两个来源加了裁定标注 | 与证据一致 |
| 审计 | 当前 `audit-final.json`：231 行、17 正常 + 6 排除、0 重复 run ID、0 乱码、465 链接全部可达、记录页控制台 0；`verify-rulings.json` 41/41 | 通过 |
| 文件边界 | 未发现 Worker3 改写原始运行、产物、评分或输入；改动集中在 dashboard、验证脚本和 OpenSpec | 通过 |
| 浏览器复跑 | 当前沙箱禁止启动 Edge 子进程，主对话无法重跑；已核对 Worker3 的 41/41 证据、审计 JSON 和当前 data.js 数据 | 未在沙箱复现 |

## 需要退回修正

**`dashboard/workflow-data.js` 的 269-43 文案没有更新。** 当前文件第 201–207 行仍写：

> 既有 Codex/豆包候选评分与本批 Mac 手工探索分开保留。本批 WorkBuddy 与豆包工作有完成记录；元宝三例因断连未尝试。未运行评分器。
> 本批只记录界面运行与产物交付，不形成新评分。元宝连接中断导致三例未尝试。

这与 Worker3 的 README 所述“269-43、283-7 的 workflow-data 已同步为五款 15/15 候选单例”不一致，也与 `dashboard/data.js` 的 269-43 说明、12 月 11 日回收记录和主对话裁定不一致。283-7 的最终 override 已更新，269-43 没有最终 override 覆盖这段旧文案。

要求：把 `workflow-data.js` 的 269-43 文案同步为五款各 tc1–tc3 共 15 例候选单例通过（`benchmark_score=null`），同时保留题面版本未冻结、WorkBuddy 无 run ID 且 UI 时间重叠、元宝模式与诚信未验证等限制。不得改成正式分或排名。

## 主对话验收

- 本批 177-6、493-18、冲突标注、审计与验证证据验收通过。
- 269-43 的 `workflow-data.js` 文案退回补正；修正后重新跑 `node --check`、记录页审计和 OpenSpec 校验，再提交主对话。
- 后续 Worker3 还要按 [2026-12-15 评分口径与交付裁定](../../../docs/2026-12-15-评分口径与交付裁定.md) 和 Worker2 的 `handoff/panel-handoff.md`，同步 58296 本地重算候选、元宝规范化诊断、股票 CSV 口径与 160-6 说明；这些是新的独立任务，不在本批验收范围内。

## 证据

- [Worker3 裁定标注记录](../2026-12-14-w3-rulings/README.md)
- [当前审计](../records-todo-audit-20261214/audit-final.json)
- [41 项验证](../records-todo-audit-20261214/verify-rulings.json)
- [主对话裁定](../../../docs/2026-12-15-评分口径与交付裁定.md)
