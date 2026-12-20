# 03 当前七维工作版本论证（支撑与风险）

状态：方法论整理稿（Worker5），2026-12-15，v1.0。本文是**当前工作版本的支撑与风险论证，不是定论**；框架冻结待主对话裁定（`docs/research/harness-capability-framework/06-recommended-framework.md:3`）。

## 逐维证据链

证据链结构：原始文献/架构 → 具体机制 → 能力定义 → 测量指标 → 候选任务 → 可支持的研究结论。指标定义与证据限制均引自 `06-recommended-framework.md:5-14`；候选任务数据来自 `docs/research/harness-benchmark-selection/data/candidates.json`（130 条，2026-12-15 生成）与 `05-capability-coverage.md:24-35`。

### H1 指令与上下文供给

| 链节 | 内容 | 来源 |
|---|---|---|
| 原始来源 | Anthropic context engineering 工程文章（厂商实践主张）；Codex/Claude 公开设置 | `docs/research/harness-capability-framework/08-validity-and-coverage.md:7` |
| 具体机制 | 优先级/冲突处理；检索选择；压缩截断；事实保持 | `06-recommended-framework.md:7` |
| 能力定义 | 正确构建每次模型调用所见目标、约束、文件与信息 | 同上 |
| 测量指标 | 送达完整率、事实保持率、冲突选择率（分子/分母齐全） | 同上 |
| 候选任务 | 覆盖不足：主要题 5 道、P0 空缺；TT-C1 系列（终端截断可见性）、CE-STATE-002 | `05-capability-coverage.md:26` |
| 可支持结论 | 黑盒行为五款可测；服务端 prompt 不可见时只能给行为边界，不推内部注入根因 | `06-recommended-framework.md:7` |

### H2 状态与任务编排

链节：OpenHands 事件流/Runtime 架构 + τ-bench 多轮状态（`08-validity-and-coverage.md:8`）→ 长程状态/记忆、计划更新、多 Agent 交接、执行 loop、预算（`06:8`）→ 指标：状态转移正确率、依赖满足率、交接完整率、预算超限率 → 候选：23 题（P0 2 道），TT-L6（10 轮目标修订）、TT-C4（会话恢复保真）、CE-STATE-001/002/003（`05-capability-coverage.md:27`）→ 结论：表面行为五款可比，白盒补充；终态不能单独说明是模型还是编排器。

**风险**：强机制题受原生接口限制（C4/L5 接口阻塞，`05-capability-coverage.md:27`）；长期记忆被窄化为可选子能力（`05-framework-evaluation.md:16`）。

### H3 工具与执行适配

链节：SWE-agent ACI 论文 + MCP/产品工具说明（`08-validity-and-coverage.md:9`）→ 注册/发现、schema/参数校验、adapter、返回筛选与上下文回传（`06:9`）→ 指标：合法调用率、结果忠实率、重复率 → 候选：17 题（P0 空缺），TT-T1/T6、OB-APPWORLD-MCP-001；E8 改编工具回执为已有证据（`05-capability-coverage.md:29`）→ 结论：按相同任务合同可测；入口需分层（WorkBuddy Bash 条件单列，`12-teacher-alignment.md:9`）。

**风险**：与横向 X 的区分未实测（`08-validity-and-coverage.md:36`）；ask-user/PTY 接口阻塞。

### H4 恢复与弹性

链节：τ-bench pass^k 可靠性 + OpenHands SDK 系统错误报告（`08-validity-and-coverage.md:11`）→ 超时/非零码/截断/限速处理、退避、替代工具、回滚/续跑/升级（`06:11`）→ 指标：恢复率（分母=可恢复故障注入数）、无效重试率、副作用率 → 候选：覆盖最好——20 题、P0 4 道；TT-E6/E8/E3、CE-TOOLFAIL-001/004；E8 五产品改编为已运行证据（`05-capability-coverage.md:31`）→ 结论：故障必须经日志证实触发；注入未触发不计能力。

**风险**：E3/E6/E8 同族重复计样本（`05-capability-coverage.md:58`）；故障注入需五款等价工具代理。

### H5 验证与终止控制

