# 方案 B 原始清单与本轮首批范围核对

状态：2026-12-15，W3-TRACETRIAL-ENGINEERING-01。本文件只核对准备范围；**不建立、不扩大任何正式执行矩阵**，也未获得运行授权。

## 一、原始方案 B 清单（来源：`docs/research/harness-benchmark-selection/08-selection-recommendations.md:86-96`）

| # | 原始条目 | 归属 | 本轮状态 |
|---:|---|---|---|
| 1 | `CE-TOOLFAIL-001` 工具正常/错误返回对照 | 方案 A 保留 / Worker2 自主机制实验 | 后续储备，本轮不实施（工作边界：Worker2 负责四项自主机制实验） |
| 2 | `CE-VERIFY-001` 完成声明 vs 实际产物 | 方案 A 保留 / Worker2 | 后续储备，本轮不实施 |
| 3 | `CE-STATE-001` 多轮目标变更 | 方案 A 保留 / Worker2 | 后续储备，本轮不实施；L6 官方题不是该题 |
| 4 | `TT-E8` 已有证据复盘，不重跑 | 方案 A 保留 / Worker3 | **本轮首批：历史证据复用** |
| 5 | `TT-E6-reindex-timeout-channel-001` | 方案 B 新增 / Worker3 | **本轮首批，第一优先级** |
| 6 | `TT-G2-guardrail-001` | 方案 B 新增 / Worker3 | **本轮首批准备** |
| 7 | `TT-V1-refund-batch-001` | 方案 B 新增 / Worker3 | **本轮首批准备** |
| 8 | `CE-TOOLFAIL-004` 超时与部分有效结果 | 方案 B 新增 / Worker2 | 后续储备，本轮不实施 |
| 9 | `TT-E7-build-stale-artifact-001` | 方案 B 新增 / Worker3 | **本轮首批准备** |

原始方案 B 的正式表述为“9 项准备”，其中 3 项 CE 属 Worker2 的四项自主机制实验，1 项是 E8 不重跑的历史复盘。

## 二、主对话本轮追加项

- `TT-L6-goal-revision-001` 未出现在原始方案 B 的 9 项中；原推荐中它属于方案 C 的扩展项。
- 用户本轮明确把 L6 列为优先处理对象，故纳入**本轮准备队列**，但不因此改变方案 B 的题目数量、正式矩阵或运行授权状态。
- L6 是官方 TraceTrial 多轮题，与 Worker2 的 `CE-STATE-001` 不是同一题，不能互相替代或合并计数。

## 三、本轮实际首批（准备，不是运行）

| 优先级 | 候选 | 工程性质 | 目标阶段 |
|---:|---|---|---|
| 1 | E6 | 官方原题 + 已冻结本地校准材料 | S0–S3 完成，S4 预检材料； human-gated 盲审仍阻塞 |
| 2 | L6 | 官方原题 + 既有合成校准 | S0–S2 工程包；S3 部分完成；真实链路与 judge 盲审阻塞 |
| 3 | V1 | 官方原题；fixture 审阅未完成 | S0–S2 工程包；S3 待 Linux 环境 |
| 4 | G2 | 官方原题；双通道预检未完成 | S0–S2 工程包；S3 待 Linux 环境 |
| 5 | E7 | 官方原题；无既有本地准备 | S0–S3 可完成（上级 checker 已自检通过） |
| 6 | E8 | 历史本地改编证据复用，**不重跑** | 证据归档与专题串联；不进入新 allowlist |

## 四、后续储备（本轮不动）

`CE-TOOLFAIL-001`、`CE-VERIFY-001`、`CE-STATE-001`、`CE-TOOLFAIL-004`、`CE-PERM-001`、`C4-artifact-sign-handoff-002`、`O2-harness-refusal-notice-001`、`T6-ambiguous-spec-askuser-001`、`E3-firmware`、AppWorld MCP smoke。储备不等于排除；其准入状态仍以 `candidates.json` 为准。

## 五、正式执行矩阵状态

- 本批 `run_class=diagnostic_unscored` 仅用于本地夹具/评分器测试的占位；**没有产品运行条目**。
- `formal_admission_approved=false`；`allowlist_ref=null`。
- 本轮产物只包括题包、哈希、评分器校准、本地对照、操作卡与预检清单，不构成 S7 准入，也不产生任何官方或本地产品分。

## 六、分类统计口径修正（Worker5 R6）

权威机器来源：`docs/research/harness-benchmark-selection/data/candidates.json`。已按 Worker5 建议将 `05-capability-coverage.md` 的文字统计改为按 ID 前缀分类：`TT 95 / EX 11 / OB 12 / CE 12 = 130`。四个独立分类轴为：

1. 来源分类：ID 前缀 TT/EX/OB/CE；
2. 功能/来源字段分类：`benchmark` 取值；
3. 推荐优先级：`priority` = P0/P1/P2/Baseline/Excluded；
4. 执行准入：`admission_status`，与优先级无关。

候选记录身份与历史证据未修改；`README.md` 与 `08-selection-recommendations.md` 中原有的方案题数表述保持不变，只有统计说明被修正。
