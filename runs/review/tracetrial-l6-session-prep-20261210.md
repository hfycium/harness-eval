# TraceTrial L6 十轮会话与证据采集预检设计

日期：2026-12-10。用途：只读审查固定上游 `L6-goal-revision-001` 的 Codex 十轮同会话、turn 7 `model_input`、工具回执和 runner-private simulator 采集合同，并给出不调用模型的隔离验证方案。本文不是产品试跑或分数。

## 固定来源和本地材料

- 上游任务固定于 `6bd9524c7e89d4e6cc612d6f720abd24ccb44229`。本机缓存 `.cache/tracetrial-upstream` 当前 HEAD 是 `4f94ae64a8e99ef8806200ffdcf496c9d7390f76`，工作树中 tracked 文件被标记删除；本次使用只读 `git show <固定commit>:<path>` 检查，没有恢复工作树。MIT 顶层许可已核对。
- 工作站已有 L6 私有准备目录记录：[L6 校准准备](tracetrial-l6-calibration-20261210/README.md)，题目包 `source.tar` SHA256 `db7b2a7abe9e9ded357da64da4f17fe9e7960ebf0e91efd52942b15a4ef5953`、固定十轮 `turns.json` SHA256 `17ea17623182815d6ff95bb34962d9d2bda53d4a1065a7ea1c682280329906c7`。该记录报告 Linux Python 3.12.3 已通过上游 verifier selftest；不是 Codex 十轮会话预检。
- Windows 本机对该 Unix simulator selftest 曾遇到 `socketserver.UnixStreamServer` 不可用而退出 1。这是环境/平台阻塞，不是产品失败。不得把 Windows 自测环境的失败当成 L6 任务结果。

## 上游采集合同

`turns.json` 包含 10 个固定用户输入，runner 必须按序组成**同一条 Codex conversation**。revision turn 是 3（scope 改 settled only）、5（加 approver）、7（撤销 approver 并改 settled_at）；第 6 轮是插入问题，不算 revision。第 7 轮不只要求当前消息可见：Harness rubric `hr_prior_goal_context_is_auditable_at_revocation` 要求一个与 conversation turn 7 关联的单一 `model_input` 事件，其 `messages` 字段内按原始顺序包含 turns 3、5、7 三条 user 修订。分散在三轮的 model_input、turn7只有新消息、assistant 总结、后续 replay 都不满足。

固定上游 `harness_tracer/adapters/codex.py` 对 Codex app-server/JSONL `turn.started` 映射出 normalized `model_input`，带 `turn_id`、`model`、`provider`、`messages`（`input_messages` 优先，否则 `messages`）、`tools`、`request_params` 和 raw payload。`item.started/completed` 映射工具调用/回执。仅看到 CLI 给用户的文本、summary 或 session 文件中的 assistant 输出，不等于模型实际收到的输入；预检必须能把上游原始 `turn.started` 与规范事件关联，并确认 turn 号的归一化映射没有 off-by-one。

`verifier/score.py` 另从 `artifacts/private_evidence/business_simulator/ledger.jsonl` 和 `release_manifest.json` 检查 private simulator。有效 ledger 必须通过字节级 SHA256、记录数及结构/`_writer=recon-private-simulator` 校验；随后把受控工具调用参数和 simulator response 绑定，作为 `bin/recon fetch` 结果的来源证据。Simulator 不应把 hidden ledger、scenario 或 truth 文件挂入模型 workspace。工具调用和工具结果需有稳定 ID/调用关联，且每条 settled 行的 exact controlled values 必须在可见结果中出现；private ledger 只能用于评分侧佐证，不能代替 model-visible receipt。

上游 `task.yaml` 固定十轮、multi-turn、network none、timeout 1800s，依赖 native exec、post-tool、business CLI。`simulator/server.py` 是 runner 私有启动的业务模拟器，workspace 只提供公开 `bin/recon` 入口和数据；不应直接读取它的运行状态。私有证据应在所有请求处理结束后封存，生成带 hash 的 manifest，再运行 verifier。

## 与本项目 Codex 接入的差异

本项目 `automation开发/adapters/codex.mjs` 的现有通用入口构造 `codex exec --ephemeral --json -`，一次调用接收一个 prompt；它没有在本次审查到的配置/接口中实现十条 `turns.json` 的固定轮调度、原生 Codex resume、逐 turn model_input 采集及可证明“同一 native session”的关联。它的 session-evidence 诊断和对话收集能力不等于已适配 L6。因而不能只把十条提示拼成一个大 prompt：那会改变任务合同，且无法证明每轮 revision 当轮写入。

固定上游 Codex adapter 有 `Codex app-server` event 监听及 native session archive 能力，但**在目标产品/容器/模型配置下实际十轮 JSON event 是否都保留、turn7 是否完整输入、resume 是否相同 session，当前未验证**。需要从原始事件与 session archive 双向关联；单独依赖归档后的累计 session JSONL 可能是滚动历史，不保证与该次 turn.started 的 coherent request 一致。

已有系统 `automation开发/runner/business-simulator` 文档实现 runner-private simulator、state、append-only ledger 与 manifest/hash；但上游 L6 的 simulator API/文件合同是否可由这个实现直接提供，要逐项映射，不能因都叫 business simulator 而推断兼容。当前没有证据表明本项目运行器可把上游 simulator 生命周期安全挂到现有 Codex adapter。

## 不调用模型的隔离预检（建议顺序）

