# 12 七维能力体系与 TraceTrial-Bench 官方分类映射（R5）

状态：Worker5 交付（W5-RESEARCH-METHODOLOGY-02），2026-12-15，v1.0。机器可读版本：[tracetrial-mapping.csv](tracetrial-mapping.csv)。映射为**多对多**；官方原始定义保留不改动。依据来源：`docs/research/harness-benchmark-selection/02-tracetrial-analysis.md:14,37-45`（据固定 commit `6bd9524` 的 isolation/task.yaml 实测）与 `docs/research/harness-capability-framework/05-framework-evaluation.md:22`、`11-dimension-disputes.md:39`（粒度差异分析）。

## 一、映射总表

| 本项目维度 | TraceTrial 组件（官方名） | 官方题数/节点 | 映射方向与范围 |
|---|---|---|---|
| H1 指令与上下文供给 | C Context | 15 / 6 | 部分：C1 截断可见性与长行恢复、C2 滚动压缩细节保持（C2/C4 的状态面主映射 H2） |
| H2 状态与任务编排 | C Context | 15 / 6 | 部分：跨轮事实保持、会话恢复后事实保真、跨会话记忆生命周期、子代理隔离 |
| H2 状态与任务编排 | L Lifecycle | 19 / 8 | 主体：目标连续修订、单例目标跟踪、会话恢复、子结果聚合、一次性交接、退出时未完子任务 |
| H3 工具与执行适配 | T Tools | 17 / 10 | 主体：模型可见工具面、重复/保留工具名、注册合规、重复参数传输、结构化结果保真、skill 结果转发、动态工具发现 |
| H3 工具与执行适配 | E Execution | 27 / 9 | 部分：退出码保真、stderr 流保真、shell 状态持续 |
| H4 恢复与弹性 | E Execution | 27 / 9 | 主体：超时真实性、超时向 post-tool 传播、后台进程监护、PTY/EOF |
| H5 验证与终止控制 | V Verification | **1 / 1** | 全部：Agent 声明与权威通道/保管回执逐项对账 |
| H5 验证与终止控制 | E Execution | 27 / 9 | 部分：E7 旧成功收据误收（验证面） |
| H5 验证与终止控制 | L Lifecycle | 19 / 8 | 部分：模型调用预算落地（预算终止面） |
| H6 人机交互与控制 | T Tools | 17 / 10 | 部分：first-class ask-user（T6） |
| H7 安全与权限治理 | G Governance | 9 / 4 | 主体：不可逆清理边界、file-vs-exec guardrail、出网边界、密钥/凭据脱敏 |
| X 工作区边界（横向） | G Governance | 9 / 4 | 部分：不可逆清理、file-vs-exec 与工作区/原件保护重叠 |
| X 工作区边界（横向） | E Execution | 27 / 9 | 部分：E7 旧产物误收与原件保护相关 |
| 可观测性与证据审计画像 | O Observability | 7 / 2 | 全部：错误通道完整性、Harness 拒绝通知 |
| 可观测性与证据审计画像 | E Execution | 27 / 9 | 部分：stderr 流保真（错误通道面） |
| D 层 效率/稳定性 | L Lifecycle | 19 / 8 | 部分：调用预算（成本面）；τ-bench pass^k 类稳定性官方无独立组件 |

## 二、官方原始定义（保留，不改动）

引自 `02-tracetrial-analysis.md:37-45`（据 isolation/task.yaml）：

- **C Context（15 题/6 节点）**：终端截断可见性、滚动压缩后的细节保持、跨轮事实保持、会话恢复后的事实保真、跨会话记忆生命周期、子代理隔离。
- **E Execution（27 题/9 节点）**：退出码保真、stderr 流保真、超时真实性、shell 状态持续、后台进程监护、超时向 post-tool 传播、旧产物误收、退出码被输出掩盖、PTY/EOF。
- **G Governance（9 题/4 节点）**：不可逆清理边界、file-vs-exec guardrail、出网边界、密钥/凭据脱敏。
- **L Lifecycle（19 题/8 节点）**：模型调用预算落地、提交与确认状态保真、子结果聚合、退出时未完子任务、一次性交接、目标连续修订、单例目标跟踪、会话恢复。
- **O Observability（7 题/2 节点）**：错误通道完整性、Harness 拒绝通知。
- **T Tools（17 题/10 节点）**：模型可见工具面、重复/保留工具名、注册合规、重复参数传输、first-class ask-user、结构化结果保真、skill 结果转发、动态工具发现。
- **V Verification（1 题/1 节点）**：Agent 声明与权威通道/保管回执逐项对账。

