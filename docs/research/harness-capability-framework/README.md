# Harness 能力体系专项研究（研究建议稿）

状态：Worker2 研究交付，待主对话验收；不是正式评分规范。研究日期：2026-12-15。范围：Codex、DSH、WorkBuddy、豆包工作、元宝；不调用产品、不启动评测。

## 摘要

建议把评价对象表述为**特定版本的模型—产品 Harness—接入/工具—环境联合系统**，同时通过受控对照估计 Harness 的边际作用。Harness 是围绕模型建立并控制其持续行动的运行时机制集合：接收目标与上下文，组织模型调用，提供工具和状态，将动作映射到外部执行，收集反馈并决定继续、恢复、求助或终止。词义在学界与厂商间并未统一，不宜把某种产品结构当成必要定义。

推荐五层报告：①内部机制；②外部行为；③联合任务结果；④横向性能；⑤功能支持。修订建议七项核心机制维度：指令与上下文供给、状态与任务编排、工具与执行适配、恢复与弹性、验证与终止控制、人机交互与控制、安全与权限治理。“工作区边界与副作用控制”作为横向机制检查，等待区分效度验证；可观测性转为独立证据审计画像。最终任务完成率是联合系统结果；效率/稳定性是横向指标。

## 核心判断

- 最终交付分数只能说明联合系统在该条件下表现，不能单独识别模型或 Harness 贡献。
- “同模型不同 Harness”的随机交叉设计最能估计 Harness 效应；“同 Harness 不同模型”有助估计模型主效应及交互。需要相同任务、模型快照、工具权限、预算与重复运行。
- 当前 benchmark 多为端到端成功率；SWE-agent、τ-bench、GAIA2、AgentBench 等对动作、交互或动态环境提供部分过程观察，但过程评分和机制归因仍不普遍。
- 项目历史异常的首要价值是训练归因纪律：160-6 回收故障、E8 PowerShell 退出码、请求状态采集异常首先属于 Runner/环境证据；文件原位改写属于产品可见行为但责任仍需区分模型与 Harness；评分器缓存差异属于评测系统。
- 不建议用单一加权总分给五产品排全序。先公开分项画像、样本数、区间、未测/阻塞/不支持/证据不足；只在可比子集和预注册权重下做敏感性分析。

## 阅读顺序

1. [定义与边界](01-harness-definition.md) → [文献](02-literature-review.md) → [架构](03-architecture-analysis.md)
2. [Benchmark](04-benchmark-comparison.md) → [旧框架评议](05-framework-evaluation.md) → [推荐体系](06-recommended-framework.md)
3. [归因](07-attribution-methodology.md) → [覆盖与效度](08-validity-and-coverage.md) → [评分](09-scoring-methodology.md) → [答辩建议](10-research-conclusions.md)
4. [争议裁决](11-dimension-disputes.md) → [教师反馈映射](12-teacher-alignment.md) → [来源核查](13-reference-audit.md)

主要一手资料清单见 [references.md](references.md)，二级能力映射见 [capability-matrix.csv](capability-matrix.csv)，实验选题字段见 [experiment-interface.csv](experiment-interface.csv)。本轮争议裁决见 [11](11-dimension-disputes.md)，教师反馈对应关系见 [12](12-teacher-alignment.md)。

## 范围与限制

本稿使用公开来源和仓库内已记录材料；不能观察闭源产品服务端执行或私有提示，故其内部机制证据标为不可得。源码只能证明某 revision 含某功能，不能证明产品某次运行使用了它。仓库旧周报与记录提供历史案例线索，不替代逐案原始证据。引文可点击访问；建议复核网页版本与论文正式发表状态后用于答辩。
