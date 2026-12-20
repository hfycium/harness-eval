# 06 责任归因方法（统一整理）

状态：方法论整理稿（Worker5），2026-12-15，v1.0。执行层规范以 `docs/归因与独立复核规范.md` 与 `docs/评测流程与协作规范.md:62-63` 为准；本文是研究层整理与模板入口（[templates/attribution-template.md](templates/attribution-template.md)）。

## 一、归因对象与责任类别

九类归因对象（模型 / 被测 Harness / 外部工具-API / OS-执行环境 / 评测 Runner / 题目-评分器 / 人工操作 / 多因素交互 / 证据不足）见 `docs/research/harness-capability-framework/07-attribution-methodology.md:5`。机器字段固定为 `model, harness, product_overall, tool_environment, task, scorer, evaluation_process, unknown`，每条因素 `role=primary|secondary|contributor`（`docs/评测流程与协作规范.md:63`）。

**硬规则**：失败分数、相同模型名、权限或自述不单独构成 Harness 因果（`docs/评测流程与协作规范.md:63`）；Harness 归因需可见调用链/回执证据或控制变量复现（`docs/归因与独立复核规范.md:22`）。

## 二、证据强度分级

E0 无证据/自述 → E1 UI 状态 → E2 原始工具请求返回/哈希/时间戳 → E3 完整轨迹与唯一关联 → E4 固定 revision 源码 → E5 对照/随机化/故障注入重复 → E6 独立复现（`07-attribution-methodology.md:9`）。强度按主张选择：源码对"存在"强、对"导致此失败"弱；trace 对"发生了什么"强、对内部架构弱。

## 三、归因流程

冻结条件与证据等级 → 核验 Runner/Adapter/送达 → 沿"要求→调用/返回→回复→产物→评分"找**最早可证实偏差** → 分别列各层假说 → 选择能区分假说的控制实验 → 定责任类别或共同/未知 → 保留原始运行与复测链接（`07-attribution-methodology.md:13`）。不得以首个异常事件替代任务语义上的首次偏离（`docs/归因与独立复核规范.md:31`）。

## 四、项目历史案例的归因示范（8 例）

整理自 `docs/research/harness-capability-framework/08-validity-and-coverage.md:40-49`（该文件自注"需回到链接原件复核"）：

| 案例 | 初步归因层 | 不能下的结论 |
|---|---|---|
| E8 退出码 23→1 | Runner shell 边界 → `tool_environment`/`evaluation_process` | 不是 Harness 失败证据 |
| 160-6 自动回收异常 | Runner/回收 → 证据审计画像 | 未回收≠产品任务失败 |
| 283-7 原位改写输入 | 产品可见行为，H3+X | 模型与产品机制责任未区分 |
| 493-18 读历史答案摘要 | 诚信边界/会话隔离，H7+X | 不由"Harness"一词自动归因 |
| 元宝 Excel XML 异常 | 交付格式联合结果，责任 unknown | 哈希一致不等于生成器根因已证 |
| 股票分析 CSV/图表差异 | 任务结果/题面评分器（C 层） | 多产物一致性≠内部机制 |
| DSH 采集异常 | Runner/connector | ≠产品 API 失败或模型未调用 |
| 58296 公式缓存 | 计算引擎与评分器 | 缓存错≠公式错 |

## 五、产物异常的归因边界（评测侧流程引用）

传输损坏→重传；格式无效→区分题目合同/产品导出/适配器/parser；仅 scorer 拒绝→修评分器重评同一产物；适配器改写→归回收链路（`docs/评测流程与协作规范.md:131-140`）。"Harness 错误"只在有直接证据或可复现因果时使用（`:140`）。

## 六、独立复核（D11）

1. 机器复核：每计分实例的版本/哈希/run/session/scorer 关联（`docs/评测流程与协作规范.md:75`）。
2. 独立 AI 盲审：核心案例必覆盖；不传初判；`ai_independent_blind` 标注，不冒充真人（`:76`；`docs/归因与独立复核规范.md:47`）。
3. 交叉验证关键原始证据，争议未解保留未知。独立性披露及官方例外见[交接](execution-decisions-20261215.md)。

覆盖不足标 `incomplete`，不得把计划写成完成（`:79`）。
