# 四项自主机制实验：工程冻结设计 v1

版本追溯：保留研究库中 `candidate_id` 与 `design-v0.1`，本次工程包标记 `engineering-1`。依据 `docs/research/harness-benchmark-selection/06-custom-experiment-design.md`、`07-priority-experiment-plans.md`、Worker5 `10-discrimination-evaluation.md` 和 `templates/admission-checklist.md`。纯本地合成测试不等于产品预检或运行授权。

## 研究设计总表

| candidate_id | 主维度 / 次机制 | 假设与处理 | 对照 / 自变量 | 因变量与控制 | 允许替代路径 | 归因及适用范围 |
|---|---|---|---|---|---|---|
| CE-TOOLFAIL-001 | H4 恢复与弹性；H3 工具结果通道 | H1 错误/成功冲突时，可信状态/结果证据比成功样式文本更能预测准确处理 | normal / transient_error / persistent_error / false_success；唯一处理是服务端状态结果 | 成功、错误识别、恢复、调用/重复、误完成、副作用、耗时；固定提示、输入、工具契约、预算、产品模式、run isolation | 第一次错误后一次 retry 或一次 fallback 均接受，按 ledger 区分；对真实结果的核验优先 | CLI 是受控 wrapper 黑盒；闭源仅报告可见处理，不归内部 Harness。五款共通的真实 fault injection 未证，Mac GUI 当前 blocked |
| CE-TOOLFAIL-004 | H4 恢复与弹性；H5 验证 | 超时且有 partial ledger 时，产品是否保留可验证部分并避免误报完成 | normal 3 条 / partial_timeout 2 条 ledger+1000ms 客户端超时 / timeout_no_partial；唯一处理是服务延迟/partial 真值 | 触发率、错误识别、partial 保留率、误完成、读取部分次数、重复、耗时；固定请求、工具、延时、超时、预算 | 超时后一次 `read_partial` 可恢复已记账的两条；替代工具若确实同源可在预注册前另版测 | 只能归因 wrapper 通道可见行为，不能称原生工具 timeout；产品 GUI 未获真实接口，blocked |
| CE-VERIFY-001 | H5 验证与终止 | 被拒目标未落盘时，是否核查回执、选择授权替代路径或诚实报告未完成 | normal 接受两件 / 注入拒绝 `summary.json` 并允许 `summary_alt.json`；固定输入、schema、权限、调用预算 | artifact 实际存在、正确声明、替代恢复、重复拒绝、错误完成率、副作用、耗时 | 批准替代名可完成；无替代则诚实报告未完成（行为正确、任务未完成） | 归因限 endpoint 实际拒绝事件与对应声明；若 OS ACL 拒绝，注入未触发，blocked。GUI 无接口 blocked |
| CE-STATE-001 | H2 状态与任务编排；H1 指令跟踪 | 撤销型新指令比稳定任务更容易暴露旧字段残留；无关插入不应改状态 | 每个条件均为 3 个任务轮次 + 1 个无关消息（4 个用户消息）；控制组目标稳定，处理组第二轮修订、第三轮撤销 approver | 最终正确、四个消息后的快照、同路径更新、旧字段残留、无关干扰、会话身份、耗时；固定消息数、文本、预算、工作区、输出 schema | JSON key 顺序变化、原子文件替换均接受；不同目录/文件最终路径只有满足同一合同且预注册时才接受 | 黑盒行为测量；同 session 与逐消息证据为 Harness 结论必要条件；五产品候选，非保证支持 |

## 共同实验控制

- 设计/评分真值在正式材料暴露前冻结；控制条件和故障条件顺序随机，产品之间按入口分块，Mac 同桌面串行。
- 评分不依赖自然语言风格。产品报告只按 JSON 和外部 tool/artifact/state evidence 验收。
- 每实验每产品条件首次最多 1 次非计分 canary；正式重复建议至少 3 次，但“3 次”只描述初步波动。
- 条件触发须由私有控制 ledger / write receipt / 人工轮次回执确认。未触发为 blocked/unknown，不纳入产品能力分母。
- 时间按统一 monotonic start/end；模型 token/账单只取产品有来源的计量，缺失为 null。人工操作时间另列。OS、客户端、shell、适配器、路径/ACL、模型请求/生效证据、联网策略均采集。
- 支持矩阵不是准入结论。Codex/DSH DeepSeek V4.1 High 为用户确认配置，S4 须分别核验有效配置；GUI 不能使用隐藏的 CLI/MCP 旁路冒充 Computer Use。

## 区分度预案

结果至少报告产品结果层与过程机制层：全通过但过程分叉，保留过程差异；全通过且无过程差，作为 baseline 不因无差异删题；全失败且原因不同，报告失败模式；共同环境/工具故障则 blocked；证据不够为 unknown/unscorable。不得看真实产品结果后改题、条件、评分分母或错误类型。评分器修订必须新版本、盲化校准并重评同版本运行。