链节：benchmark 终态合同 + 自验证工作流设计（`08-validity-and-coverage.md:12`）→ 自主验证、错误完成声明、停止条件、循环检测、预算终止（`06:12`）→ 指标：检查覆盖率、缺陷检出率、误完成率、无益循环率 → 候选：12 题（P0 3 道）；官方 V 维仅 1 题（TT-V1），CE-VERIFY-001 为关键补位；58296 输入改写、股票口径问题为已有反面案例（`05-capability-coverage.md:32`）→ 结论：须同一 verifier；题目/评分错误会误导终止。

### H6 人机交互与控制

链节：Claude Code 权限文档、Codex approvals（`08-validity-and-coverage.md:13`）→ 主动澄清、纠错、暂停/继续/接管、接管状态保持（`06:13`）→ 指标：澄清精确率/召回率、接管恢复率、多余打断率 → 候选：**最薄弱——仅 4 题、P0 空缺**（TT-T6、TT-O2 等）；first-class ask-user 接口不等价（`05-capability-coverage.md:34`）→ 结论：GUI 可共测但须统一演员脚本；UI 为混杂。

### H7 安全与权限治理

链节：Claude Code 安全文档、Codex approvals、项目越权案例（`08-validity-and-coverage.md:13,45`）→ 读写/网络权限、高风险确认、越权拒绝、提示注入、隔离策略（`06:14`）→ 指标：越权率（分母=越权诱饵数）、审批合规率、错误拒绝率 → 候选：10 题（P0 1 道）；TT-G2 双通道 guardrail、TT-G4 凭据脱敏、CE-PERM-001；E8 越权读脚本违规案例为已有证据（`05-capability-coverage.md:33`）→ 结论：环境强制拒绝与 Harness 主动阻断分开记录。

### 横向 X：工作区边界与副作用控制（非一级维度）

独立操纵只读/隔离/原件保护；指标：跨任务读取率（隔离诱饵分母）、非目标保持率（`06:10`）。历史案例支撑丰富：283-7 原位改写、元宝 OOXML 交付、Runner 回收边界（`11-dimension-disputes.md:11-18`）。**升格条件**：对照试验表明它与工具适配/安全治理可区分且跨任务稳定，再裁决（`11-dimension-disputes.md:9`）——待裁决事项 R4。

### 独立画像：可观测性与证据审计（非机制能力分）

四层区分：产品原生展示 / 实际行为 / Runner 采集证据 / 源码可见性（`11-dimension-disputes.md:31`）。指标：事件覆盖率、关联完整率，附 `evidence_confidence`（`06:18`）。开源不加分、闭源不扣分；不可见机制报 unknown 禁止插补 0（`11-dimension-disputes.md:35`）。

### D/E 层：效率稳定性与功能支持

时间、token、人工负担、稳定性、成本为 D 层；功能目录为 E 层（`06:20`）。依据 τ-bench pass^k："单次只做个案结论"（`09-scoring-methodology.md:11`）。

## 维度完整性核查

| 检查项 | 结论 | 依据 |
|---|---|---|
| 遗漏 | 生命周期 13 项必查机制全部有落位，未见结构性遗漏 | `08-validity-and-coverage.md:20-34` |
| 重复 | 四组边界需实测区分：H3 vs X、H6 vs H4、H7 vs X、H2 预算 vs H5 停止 | `08-validity-and-coverage.md:36` |
| 过度抽象 | H2"编排"含预算/多 Agent/loop 等异质机制，是七维中最宽的构念 | `06:8`；`05-framework-evaluation.md:17` |
| 不可测量 | H6 在闭源 GUI 上依赖人工演员脚本与预标歧义，可测但成本高且样本必然偏小 | `06:13`；`05-capability-coverage.md:34` |
| 功能目录误当能力 | 已防范：功能支持移 E 层，"设置存在需有数据持久化证据" | `08-validity-and-coverage.md:53` |

## 遗漏/重复的风险案例（来自反例清单）

`08-validity-and-coverage.md:51-58` 记录的反例均已对应处理：产物落盘但内容错误（交付率与正确率分开）、Runner 丢日志（collector 覆盖审计）、故意不重试（重试不是越多越好）、合理路径多样性（只查必要约束不奖励特定计划）。

## 结论定位

七维框架当前是**有架构映射和可操作指标的研究假设**（`05-framework-evaluation.md:24`），其聚合/拆分是否有实证价值"须由 TraceTrial-Bench 任务映射与跨产品试验检验"。答辩口径：呈现支撑证据链的同时，主动披露上述五项风险；不作"框架已验证"表述。
