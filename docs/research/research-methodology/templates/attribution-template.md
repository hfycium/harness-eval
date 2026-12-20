# 责任归因模板

使用说明：逐例填写。机器字段与执行规范以 `docs/归因与独立复核规范.md`、`docs/评测流程与协作规范.md:62-63`、`docs/templates/attribution-review.yaml` 为准；本模板是研究层的叙述框架，不替代机器 schema。

```markdown
# 归因记录：<case_id> × <product> × <instance> × <run/session>

## 1. 任务要求与运行条件
- 题目目标与冻结题包版本：
- 预期行为（可核验目标）：
- 产品版本/入口/模型请求配置（服务端身份标注 unknown）：

## 2. 证据链标识
- run/session ID：
- 输入/提示哈希、产物哈希：
- 评分器 revision/hash 与分数口径（官方原始 / 本地补充 / 报告调整 / 候选）：
- 证据等级（E0–E6）：

## 3. 实际行为还原
- 要求：产品应做什么
- 调用/返回：实际工具调用与原始返回（含退出状态）
- 回复：模型可见回复摘要
- 产物：最终产物与评分范围的差异
- 最早可证实偏差位置（不得以首个异常事件替代任务语义首次偏离）：

## 4. 竞争解释与责任判定
| 假说 | 支持/反对证据 | 已排除/未排除 | role | 置信度（高/中/低） |
|---|---|---|---|---|
| model | | | | |
| harness | （需调用链/回执或控制变量复现） | | | |
| product_overall | | | | |
| tool_environment | | | | |
| task | | | | |
| scorer | | | | |
| evaluation_process | | | | |
| unknown | （必须写下一项能区分原因的检查） | | | |

- 诚信状态（独立字段）：not_verified / no_violation_observed / integrity_review / cheating_confirmed

## 5. 处置与补测
- 处理决定（重评分 / 修复后新 run / 保留有效失败 / 排除 / 待证据核验）：
- 控制变量补测设计（固定项、唯一变化项、预期观察、停止条件）：

## 6. 复核状态
- 机器核对：pass / blocked（不匹配项）：
- 独立 AI 盲审：ai_independent_blind / pending / incomplete：
- 关键证据交叉验证、AI 身份与独立性、官方真人要求及完成状态（无要求填不适用）：
- 证据链接（原始运行、评分 JSON、复核记录）：
```
