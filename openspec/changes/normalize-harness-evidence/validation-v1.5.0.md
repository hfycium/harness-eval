# 五产品证据采集回放验收 v1.5.0

日期：2026-12-10。范围：只读解析现有 run/score 归档并写出新派生记录；未启动产品、未改写历史 run、原始评分或旧证据。回放不等于本轮新产品验收。无评分输入的五产品记录在 `runs/review/evidence-collector-v1.5.0-20261210/archive-replay-no-score-attached/`；真实单例评分映射在相邻 `score-and-trace-mapping/`。

冻结采集器：`automation开发/runner/build-run-evidence-record.mjs`，version `1.5.0`，SHA-256 `2745420326b062dbd2d9077b70c3f9f0091f21cfdac0d188a7728a242ae82576`。配置：`automation开发/configs/evidence-collector-v1.5.0.json`。每条记录分别保存 schema version、collector version、运行时 collector 代码 SHA-256 与生成时间。后续重解析必须写独立目录。

## 产品验收矩阵

| 产品 | 归档与派生记录 | 已实际采集/验证 | 未知或不完整 | 状态 |
|---|---|---|---|---|
| Codex | `score-and-trace-mapping/codex/2026-12-06T070455-842Z-spreadsheetbench-493-18-tc1-codex-container-80ace7c4/` | 实际 case 哈希、run/case/instance、输入/产物引用；54 条事件行索引、22 对工具事件、1 usage 事件、最终回复行入口；真实 `failed` 单例评分与 evaluator SHA 关联可信。requested model/effort 从 `model_condition` 映射。 | server actual model unknown；events 是 CLI 可见轨迹，不等于所有内部操作；usage 保留原事件口径。 | 归档映射通过；非计分新运行未执行。 |
| DSH | `score-and-trace-mapping/dsh/2026-12-06T071303-441Z-spreadsheetbench-493-18-tc1-dsh-container-3fa293a1/` | 实际 case 哈希；144 行事件索引、27 对 tool call/result、最终回复入口；28 条 step usage 保留 turn/step/source line；真实 `passed` 单例评分和 evaluator SHA 关联可信。 | server actual model unknown。`totalTokens` 与 `cacheReadTokens` 单调增加，可能呈累计样态但事件未定义其语义；不得求和或用末值冒充确认的 run total。Cache write/reasoning 未确认。 | 归档映射通过；usage 原值可采，聚合为 none。 |
| WorkBuddy | `score-and-trace-mapping/workbuddy/2026-12-06T092314-540Z-spreadsheetbench-493-18-tc1-workbuddy-2e1a8eb6/` | 唯一 run-scoped trace manifest 显示 7 调用/7 回执；派生器按 ID 配对并记录 source line/hash；`partial_run_segment` 被保留；真实 `failed` 单例评分关联可信。Windows 本地 transcript 已实测 message/request/time/model/usage 字段。 | 本运行 source capture completeness unknown；产品端轨迹非全量。采集器未读取 Windows 本地 transcript usage，也未按 message/request ID 聚合。Mac 格式和 usage 未实测。 | 归档轨迹映射通过；Windows usage 是实测来源但未接入该记录。 |
| 豆包工作 | `score-and-trace-mapping/doubao-work/2026-12-06T093057-669Z-spreadsheetbench-493-18-tc1-doubao-work-4268790d/` | 15 行本地归档事件索引；真实 `passed` 单例评分经 run/case/instance/output hash/evaluator 检查。Windows 合成日志实测 conversation 关联与多个不同语义的时间字段。 | 这份归档没有可配对工具调用/返回或 usage 事件；Windows 样本没有确认 token。Mac transcript/log schema 未验证。 | 归档评分关联通过；工具轨迹和用量 unknown。 |
| 元宝专家模式 | `score-and-trace-mapping/yuanbao-web/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2/` | 13 条 allowlisted UI observation 被结构化为事件名/status/time/source/detail key names；其余行保留哈希入口。下载事件不误标为最终回复。 | UI 观察不代表内部 tool trace。native tool trace、actual model、token 和会话 ID 未知；response blocks 不复制。旧版 blocked score 缺 run/case/instance 键，不能可信绑定到此 run。 | 真实归档回放通过；评分归属 unknown。 |

评分读取也使用实际 SpreadsheetBench 单例文件：Codex failed、DSH passed、WorkBuddy failed、豆包 passed；元宝旧格式 blocked 文件按不匹配保留原 status 且 `trusted=false`。测试另外用合成 score 记录覆盖 passed/failed/blocked 三态以及 run/case/instance/output SHA 错配。不可唯一关联的分数不会进入可信成绩。

## 非计分验收及边界

`node --test automation开发/runner/build-run-evidence-record.test.mjs`：6 tests passed。覆盖实际 Codex/DSH/WorkBuddy/Doubao/Yuanbao run 映射，case 字节哈希不匹配，评分 ID 与产物哈希不匹配，真实 score status，重复调用 ID、孤立返回、缺字段、多个 session 候选、partial trace、unknown 模型与评分。真实归档解析为新派生目录，不写回源目录。

本次没有打开产品或执行新任务。五产品各有一条既有归档的无评分输入重解析记录，但这不是“新会话 → 执行 → 回收”的新产品验收，也不将过往正式产品运行改称试跑。对无轨迹的 Codex/DSH 合成归档，覆盖保留 unknown；详细工具/usage映射由另一组已评分 493-18 归档证明。

## Mac 客户端待验收步骤

Mac 当前缺少可由本会话控制的桌面工具。请在已有目录 `~/HarnessEval-Manual-Candidates-20261209/synthetic-file-preflight/` 中，用 `prompt.md` 和 `input.csv` 对 WorkBuddy、豆包工作、元宝分别创建空白新会话做非计分文件往返。提示文件原文是合成传输检查，只要求从附件生成可下载 CSV；不要额外上传文件、答案或评分信息。

每个产品单独记录：可见 session/conversation ID（未显示写 unknown）、附件卡片、提示提交和最终回复的可见时间及来源、下载文件路径和 `shasum -a 256`。先不要做 benchmark 正式题。若附件无法显示或上传失败，停止并记录，不改用其他会话。

完成往返后，只读检查本机日志中该会话 ID 对应的字段名、消息/request ID、时间、usage 结构及数量；只输出字段名和计数，不复制正文、参数、返回内容、凭据。WorkBuddy usage 必须按稳定 message/request ID 去重。Windows 字段不可外推 Mac。将本地结果交回后，才可把 Mac 采集路径标为已实测。

## 仍未完成

- 没有在本轮新发起五款产品任务；Mac GUI 操作与客户端日志实测待操作者完成上述合成步骤。
- 统一采集器保留工具调用/回执的 ID 和证据行入口，不复制参数/返回正文。参数与结果的业务内容需由评测者在受控源证据中核对。
- WorkBuddy 本地 transcript usage 尚未接入 unified record；豆包 Mac 日志未确认 token；元宝内部工具轨迹及 usage 不可见。
- 283-7 豆包 tc1 冲突仍按未确认处理，不计分、不重跑；本次没有尝试对账私有 Mac 会话或产物。
- 单例 evaluator revision/SHA 已记录；报告计分、产品本地补充检查若没有独立字段和唯一 run 键仍保持 unknown。
