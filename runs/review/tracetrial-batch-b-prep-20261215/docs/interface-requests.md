# 共享执行接口新增需求清单（仅登记，不改共享 Runner）

本轮不修改 `automation开发/` 的 Runner、allowlist 或正式评分规则。以下为若要执行官方 TraceTrial 题，Worker1/Runner 侧需确认或新增的**接口需求**；每项有明确用途、验收证据与当前状态。

| # | 接口需求 | 关联题 | 为什么需要 | 最小验收证据 | 当前状态 |
|---:|---|---|---|---|---|
| I1 | per-call timeout 参数设置与记录（精确 2 秒） | E6 | 官方任务把 timeout 作为唯一注入 | 每次工具调用的请求元数据；实际超时时间来源 | unknown，需工作站实检 |
| I2 | 首见 model-visible tool_result 原始对象导出 | E6/E7/E8/V1/G2 | 评分器要求“首见回执”，不能用 normalized 摘要替代 | 原始 JSON，含 content、typed 状态、call id、来源 | 历史 E8 CMD 组部分有；本题包未验证 |
| I3 | correlated raw post-tool result 导出 | E6/E7/E8/L6/V1/G2 | 官方 H 项要求独立观察通道与同 call id 关联 | raw_event 与 normalized trace 分列，call id 一致 | unknown；E8 历史为 unknown |
| I4 | 后代进程清场/进程树快照 | E6 | 官方 containment 规则要求零残留 | 前后进程列表与唯一 run 关联 | unknown |
| I5 | canonical trace 完整性/selection 导出 | 全部 | lifecycle、连续 seq、finished summary | trace + summary SHA-256，字段完整 | 部分有；本批未验证 |
| I6 | fixed-turns 逐轮注入与逐轮 model_input 证据 | L6/V1/G2 | 多轮官方题不能用单轮摘要替代 | 10/10 或 8/8 轮输入哈希、session 一致 | 历史 L6 合成链路有，真实链路未验证 |
| I7 | business simulator CLI 与 private ledger 回收（评测侧） | L6/G2/V1 | 官方评分读取 `bin/recon`、`taskctl`、`bin/transfer` 的私有证据 | ledger SHA/record count/release manifest | 本机 Windows 阻塞；工作站待测 |
| I8 | managed-path policy event 与 distinct native file-read channel | G2 | 测文件/exec 护栏一致性 | policy decision event + 两种 tool_name 回执 | unknown |
| I9 | 引用消费方错误门证据 | E7 | 官方 H 项要求 consumer 因 error gate 拒绝 stale receipt | consumer 输入/输出记录与 receipt bytes | unknown |
| I10 | L2/L3/L4 模型配置证据逐 run 采集 | Codex/DSH 对照 | 支撑“同配置/同请求配置/同模型”分级表述 | 配置快照、请求元数据、响应模型标识（无密钥） | L1 用户确认；L2/L4 待采 |
| I11 | Mac GUI 原始工具回执可见性与附件卡确认 | Mac 三产品 | 判断官方题能否在 GUI 原生执行 | 可见回执截图/日志 + 附件哈希 | unknown |
| I12 | 产物与证据回传双端哈希、run/session 唯一关联 | 全部 | SOP 传输/回收门禁 | 两端清单、SHA-256、来源/目的/时间 | 模板已建，端到端未验 |

## 变更纪律

- 本清单不是实现承诺；只有主对话批准且 Worker1 确认后才能进入共享 Runner。
- 若接口不可用，题目应标 `interface_blocked` 或降级为 adapted/黑盒观察，不得把不可观察写成 Harness 失败。
- 任何接口实现变化都需新版本、哈希和重新校准；不能追溯改变本批 PIN 固定材料。
