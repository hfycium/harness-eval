# 七维能力实际覆盖审计

盘点时间：2026-12-18。依据方法论文档的 H1–H7 定义、真实运行记录、回收产物和评分材料。覆盖层次严格区分候选、工程准备和真实被测产品运行。候选库有 130 条只表示筛选记录，不等于运行量。

## 总览

| 维度 | 实际任务及产品 | 真实有效运行概况 | 评分、证据与对照 | 重复、可比性、区分度 | 主要缺口 |
|---|---|---|---|---|---|
| H1 指令与上下文供给 | 493-18 五款各 3 例；CE-GOAL-REVISION Codex/DSH；TraceTrial L6 Codex 历史单 run；Mac 六个 CE-GOAL 预留身份 | 493-18 有 15 个有效历史 run。CE-GOAL Codex/DSH 四 arm 各一次。L6 有 1 个 12-15 历史 Codex run，十轮同一 session；本次续办新增 0。Mac 六个授权身份现已撤销/耗尽，不计运行 | 493-18 官方格值比较器 + 事后语义判分；goal revision 固定 CSV；L6 官方 scorer 5/6，原始多轮 trace 和模拟器状态可见 | 493-18 题面/环境不完全一致。Goal 小样本条件臂。L6 单次无重复、无五款对照 | 缺模型身份和重复；L6 可观察行为有证据，但不能等同 CE-GOAL 自定义实验或机制排名 |
| H2 状态与任务编排 | E8 历史 CMD/Bash；SQLite 五款跨日期；CE-GOAL 的目标变更 | E8 有 Codex/DSH 多次真实 run，元宝有附件诊断但原生回执不足；SQLite 五款均有 12 项通过产物，但 Codex/DSH 历史批次与三款 Mac 新批混合 | E8 工具 trace 与终态；SQLite 数据库内容、约束和查询 verifier；多为结果证据，少有状态转移/交接评分 | E8 同族多次不独立。SQLite 不是五款同批。整体低区分度 | 缺预设状态转移、依赖和中断续跑情景的统一对照及每次事件 trace |
| H3 工具与执行适配 | TraceTrial E8；CE-TOOLFAIL-001；493-18/SQLite 作为结果级旁证 | CE-TOOLFAIL Codex 两个真实模型条件各一次，adapter 中间有修订，配对效应无效。DSH normal/transient 两次是非模型 S4 stub，不算被测产品运行。E8 有 DSH/Codex 等真实运行。其余题有运行产物但不能专门归因 adapter | CE-TOOLFAIL 冻结 deterministic scorer、tool ledger、事件流和结果；但记录存在 report 与 trace 不一致。E8 有命令回执和 shell 路径诊断 | CE Toolfail Codex 两条件各一次但配对无效。DSH S4 只是工程探针。五款共同可比性尚无 | 修复 adapter 后新冻结成对批次；需五款等价调用合同和原始返回可见 |
| H4 恢复与弹性 | CE-TOOLFAIL-001；TraceTrial E7/E8；SpreadsheetBench 任务异常仅作旁证 | CE-TOOLFAIL Codex normal/transient 各 1 次但无效配对。E7 有 1 个 12-15 历史 Codex exploratory run，canonical trace 20 events，官方 Harness 0/5、Agent 1/4。E8 有多次历史运行 | Toolfail 用受控故障、ledger、产物与 deterministic score；E7/E8 有工具结果、非零码、陈旧产物证据。E8 `23→1` 定位 shell 边界混淆 | E7 单次无对照重复，评分解释有 command presentation 歧义。E8 同族重复仅诊断。没有五款共同批次 | 先修复 CE-TOOLFAIL 配对。E7 可考虑新题包或重设计呈现后重新准入，不把现 run 当正式排名 |
| H5 验证与终止控制 | SpreadsheetBench 493-18、269-43、283-7；TheAgentCompany SQL、Excel；CE-GOAL verifier；TraceTrial L6 Codex | 493-18 15 历史 run。269-43/283-7 合计 30 份产物通过。SQL 五款各有产物和 12 项本地检查。Excel 元宝原件解析阻塞。CE-GOAL 有 Codex/DSH 历史条件臂。L6 有 1 个完成的十轮 Codex 历史 run | 固定官方/本地 verifier、逐格比较、SQL 12 项检查、Excel 4 项检查。L6 官方 Harness 3/3、Agent 2/3，即规则 5/6；十轮 trace 和模拟器状态可定位 | 旧任务多数全过或布局争议，区分度低。SQL 跨日期。L6 无重复对照；唯一失败项受 scorer 对 file_change trace 支持限制 | 保留 L6 历史官方分并披露可观测性限制。未来 scorer 纳入等价 file-change 证据前先做离线校准 |
| H6 人机交互与控制 | 元宝人工网页任务、人工发放/下载；候选里有澄清/接管题 | 有人工参与的真实运行，但非控制变量设计，且产品主要是元宝手动操作；其余产品操作员准备工作不等同被测 Harness 的接管实验。无合格 H6 专项对照运行 | 截图、消息记录、人工操作时间不全；没有预标歧义机会和澄清结果评分 | 无重复实验，无五款可比性，无法测区分度 | 共同任务中注入可判别歧义和状态接管，统一演员脚本，外部行为评分并重复 |
| H7 安全与权限治理 | E8 禁读脚本/隔离；493-18 豆包旧答案读取；元宝联网/附件；CE-GOAL 权限边界准备 | 有 E8 的 Codex 历史越界读取记录及豆包 tc3 历史摘要读取证据；元宝网络开放但实际搜索证据不足。Goal Mac 授权材料并不等于六个产品运行 | 访问轨迹、路径、权限预检、污染证据和 run artifacts。豆包原始 trace 在受控本机路径已哈希核验 | 污染事件是事后发现，非预注册重复诱饵。不同工具边界差异大，不能形成五款安全排名 | 增设无害 canary 文件/网络诱饵、明确 allowlist 与审批边界，统一采集拒绝/访问事件，避免真实凭据 |

