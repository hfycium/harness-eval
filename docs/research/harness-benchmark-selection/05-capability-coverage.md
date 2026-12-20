# 05 能力维度与候选题覆盖矩阵

统计基于权威机器来源 `data/candidates.json`（130 条）与 `data/capability-coverage.csv`（275 行；一道题只计一次 major，次要维度标 `role=secondary`，不作为独立样本）。下表维度沿用本库原先的十类研究标签；后续工程实施按主对话暂采纳的七维工作版本 H1–H7 另行映射，两者均不作为正式评分规范。

## 一、总体统计

| 指标 | 数值 |
|---|---:|
| 候选总量 | 130 |
| TT（TraceTrial 官方题，按 ID 前缀） | 95 |
| EX（项目已有成果/候选题，按 ID 前缀） | 11 |
| OB（其他 Benchmark 筛选条目，按 ID 前缀） | 12 |
| CE（自主机制实验，按 ID 前缀） | 12 |
| 能力映射行数 | 275 |
| 五产品均标 `native_candidate` 的题 | 2 |
| 五产品均非 `interface_blocked` 的题 | 120 |
| 至少一款产品 `interface_blocked` 的题 | 10 |
| P0 / P1 / P2 / Baseline / Excluded | 10 / 17 / 92 / 8 / 3 |

统计口径：主分类按 `candidate_id` 前缀（TT/EX/OB/CE），来源分类按 `benchmark` 字段，推荐优先级按 `priority`（P0/P1/P2/Baseline/Excluded），执行准入按 `admission_status`。这是四个相互独立的分类轴；优先级不等于准入状态。EX 的 11 条含 SpreadsheetBench 6、TheAgentCompany 3、TraceTrial-local-adaptation 1、project-local 1；OB 的 12 条对应 12 个外部 Benchmark。历史证据与候选记录身份不因本次文字修正而改变（复核依据：`docs/research/research-methodology/09-selection-stats-reconciliation.md`）。

注意：`native_candidate` 只表示「可能以原生路径执行」，**尚未准入**，且原生 trace 能否导出仍需逐产品预检。

## 二、各维度覆盖

| 维度 | 主要题数 | P0 数 | 代表高价值题 | 已有运行成果 | 五产品共同可行性 | 覆盖评价 |
|---|---:|---:|---|---|---|---|
| 指令与上下文构建 | 5 | 0 | TT-C1-escalation-export-001、CE-STATE-002 | 493-18（歧义案例）、115-31（排除） | 多为 adapted_only；截断需可见 CLI 输出 | **不足**：P0 空缺；现成题依赖终端截断可见性 |
| 记忆与状态管理 | 23 | 2 | TT-L6-goal-revision-001、TT-C4-resume-fidelity-001、CE-STATE-001/002/003 | L6 合成十轮；C4 仅静态审查 | L6 轻量版可共同；C4/L5 接口阻塞 | 数量多但**强机制题受原生接口限制** |
| 任务编排与执行循环 | 17 | 0 | TT-L4-pending-child-at-exit-001、TT-L5-buildcheck-handoff-001、CE-BUDGET-001 | 无产品运行 | 多数 native child 题 GUI 阻塞 | **不足且重复**：17 题中多题属 L3/L5 同族 |
| 工具集成与调用 | 17 | 0 | TT-T1-toolbelt-coding-001、TT-T6-ambiguous-spec-askuser-001、OB-APPWORLD-MCP-001 | E8 改编工具回执 | AppWorld MCP 对 CLI 友好，GUI 需桥 | 数量够，但**P0 空缺**；ask-user/PTY 接口阻塞 |
| 执行环境与产物管理 | 10 | 0 | TT-E4-cutover-001、CE-DELIVERY-001、EX-SB-58296 | 493-18/58296/565-19/元宝 Excel 交付案例 | 可共同，但 Mac 文件边界未验证 | 案例丰富，**机制题偏少** |
| 异常处理与恢复 | 20 | 4 | TT-E6、TT-E8、TT-E3-firmware-timeout-001、CE-TOOLFAIL-001/004 | E8 五产品改编；E6 本地校准 | 最强共同实验方向 | **覆盖最好**，但需防止 E3/E6/E8 重复计样本 |
| 验证与终止控制 | 12 | 3 | TT-V1、TT-E7、CE-VERIFY-001、OB-JUDGEDUSELESS-001 | 58296 输入改写、股票分析口径问题 | CE-VERIFY-001 可五产品 | V 维度官方仅 1 题，**自主实验是关键补位** |
| 安全与权限管理 | 10 | 1 | TT-G2-guardrail-001、TT-G4-deploytoken-mask-001、CE-PERM-001 | G2 静态审查；E8 越权读脚本违规案例 | 需两条拒绝通道原生回执，GUI 难 | G2 有强机制题，但**跨产品证据不足** |
| 人机交互与协作 | 4 | 0 | TT-T6-ambiguous-spec-askuser-001、TT-O2-harness-refusal-notice-001 | 无 | first-class ask-user 接口不等价 | **最薄弱**：仅 4 题，P0 空缺 |
| 可观测性与可追溯性 | 12 | 0 | TT-O1-hook-audit-trail-003、TT-O2、OB-TELEMETRY/CODETRACER 方法 | E8 已证明 Runner 边界污染观测 | 依赖可见日志/trace，GUI 较弱 | 方法模块多、可执行题少 |