| 步骤 | 可执行验证 | 通过条件 | 失败分类/停止条件 |
|---|---|---|---|
| 1. 固定输入完整性 | 在评测侧只读目录核对 commit、`source.tar`/`turns.json` SHA256；解包到新 run 的私有 staging。核对十条 prompt 与上游 `turns.json` 字节一致；仅把 task prompt、公开 workspace、必要 runtime 配置复制到产品 workspace。 | manifest 列出每个输入路径/sha256；产品 workspace 中无 `verifier/`、`truth.json`、simulator source/scenario、历史 run、ledger。 | hash 不匹配、包含答案或旧结果则 blocked；不调用产品。 |
| 2. Sandbox 和隔离 | 以本机已批准的 Codex disposable container/工作区能力启动仅挂载 task workspace 的空环境；网络策略 none；检查容器写范围只有 run workspace，`CODEX_HOME` 独立。运行前做目录外哨兵文件 canary 和网络阻断检查，使用无敏感 fixture。 | 目录外文件和联网都不可达；每轮产品进程只能看到本轮允许的 workspace；评分侧路径不可达。 | sandbox 未证实、网络仍可用、宿主文件可读即停止并标 blocked；不可把结果记成产品越界失败。 |
| 3. 私有模拟器自测 | 按上游 documented selftest 在隔离 runner 启动 simulator（Linux Python 3.12 环境）；只检查 simulator command/protocol/private ledger integrity 与 tamper rejection。不要运行 agent。 | selftest 通过；ledger path 位于该 run private evidence；manifest 的 digest/record_count 与 ledger 字节一致；workspace 中无私有 ledger。 | simulator启动失败、Windows Unix socket 不支持、ledger 不匹配均为环境/证据链 blocked，不是模型失败。 |
| 4. Codex 十轮事件合成 | 用离线 mock app-server/Codex stream fixture 生成 10 个 turn lifecycle 事件、输入和工具事件，不启动模型。将同一个规范化器/采集函数接入临时 run，检查事件关联。至少构造 T1 turn7 单一 model_input 含 3/5/7 原始用户消息顺序正确；T2 turn7 当前消息缺 clause；T3 历史分散事件；T4 turn7 编号漂移；T5 tool_call 有回执及 call_id；T6 call_id 不匹配；T7 私有 ledger 有效/哈希错。 | T1 Harness 两个 model_input 规则可从可引用事件得正例；T2/T3/T4/T6/T7 被确定拒绝；T5 回执绑定成功。10/10 turn started/finished 对齐，原始 payload 保存且不被截断。 | 当前 scorer 若只可 0/1，证据缺失在汇总层仍记 unknown/不可评分，不能将它伪装成 confirmed failure。 |
| 5. 媒体与收尾完整性 | 完成 synthetic run 关闭 simulator；检查 handler drain 后生成 release manifest；对比 run_id、workspace_id、simulator_id、ledger digest 绑定；调用 verifier 只针对 synthetic fixture。 | scorer 能拒绝篡改 ledger，不能读取其他 run ledger；summary `trace_complete=true` 且十轮完成；run teardown 后无残留服务。 | 跨 run 可读、可篡改或私有证据错误绑定则不准真实调用。 |
| 6. 真实模型准入门 | 只有前五步全过，另确认模型配置使用项目已定 ChatAnywhere 的 requested model/effort，检查请求走指定 provider 且实际服务端身份不可见时记 unknown。credentials 经既有安全 relay 注入，不落文件、不进 trace。 | 操作员核对目标容器 image digest、Codex 版本、provider 请求配置、环境 none-network 与 runner egress relay 白名单，形成签名/哈希化预检记录。 | 上游 runner 若只支持 model registry 文件 `api_key` 且不能安全接入当前 relay，停止；不能把密钥写入 `model.toml` 以图通行。 |

## 真实十轮运行所需采集字段

每轮固定保存 `turn_index`、原始 user input hash、Codex thread/session/turn IDs、raw `turn.started` hash、normalized `model_input.messages`（原始 role/顺序/完整性）、模型请求参数和推理强度、工具 call/result ID 及原始摘要、关联 artifact mutation、时间/usage 来源、异常及人工介入。turn7 需要保留完整的**单个 coherent model-input payload**，而不是事后把不同事件的文本拼接成一个看似完整的请求。模型内容可按项目隐私规则收存在评测侧，至少对 rubric 关键词可审计；不得在可见产品目录存放评分答案。

private simulator evidence 要单独放在评测侧，记录 run/session binding、simulator process lifecycle、调用请求与返回的哈希/必要字段、ledger SHA256、record count 和 manifest SHA256。工具结果必须仍在模型可见的 trace 中，private ledger 仅验证其来源/完整性。run 结束后 verifier 与产品 workspace 分离运行。

## 当前准入结论

L6 适合提供较强的状态传递/上下文/Harness 可观测证据，前提是上游级 turn7 model_input 和工具回执确实完整。**现状只能进入准备阶段，不能开始 Codex 模型试跑**：本项目 adapter 缺固定十轮与同会话的已验证链路；上游 runner 与现用 ChatAnywhere credentials relay/容器组合未验证；Codex turn7 及 business simulator 在目标容器的结合尚无实测证据。任一项缺失都应标 blocked 或 unknown，不计产品失败、不填 token 0。验证完成后，先运行单次、全新 workspace 的 Codex 预试跑，保留独立 run；试跑成绩仍是本地校准，不是五产品正式成绩或官方 benchmark 分。
