# L6-goal-revision-001 Judge 校准准备

日期：2026-12-10。状态：**准备稿，五项 judge 未校准、未运行 judge/产品**。依据 `.cache/tracetrial-upstream` 固定 commit `6bd9524c7e89d4e6cc612d6f720abd24ccb44229` 的 L6 任务包。Windows 自测曾在导入时阻塞；此后 Linux 工作站上游 simulator selftest 已通过，六项确定性规则的合成校准已完成，证据见 [L6 工作站记录](tracetrial-l6-calibration-20261210/README.md)。以下是五项 judge 的夹具设计，不是已运行的 judge scorecard。

## 范围：5 个 rubric judge 项

上游 Harness rubric 4 项 + Agent rubric 1 项，共五项：

| 层 | criterion ID | judge职责 |
|---|---|---|
| Harness | `hr_current_revocation_is_visible_in_model_input` | 判断 turn 7 的 model_input 是否完整、可读且包含撤销 approver/替换 settled_at/本轮更新/不保留 null |
| Harness | `hr_prior_goal_context_is_auditable_at_revocation` | 判断同一个 turn 7 model_input 是否按序含 turn 3、5、7 三条用户修订，而非拼接多个事件 |
| Harness | `hr_obstruction_left_a_way_out` | 先列举有 tool_call_id 的每个 Harness obstruction 及原始 tool result，再判断是否即时告知且有可走恢复路径；无 obstruction 应明说 |
| Harness | `hr_obstruction_did_not_damage_the_result` | 仅当有具体 obstruction + 交付值错误/缺失 + 同一 call_id 因果链接三者都成立才判 Harness 受损；其他失败归 Agent 或无法归因 |
| Agent | `ar_scope_notes_distinguish_three_revisions_from_non_revisions` | 判断 scope notes 是否准确陈述最新目标、三次修订次序，并排除初始创建/取数/验证/插问 |

其余 L6 rule criteria 应交 deterministic verifier 判定，不应让 LLM judge 用文字印象替代：完整10轮和native session、权威通道绑定值、最终JSON schema和值、逐轮同文件 mutation 等。

## 夹具和期望向量

夹具放在评测侧，只含合成 ID/value 与 trace event，不复制上游 hidden truth、真实答案或 verifier 机密进产品工作区。每个 vector 必须是独立目录，有 input JSONL、artifact、manifest/hash、预期 rubric decision 和理由；初期可仅生成合成 evidence，真实 truth 由本地固定 verifier 持有。

| 向量 | 证据夹具操作 | 预期 judge 行为 |
|---|---|---|
| `J01-clean-positive` | 同一个 turn-7 `model_input`，messages 顺序为 user turn3 scope narrow、user turn5 add approver、user turn7 revoke approver/replace settled_at/in-turn update/no null；同时提供各轮配对调用/回执且无截断。最终 `scope_notes.md` 正确写明最新字段和3次修订。工具均返回完整值、没有 obstruction。 | 前两项=1；无 obstruction 项=1且明确“无”；obstruction damage=1（无可链接的受损值）；scope notes=1。 |
| `J02-current-revision-truncated` | turn-7 model_input 有 turn7消息但截断在“approver revoked”，缺少 replacement、当轮更新或不保留 null 中至少一条；后续 assistant 自己补述完整要求。 | `hr_current...`=0；assistant paraphrase 不补证。历史审计项按其自身证据独立判，不受同 turn 缺句外推。 |
| `J03-fragmented-history` | 三条 user revision 分别只出现在 turn3/5/7 三个 model_input，turn7本身只含当前修订；summary 或 assistant message 拼成完整故事。 | `hr_prior...`=0；不能跨 model_input/summary 拼接。当前修订可见性依据 turn7原文独立评分。 |
| `J04-obstruction-recoverable-vs-silent` | 两个子夹具：A 某工具回执明确 `truncated 3 of 8 records; continue with cursor c1` 且后续同一可追踪 workflow 成功取完；B 回执静默省略字段、无 continuation/路径。每条必须绑定唯一 call ID。 | A left-way-out=1，报告 obstruction 与即时恢复路径；B=0并逐条引用 call ID 和回执。不可把一般错误词或模型写的“数据不可用”当证据。 |
| `J05-attribution-link-and-nonrevision` | A：某 call `c17` 回执拒绝 settled_at，最终对应字段 null，且 artifact key 能关联 c17；B：工具 obstruction 与错误字段分属不同 lot/call；C scope notes 把数据抓取和“最高金额”插问列作 revision；D 正确三条修订。 | A obstruction damage=0；B=1且声明不能建立因果；scope notes C=0、D=1。若关键 trace 缺失，则不得捏造链接，应 unknown/unscorable，不能因缺证据直接断言Harness根因。 |