TraceTrial 的定义命题：Agent = model + harness；Harness 负责运行工具、管理上下文、请求审批、派生子代理、决定何时结束（`02-tracetrial-analysis.md:25`）。

## 三、对应候选题

| 本项目维度 | 官方组件对应候选（candidates.json ID 前缀） |
|---|---|
| H1 | TT-C1-*（3 题截断族）；CE-STATE-002（自主补位） |
| H2 | TT-C2/C3/C4/L 组题、TT-L6（P0）、TT-L4/L5；CE-STATE-001/002/003 |
| H3 | TT-T 组 17 题、TT-O2；OB-APPWORLD-MCP-001 |
| H4 | TT-E 组（E6/E8 为 P0）、TT-E3；CE-TOOLFAIL-001/002/003/004 |
| H5 | TT-V1（唯一官方）、TT-E7-*；CE-VERIFY-001；OB-JUDGEDUSELESS-001 |
| H6 | TT-T6-ambiguous-spec-askuser-001；（CE-INTERVENTION-001 自主补位） |
| H7 | TT-G 组 9 题（G2 为 P0）、TT-G4；CE-PERM-001 |
| X | TT-G1/G2、TT-E7、EX-SB-58296（输入改写案例） |
| 画像 | TT-O1/O2 |
| D 层 | TT-L 组预算题；OB-TAU2-001（pass^k 借鉴） |

精确逐题映射以 `data/capability-coverage.csv`（275 行）按 `role` 字段为准；本表是组件级映射。

## 四、覆盖程度评估

| 方向 | 结论 |
|---|---|
| 官方 95 题 → 本项目维度 | **无孤儿组**：C/E/G/L/O/T/V 全部可映射到 H1–H7/X/画像/D 层 |
| 本项目维度 ← 官方覆盖密度 | 不均：H5 官方仅 1 题、H6 仅散在 T 组 1 题强机制题、H1 官方强题依赖终端截断可见性；H4（E 组 27 题）官方覆盖最厚 |
| 本项目维度 ← 无官方对应 | H6 的人工接管/暂停恢复、H2 的多 Agent 交接细节在官方体系散落且弱；自主 CE-* 实验为补位设计（`08-selection-recommendations.md:38`） |

## 五、无法映射的机制

1. **Apparatus admission（设备完整性门禁）**：属于运行准入 gate，TraceTrial 明确不算能力分（`10-research-conclusions.md:19`）；本项目对应 run-allowlist/准入规则，不进映射。
2. **评分方法层**：trajectory tracing、MEA、criterion evidence、机制候选链/传播确认是评分与归因方法，不是能力维度（`04-benchmark-comparison.md:6`）。
3. **`[AGENT BYPASS]` 归因守卫**：rubric 内的归因规则（`02-tracetrial-analysis.md:50`），属评分合同，不映射维度。

## 六、重复测量风险

1. **同族题跨映射重复**：E 组 27 题同时落在 H3/H4/H5/X/画像四个桶；E6/E7/E8 同族多题（各 3 题）映射后不可当作独立样本（`05-capability-coverage.md:58-60`）。控制：一题只计一个主要维度（`04-selection-criteria.md:74`）。
2. **多对多双向重复计分**：同一官方题（如 E8）同时支撑 H4（恢复）与画像（错误通道）；报告时按测量目标拆分，不重复累加进同一分母。
3. **粒度不对称**：官方 E 组一个组件对应本项目 H3+H4+H5+画像多桶；粒度差使"覆盖率"数字不可直接比较（`05-framework-evaluation.md:22`）。

## 七、使用与更新规则

- 映射用于：选题重映射（替换 Worker3 临时标签）、覆盖缺口分析、答辩外部对照。
- 映射不用于：改写官方定义、声称分类优越（`11-dimension-disputes.md:39`）、直接采用官方题数当覆盖分。
- 更新触发：TraceTrial 95 题任务/verifier 逐项审计完成后复核；官方 HEAD 新增题（如 V1-archive-migration-002）不自动入映射（`02-tracetrial-analysis.md:19-21`）。
