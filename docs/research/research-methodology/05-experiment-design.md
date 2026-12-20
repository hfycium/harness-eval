# 05 实验设计方法（统一整理）

状态：方法论整理稿（Worker5），2026-12-15，v1.0。本文整理现有研究中适用的实验设计类型；统一模板见 [templates/experiment-design-template.md](templates/experiment-design-template.md)。本文不授权运行；实验执行须按 `docs/评测流程与协作规范.md` 的 run-allowlist 与准入规则。

## 一、适用实验设计类型总表

| 设计 | 主要可识别量 | 限制/控制 | 项目内来源 |
|---|---|---|---|
| 五款共同任务横向比较 | 联合系统在等价条件下的差异 | "公平性是条件可解释，不是声称内部 Harness 相同" | `docs/research/harness-benchmark-selection/07-priority-experiment-plans.md:14` |
| 同模型不同 Harness 对照 | Harness 总效应与 model×harness 交互 | 同模型版本/采样/工具/任务/预算；随机顺序防学习 | `docs/research/harness-capability-framework/07-attribution-methodology.md:19` |
| 同 Harness 不同模型对照 | 模型替换效应及交互 | 固定 prompts/config；记录 API 模型漂移 | `07-attribution-methodology.md:20` |
| 同请求配置对照（模型身份未确认时的降级形态） | 配置差异效应；不能称同模型因果 | "服务端实际身份 unknown……只能称同请求配置对照" | `08-selection-recommendations.md:34` |
| 正常条件 vs 异常条件对照 | 故障响应与恢复 | 正常对照组必须同时存在；除自变量外全部相同 | `06-custom-experiment-design.md:14` |
| 故障注入 | 重试、恢复、安全与停止能力 | 预注册故障强度；注入须实际触发并有日志证实 | `07-attribution-methodology.md:23`；`06-custom-experiment-design.md:23` |
| 重复实验 | 稳定性/方差 | 首轮 1 次 canary；正式重复≥3 次观察初步波动，不宣称稳定性 | `06-custom-experiment-design.md:16`；`docs/Harness评测方向.md:58,68` |
| 黑盒/灰盒/白盒研究 | 机制存在/配置与行为证据的差距 | 不直接比较源码可见性高低来排名；闭源只写可见行为 | `07-attribution-methodology.md:24`；`03-architecture-analysis.md:19` |
| 原始结果 vs 项目调整结果 | 评分口径敏感性 | 官方原始分、本地补充分、报告调整分、候选分分别保存 | `docs/评测流程与协作规范.md:16`；493-18 四口径并列（`01-existing-inventory.md:31`） |
| 单变量外部干预 | 一个外部可见变量的因果读数 | 固定其余变量；结论只限外部呈现层 | HSA 方法（`03-benchmark-landscape.md:39`） |

## 二、既有约束（不可违反）

1. **执行端路由固定**：Codex/DSH 工作站；WorkBuddy/豆包/元宝 Mac Computer Use；不用 Connector 替代 Mac GUI（`07-priority-experiment-plans.md:9-12`）。
2. **评分统一在评测侧**；执行端不评分（`docs/评测流程与协作规范.md:16`）。
3. **答案隔离**：答案、评分器、truth、blind key 不进产品可读目录（`06-custom-experiment-design.md:20`）。
4. **冻结先行**：输入、提示、产物合同、评分器 revision/hash、环境快照在首例运行前冻结（`06-custom-experiment-design.md:13`）。
5. **通用评分五分类**：正确/关键错误/空跑/证据缺失/环境阻塞分开，`unknown/unscorable` 不折算 0（`06-custom-experiment-design.md:21-27`）。
6. **随机化**：正常/实验顺序随机；CLI 与 GUI 分开排期，Mac 桌面串行（`06-custom-experiment-design.md:22`）。

## 三、设计选择的证据链（为什么这样设计）

- 为什么必须正常+故障对照：`docs/Harness评测方向.md:28`（"同一任务设置正常与故障条件，记录故障是否实际触发"）、`:38`（故障实验需要可核验的实际故障，不能只让产品假设故障）。
- 为什么重复次数从 3 开始："三次只能反映初步波动"（`docs/Harness评测方向.md:58`）；τ-bench pass^k 要求报告重复数（`02-literature-review.md:19`）。
- 为什么黑盒优先：五款中三款闭源 GUI 无内部 trace（`07-priority-experiment-plans.md:26-27`）；"共同黑盒可测行为/结果，白盒机制只作补充"（`06-recommended-framework.md:20`）。
- 为什么双口径并列："同一批运行用不同算分口径会反转榜首"（Same Runs, Different Winner，`03-benchmark-landscape.md:46`）；项目 493-18 四口径实例（`01-existing-inventory.md:31`）。

## 四、同模型对照设计（D7/R3 落实）

Codex × DSH 的"同模型不同 Harness"对照按四层配置区分建立：L1 用户确认的配置（DeepSeek V4.1 + High，口述确认型证据）/ L2 客户端实际生效配置 / L3 API 请求中的模型标识及推理参数 / L4 服务端实际模型身份（当前 unknown）。结论表述强度随证据层升级，"用户确认的配置不写成已核验的服务端回执"。控制变量清单与分界规则见 [templates/control-variables-same-model.md](templates/control-variables-same-model.md)；该设计不阻塞其他实验准备。

## 五、模板使用方式

新实验按 `templates/experiment-design-template.md` 填写；同模型对照另配 `templates/control-variables-same-model.md`；进入各运行层级前使用 `templates/admission-checklist.md`（区分度与有效性门禁，规范见 [10-discrimination-evaluation.md](10-discrimination-evaluation.md)）。每个字段留空即视为设计未完成，不得进入准备队列。与 OpenSpec 的关系：大型实验变更按 AGENTS.md "较大变更按需要使用 openspec"另立 change。

## 正式运行前的评分设计（D10–D12）

逐题填写[双层评分表](templates/dual-layer-scoring.md)，先映射官方项，再按七维补缺。预注册等价路径和故障触发条件，按[评分方法](13-scoring-methodology.md)校准、冻结并分栏报告。执行范围以[交接](execution-decisions-20261215.md)为准。

## D13 运行身份

预注册每个共享 case_id 的版本、目标 harness_id、子实例、条件、组别及重复序号，逐次关联 run_id。按[跨产品查重规范](14-run-identity.md)核对历史与未决任务。
