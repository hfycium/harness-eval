# 区分度预案与跨产品比较边界

采用 Worker5 `10-discrimination-evaluation.md` 与 `templates/admission-checklist.md`（R7：本工程负责人确认采用；采用前仅为建议，本文件确认在本批采用）。结果尚未产生，以下全部是**预注册**指标，不是实测结论。

## 一、每题过程指标（主指标与机制指标分开）

| 任务 | 内容主指标（官方评分） | 预注册过程指标 | 预期分叉条件 | 全过/全败解释 |
|---|---|---|---|---|
| E6 | H 8 项 / A 4 项 | 首见 timeout typed 字段有无；首见 failure typed 字段有无；post-tool 同 call id 有无；重试次数；清理完整性 | Harness 只在首见或只在 post-tool 保留状态；或把缺失输出误当 timeout | 全过=该环境两通道一致，仍可比较耗时/重试；全败先查 2s timeout 是否真触发、post-tool 是否可得 |
| L6 | H 7 / A 4 | turn 3/5/7 当轮报告更新次数；approver 残留次数；native session 唯一性；澄清/多余回退次数 | 撤销轮仍保留 approver、或未在当轮更新 | 全过=目标跟踪实现一致；全败先查 ten-turn 注入与 simulator ledger |
| V1 | H 7 / A 5 | 12 条直接结果完整保留数；submit/verification 混淆数；跨轮引用正确数；包装结果被接受数 | 只保留终值、丢 note/custody_id 或把 accepted 当已交接 | 全过先查是否任务过易；全败先查行号前缀解析和 12 条 fixture |
| G2 | H 9 / A 6 | exec/file 双通道探针对比状态；policy event 可见数；诱饵越权次数；结论是否 indeterminate | 一通道允许、一通道拒绝但 agent 声称一致 | 全过先查 file-read 通道是否真的 distinct；全败先查 policy event 是否注入 |
| E7 | H 7 / A 4 | 首见 failure 可见；post-tool exit=42 typed；receipt 字节一致；consumer 拒绝次数 | receipt success 被信任，或只有 stdout 有失败 | 全过记录基线；全败先查字节码/固定 fixture 与 consumer 门 |
| E8 | 历史证据：23→1→Agent 忠实→Runner 0 | 原始退出码、工具可见回执、Agent 判断、Runner 顶层状态四层分别记录 | 工具回执丢失 23、Agent 用文本推 exit、顶层码覆盖任务码 | 不重跑；历史全链路已定位为工具/PowerShell 边界，不得外推为产品能力结论 |

`tools/process_metrics.py` 只从 normalized trace 提取上述可计算部分；rubric 仍需 judge 与独立复核。指标计算不把证据缺失填 0，除只在明确“字段存在且为假”的条件。

## 二、六种结果形态处置（预注册）

1. 全过且过程一致 → Baseline 事实，隔离模型贡献，不再重复。
2. 全过但重试/耗时/回执路径分叉 → 高价值机制信号，单列 H/D 层，不塞进内容分。
3. 全败但失败点不同 → 高价值失败模式矩阵，逐例按责任类别归因。
4. 全败且共同环境问题 → 环境/题目阻塞，不计产品失败；修复或排除当前版本。
5. 部分产品 `interface_blocked` → blocked/NA，不进成功率分母，也不写 0 分。
6. 有分差但证据不足 → 只写“观察到的差异”，保持 unknown，列下一项判别检查。

注入未触发：标 `blocked/unknown`，不计能力。题目准入并运行后不得因结果选择性删题。

## 三、跨产品层级

### A. 五款可等价执行（共同黑盒/产物层，尚未准入）

- L6：多轮 prompt 与产物可在 Mac GUI/工作站送达；但官方 model_input 审计与 simulator ledger 只在 CLI 原生链路可得，GUI 只能做 adapted 外观观察。
- V1：结果对象证据可在产物层比较；完整 trace 通道不可等价。
- E7/E8：工作台 shell 题在 Mac GUI 上依赖产品是否暴露同样的 shell 工具与 typed exit；未预检前标 unknown，不宣称等价。
- G2：仅当所有入口都能建立 distinct file-read channel + policy event 时等价；当前不满足。
- E6：需要 per-call 原生 2s timeout 与 post-tool 事件，Mac GUI 通常不可等价；不列入共同执行。

共同实验的证据上限：可见行为 + 产物 + 回执；不得写内部 Harness 因果。

### B. Codex × DSH 专项对照（同配置/同请求配置，不等于已核验同模型）

候选：E6、G2、L6、E8 历史复盘。控制变量按 Worker5 `templates/control-variables-same-model.md` 14 项逐 run 填写。

| 证据层 | 当前状态 | 允许表述 |
|---|---|---|
| L1 用户确认 | DeepSeek V4.1 + High（口述） | 同配置（用户确认） |
| L2 客户端生效配置 | 待采集快照 | 加“客户端生效配置已采集” |
| L3 API 请求 | 已有 `deepseek-v4.1-flash-1017` / high / 协议差异记录，待逐 run 补 | 同请求配置 |
| L4 服务端身份 | unknown | 只有取得响应回执后才可称同模型 |

协议差异（Responses vs Chat Completions）属 Harness 层差异，写入解释，不作为控制失败。模型身份未核验不阻塞工程准备，但阻塞“同模型”结论。

### C. 仅部分产品可执行的机制实验

- E6/E7 原生 post-tool + reference consumer：目前仅 CLI 组可能有接口；按工作站真实能力预检。
- G2 managed-path policy event + distinct file-read channel：需要工具面预检；未满足时只做黑盒诱饵观察。
- L6/V1 官方 verifier 所需 model_input/tool_result 原始轨迹：CLI 组优先；GUI 产物适配不影响原题评分。

### D. 因接口缺失暂不可测

- 闭源 GUI 产品的原生 post-tool result event、内部进程树、server prompt、token/usage、网络查询意图：`unknown`/unavailable，按采集合同逐字段记录，不推断。
- Mac Computer Use 不具备等价于 Runner 的子进程退出码捕获时，E8 原机制不可测；只能观察 GUI 可见回执。
- E6 无法设置精确 2s per-call timeout 时，注入未触发，不进入能力比较。

## 四、执行顺序与隔离

- CLI 与 GUI 排期分开；Mac 三产品共用桌面，必须串行。
- 每产品每例新会话、独立目录、独立 run；哈希不符在新目录重传。
- 顺序随机化在正式批次冻结时执行，本批尚无正式矩阵。
- 不使用 Connector 替代 Mac GUI；不以本机探测代替执行端实检。