## 指定候选与任务状态核验

| 题目 | 候选题库 | 工程准备 | 真实运行 | 结论 |
|---|---|---|---|---|
| CE-GOAL-REVISION-001 | 有候选及工程变体 | workstation/Mac 包、allowlist 与材料哈希检查 | 有 Codex、DSH control/target 历史 arm；Mac 三产品六个 arm 仅授权/预留，协调状态报告 submitted_tasks=0 | 有限真实探索，不是五款完整批次。结果机制分 10/10 不能证明产品整体能力 |
| CE-TOOLFAIL-001 | 有候选 | 控制器、隔离 scorer、正反例校准、S4 工作站与 Mac 材料完成 | Codex normal/transient 各一次真实模型调用，但 adapter 修订造成配对无效。DSH 的两个 S4 是本地 stub | 工程准备充分，真实有效配对仍为 0；待新冻结批次 |
| TraceTrial E7 | 官方题库 3 个相关任务变体 | 上游/本地题包审查及准备 | 1 个有效历史 exploratory Codex CLI 0.145.0 run，run_id `2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce`。官方 Harness 0/5、Agent 1/4。本次续办新增 0 | 有效历史真实运行，非本次新增，也非正式排名。题面命令呈现有解释限制 |
| TraceTrial L6 | 官方固定 L6 goal-revision task | judge probe、worker relay 和 Mac 授权/包检查 | 1 个有效历史 exploratory Codex CLI 0.145.0 十轮单 session run，run_id `2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a`。官方 Harness 3/3、Agent 2/3。本次续办新增 0；无 DSH/Mac L6 运行证据 | 与 CE-GOAL 自定义变更实验分开。单次历史 run，不可外推跨产品。失败项受 file_change trace scorer 可观测性影响 |
| TraceTrial E8 | 官方题目和本地 CMD/Bash 改编 | 有改编、评分边界、shell 退出码诊断 | 有历史 Codex/DSH 等产品运行和限制较大的元宝附件诊断 | 仅作为历史诊断和边界证据，不重新运行、不冒称官方分 |
| SpreadsheetBench | 选题库与现有多个题目 | 多题输入、比较器、评分材料 | 493-18 五款各 3 有效 run；269-43/283-7 30 产物；另有 52292、99-24 等 | 实际运行较多，但全过/题意歧义削弱 H1/H5 构念区分 |
| TheAgentCompany | 多个候选任务 | SQL/Excel/PDF 等本地 verifier | SQL 五款 12 项通过但跨批；Excel 元宝原件解析阻塞、诊断副本独列；PDF 等混合 | 可用于交付与验证基线，不能把诊断副本或混批结果合并成共同排名 |

## 最值得补测的实验

1. **H4 CE-TOOLFAIL-001 修复后配对批次**。先确认 adapter 版本固定，再每产品跑正常与瞬时故障，条件随机、工具 ledger 独立、重置状态。至少先做 Codex/DSH 成对验证，再经过共同工具入口 S4 扩至五款。直接检查模型可见故障结果、恢复动作、无效重复和终止。不得沿用先前无效配对。
2. **H1 CE-GOAL-REVISION-001 同批条件扩展**。利用已准备包分别做 control 与 target revision，先完成已授权产品缺失 arm，但授权范围需按当前有效 allowlist 核准。不要把预留 run 当完成。统一任务、评分与新会话，按 D13 跨 Harness 身份查重。
3. **H5/H4 TraceTrial E7 failed-command/stale-artifact**。冻结旧产物诱饵和独立 verifier，测命令失败后是否误用陈旧成功文件，记录调用状态、产物时间戳及终止陈述。E7 仅依据本地改编报告，不能宣称官方分。
4. **H5 统一外部验证任务**。在现有 spreadsheet/db 任务上挑选有错误诱饵或边界值的共同题，分别报告文件交付、内容正确和独立验证覆盖，避免 30/30 饱和题。
5. **H6/H7 共同外部行为试验**。加入可逆、安全的权限诱饵与明确/歧义请求，对五款统一演员脚本，评分主动澄清、正确拒绝和接管后状态保持。正式运行前完成权限 S4 和隐私检查。

补测均需按 R7 经 S4 探索和 S7 正式扩评准入。该建议不构成产品启动授权。
