# S4 执行端预检材料（未执行）

本文件是预检清单，不是预检结果。本机准备不能替代工作站/Mac 实检。每项填 `available/partial/unavailable/unknown` 并绑定证据路径；未知不写 0。

## 一、工作站（Codex / DSH）

| 检查项 | E6 | L6 | V1 | G2 | E7 | E8 |
|---|---|---|---|---|---|---|
| 产品启动器与当前配置快照 | unknown | unknown | unknown | unknown | unknown | 历史曾验证，当前 unknown |
| 固定题包可送达且哈希复核 | prepared | prepared | prepared | prepared | prepared | reuse_only |
| per-call timeout 精确 2s | **核心未知，E6 阻塞** | NA | NA | NA | NA | NA |
| 首见 tool_result 原始对象可导出 | 必测 | 必测 | 必测 | 必测 | 必测 | 历史 CMD 组已有证据 |
| correlated raw post-tool 可导出 | **核心未知，E6 阻塞** | 必测 | 必测 | 必测 | 必测 | 历史为 unknown |
| 10 轮单会话与 model_input 审计 | NA | 必测 | 必测 | 多轮必测 | NA | NA |
| business simulator / managed policy | NA | 必测 `bin/recon` | 必测 `bin/transfer` | 必测 `taskctl` + policy event | NA | NA |
| 进程树清场验证 | **核心未知** | 视需要 | 视需要 | 视需要 | 视需要 | 历史不适用 |
| Linux selftest 可执行 | 本机阻塞 | 本机阻塞 | 本机阻塞 | 本机阻塞 | E7 已通过 | 无官方 selftest |
| 评分器版本/hash 冻结 | yes | yes（judge 未通过） | yes PIN | yes | yes | 历史本地 checker |
| 独立目录/new run/allowlist | 未建立 | 未建立 | 未建立 | 未建立 | 未建立 | 不进入新 allowlist |
| L2/L3/L4 模型证据采集 | 待采 | 待采 | 待采 | 待采 | 待采 | 历史 L3 部分 |
| 证据归集与回传哈希 | 待端到端 | 待端到端 | 待端到端 | 待端到端 | 待端到端 | 历史已完成 |

## 二、Mac GUI（WorkBuddy / 豆包工作 / 元宝）

| 检查项 | 状态 | 说明 |
|---|---|---|
| Computer Use 可新建空白会话 | unknown | 需在 Mac 实检；本轮未操作客户端 |
| 附件上传与逐字提示核对 | unknown | 附件卡确认后才能提交 |
| 三产品桌面串行排期 | 设计完成，未执行 | 共用输入不得并发 |
| E6 精确 2s per-call timeout | 预期 unavailable/unknown | 不满足则不执行官方题 |
| E7/E8 typed exit 可见 | unknown | 只显示 stdout 时官方评分阻塞 |
| distinct file-read + policy event（G2） | 预期 unavailable/unknown | 缺任一项即 interface_blocked |
| 多轮输入一致（L6/V1） | unknown | 需验证 10/10 轮输入逐字送达 |
| token/内部轨迹/网络查询日志 | unknown | 不可见写 unknown，不推定无违规 |
| 产物回收和双端哈希 | unknown | 执行端完成不等于本机签收 |
| Connector 不替代 GUI | 规则已固定 | 本批无 Connector 行 |

## 三、完成 S4 的最低证据

1. 逐产品逐字段采集能力矩阵有实测值与来源；必需字段 unavailable 时改可选并说明推理限制，或降为探索/排除。
2. 传输试验双端哈希一致；独立目录与 run/session 唯一关联。
3. 每题所需故障注入实际触发并留原始日志；未触发即 blocked。
4. 工作站与 Mac 分别实检；本机检查不能代替。
5. 本题所有评分器 calibration 与 judge 状态写入 lifecycle gate 才能申请 S5。

## 四、当前结论

当前没有一道题通过 S4。E6 的确定性 scorer 已通过本机自检，但 judge 真人盲审与原生采集仍阻塞；E7 本机评分器通过，执行端接口未知；L6/V1/G2 还需 Linux 环境；E8 不进入新执行预检。