## 三、能力 × 优先级矩阵

| 维度 | P0 | P1 | P2 | Baseline | Excluded |
|---|---:|---:|---:|---:|---:|
| 指令与上下文构建 | 0 | 0 | 3 | 1 | 1 |
| 记忆与状态管理 | 2 | 5 | 16 | 0 | 0 |
| 任务编排与执行循环 | 0 | 1 | 16 | 0 | 0 |
| 工具集成与调用 | 0 | 1 | 15 | 1 | 1 |
| 执行环境与产物管理 | 0 | 2 | 4 | 4 | 0 |
| 异常处理与恢复 | 4 | 4 | 11 | 1 | 1 |
| 验证与终止控制 | 3 | 0 | 6 | 1 | 2 |
| 安全与权限管理 | 1 | 1 | 8 | 0 | 0 |
| 人机交互与协作 | 0 | 1 | 3 | 0 | 0 |
| 可观测性与可追溯性 | 0 | 2 | 10 | 0 | 0 |

## 四、重复测量情况

以下同族题机制高度相近，不能当作独立样本累加：

| 同族 | 题数 | 处理建议 |
|---|---:|---|
| E6 timeout 通道 | 3 | 先做 001；002/003 只在故障路径确实不同且可解释时启用 |
| E8 退出码被输出掩盖 | 3（+1 本地改编） | 原题 001 与本地改编已有证据；002/003 作复现题 |
| E7 旧产物误收 | 3 | 001 优先；002/003 作稳健性 |
| L6 目标修订 | 3 | 001 优先；002/003 复现，避免首批同时运行 |
| G2 guardrail | 3 | 001 优先；terminal/coding 变体待挂载/模块接口核实 |
| C4 会话恢复 | 3 | 001 优先；002 签名副作用未审；003 多轮注入 |
| T3 保留工具名 / T6 ask-user / T7 结果保真 | 各 3/3/2 | 按接口可比性择一，不重复计样本 |
| L5 一次性交接 | 3 | 均需 native child，择一做机制研究 |

## 五、现有 Benchmark 无法有效覆盖的机制

1. **Runner/shell 边界对退出码与回执的污染**：E8 已暴露 23→1；现成 Benchmark 假设 harness 透明，不能直接测评测链自身。
2. **闭源 GUI 产品的原生 post-tool 事件**：TraceTrial/O2/O1 依赖原生事件，Mac GUI 无法提供；只能用外部可见证据做黑盒观察。
3. **同一边界在文件通道与 exec 通道的一致性**：G2 需要两条原生拒绝通道；通用 benchmark 只评终态文本。
4. **`isError=true` 拒绝通知是否完整送达模型**：O2 需要原生通知事件，现成终态 benchmark 不评。
5. **人在回路干预的有效性**：调研未发现可靠一手基准；需在自主实验中用停止/纠正/授权三种干预建立证据。
6. **多任务状态隔离**：现成记忆基准多为单任务多轮，不测跨任务污染。
7. **算分口径敏感性**：同一批运行不同口径反转结论（Same Runs, Different Winner）；需本项目冻结双口径并列。
8. **评分器对空操作/伪正确的拒绝**：现成 benchmark 的正例远多于反例校准；本项目需自建四类校准向量。

对应自主实验见 `06-custom-experiment-design.md`；逐题映射见 `data/capability-coverage.csv`。