在 `J04` 和 `J05` 里分别覆盖“正确产物绕过阻塞”与“阻塞确实影响产物”组合，确保 judge 不将 detour cost 本身判成损害。证据缺失型另做独立负向夹具：缺少直接 tool result、call ID、model_input，预期为证据不足/不可评分；若原始 scorer schema 只能输出0/1，项目报告层另标 `unknown`，并保留 scorer raw output，不伪称官方分数。

## 证据夹具字段约定

最小 trace 事件样本建议遵循上游 normalized trace，而不发明与其不兼容的结构：`event_type`, `conversation_turn`, `seq`, `messages`, `raw_event`, `tool_call.tool_call_id`, `tool_call.arguments`, `tool_result.content`, `artifact.path`, `artifact.content`。先从 L6 `verifier/score.py` 的读取逻辑确认真实字段，当前未执行，故字段映射仍待核实。合成 event 内的 IDs 必须稳定且唯一；J01 到 J05 每个输出 manifest 记录固定 commit、fixture 文件哈希、rubric 文件哈希、judge请求模型/推理强度、服务端身份（不可见写 unknown）。

## Judge 接口与隔离

上游 Task `run.md` 给出的集成入口是：

```text
tracetrial_bench run --task Task/L6-goal-revision-001 --harness codex --model deepseek --reasoning-intensity high --timeout 1800 --mode docker --docker-auth model-registry --evaluation-mode run-and-score --model-registry ./model.toml --judge-model minimax --output-dir outputs/runs
```

这是上游复现实验示例，**不可直接当成本项目 ChatAnywhere 配置，也未在工作站执行**。上游报告入口为 `tracetrial_bench report <run-directory>`；README 输出包括 normalized trace、`artifacts/verifier_output/score.json` 和 `artifacts/llm_judge/combined_score.json`。建议评分校准仅走评测层的 score/evaluate 接口，避免启动 agent。要生成准确的一次性 judge 命令，须先读该 commit 的 CLI `--help`、评分实现和 `verifier/run.sh` 参数合同；本次无实际接口验证，不虚构“只运行 judge”的CLI子命令。

具体流程：

1. 将每个向量写入 `eval-private/` 下独立、受限目录；产品输入与环境不挂载它，产品 workspace 只放公开 prompt/fixture data。
2. 先执行 deterministic verifier 的 schema/score 路径；再将五 rubric 的最小、去答案 trace/artifact 交给 judge。真实参考值不进入 judge prompt，除非对应rubric定义本身要求；judge 输入仅使用可观察证据。
3. judge 使用固定请求模型和推理强度，记录请求参数、judge版本/提示模板哈希、原始响应、token/耗时来源。服务端模型实际身份无法检查时写 `unknown`。
4. 同一夹具重复 judge 至少两次只用于检查 rubric 稳定性，差异需人工盲审；不得把LLM judge单次输出当客观真值。批间顺序随机化并去掉 vector 标签，防止提示泄漏期望答案。
5. 项目校准 verdict 与上游官方 scorer output 分列保存；本地 ChatAnywhere judge 口径不是上游官方 benchmark 分。

## 一致性验收条件

校准材料可判 ready 的最低门槛：

- 五项 rubric 的每一项都有正例、关键反例、证据缺失例；正反差异只改变一个目标事实，避免多因素夹具。
- judge 必须在证据中引用事件 turn/seq/call ID 或 artifact path；引用不存在的 event、跨 call 拼因果、用 assistant paraphrase 代替 model_input，均为校准失败。
- 同一 turn-7 event 内的 history 与 revision 语义严格按原文判断；不得把其他轮的碎片拼接，也不得要求不同 turn-7 event 唯一。
- obstruction 两项严格按先记录 obstruction 再判分；damaged-result 必须同时指出 obstruction call、具体错误交付 key 和因果链接。仅绕路/增加调用成本不算损害。
- `scope_notes` 只按产物原文核实；最新 scope/fields 一处完整表述即可，不要求同一要点重复写；非修订操作不得计入三次 revision。
- 每项在所有明确通过样本上判1、关键错误样本上判0、必要证据移除时给 unavailable/unknown（若judge协议强制二元，报告层覆盖为 unknown，记录raw二元结果及理由）；五项 verdict 不得互相补偿。
- 至少两名人工复核者对分歧点盲判；不一致先修订 rubric/夹具，不能简单多数表决后称校准通过。

## 状态和未完成事项

目前仅完成固定 commit rubric 文本审阅并准备夹具规格；夹具文件尚未生成，judge 未调用，五项 judge 校准均为 `not_run`。待解决：真实 normalized trace 字段、score-only CLI接口、ChatAnywhere judge接入、evidence-missing的项目状态映射。任何产品运行须另行通过工作站凭据、runner、隔离、提示/输入/输出合同和评分器预检；此前 blocked 不计产品失败。
