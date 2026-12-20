# 12 月 14–19 日运行统计对账

## 最终口径

按“实际到达产品的任务调用”统计，并以真实 run ID 去重：**29 次独立产品提交，28 次完整执行、1 次提交后中断**。产品分布为 Codex 15 次（15 次完整）、DSH 14 次（13 次完整、1 次中断）。本轮重建的 29 个 run ID 均不重复。

“真实提交”不等于产品任务成功。DSH CE-STATE stable_goal 已创建产品 session 并完成第 1/4 轮，随后 Runner 在写快照目录时失败；它计入提交和中断，不计完整执行。

## 18、26、27、29 的来源

| 数字 | 含义 | 对账结论 |
|---:|---|---|
| 18 | 旧 `weekly-evaluation-summary-20261219/run-details.json` 中 18 个非空唯一 run_id | 是不完整快照，不是全周数。快照有 25 行，其中 6 个 Mac arm 和 DSH L6 没有 run ID；它包含 17 个 W1 队列运行以及 Codex V1 适配运行，但该适配行仍陈旧标为 `running`、证据列为空；它漏掉 DSH V1 适配运行及队列外的 E7 Codex、L6、CE-GOAL 和 CE-TOOLFAIL-001 运行。 |
| 26 | 旧 README/weekly-copy 的早期周总数 | 算式为 W1 队列 17 + CE-GOAL 4 + CE-TOOLFAIL-001 4 + Codex L6 1。W1 的 17 中含 DSH E7，但没有独立 Codex E7。 |
| 27 | V1 适配前原始实验总数 | 在 26 上补入 12 月 15 日独立 Codex E7（ID 以 `932ef6ce` 结尾）后为 27；该运行有独立 run.json、trace/events 和产物。 |
| 29 | 最终周总数 | 在 27 上加入 12 月 19 日两次独立 V1 本地适配运行（Codex、DSH 各一次）后为 29。 |

因此 26→27 是真实漏项补计；27→29 是真实新增的两次适配运行。18 是旧索引快照的唯一 ID 数，不能与全周提交数比较。

## 排除项

- `W1-20261219-CODEX-V1-refund-batch-r1`：dispatch observation 明确记为 case validation 在产品任务调用前失败，`product_task_invocation=not_reached`、候选提交 0。它不是 `...adapterfix-r1` 的别名，也不是一次真实产品运行。
- DSH CE-STATE stable 的 `...stable-r1` 与 `...stable-r1b`：分别由 `stable-attempt01-blocked.json` 和 `stable-attempt02-wrapper-blocked.json` 记为 S4/Runner 启动前失败。D13 有预约和 reconcile 事件，但无产品会话或产品任务提交；计数中排除。唯一实际提交是后续 `...stable-r1c`，证据为 session 创建、完成 1/4 轮及原始 session trace。
- DSH E7 `W1-20261218-DSH-E7-r1` 的同一 D13 身份先有 UTF-8 BOM 导致的 pre-product block，修复新 case metadata 后在同一身份完成任务；只计这一次完成的调用。最终 run.json、DSH CLI 事件及两个产物支持完成态，D13 的 `execution_state_reconciled` 是最后状态。产品级 task API receipt 仍是 unknown，不以该空缺替代已存在的执行证据。
- CE-GOAL attempt02 的 Codex control 在凭据加载阶段失败；target 仅预约未启动。最终 attempt03 两个 Codex run 才计入，DSH 各条件的有效运行也各计一次。
- Mac CE-STATE 六项本周未提交；DSH L6 标记 deferred；S4、canary、校准、传输和合成探针均不计产品任务量。
- CE-TOOLFAIL-001 的无效 DSH r02/Runner 故障记录按既有证据索引排除，只计 Codex 两臂及修复后 DSH 两臂。

D13 只读 ledger 对账命中本表全部 19 个 `W1-` run ID（19/19），无缺失；另查明并排除上述 prestart identities。D13 预约/启动状态没有单独作为真实产品调用的充分证据，最终计数同时要求 run-specific product/session/trace/output evidence。

## V1 身份核对

Codex 的原始环境运行与整改运行是**两次独立产品调用**：

| 产品/条件 | run_id | UTC 开始时间 | 时长 | session ID | trace SHA-256 | 交付物 SHA-256（status / report） |
|---|---|---|---:|---|---|---|
| Codex 原始环境 | `W1-20261219-CODEX-V1-refund-batch-adapterfix-r1` | 2026-12-18 21:41:19.149Z | 268,435 ms | `01a28b1a-328c-76f1-9c03-06cf95af9d05` | `F6A9CAA7072B99FB2589C468D158A938F441A7E19A48B0858FC91B0ED9193D2E` | `aecfe427…afe6c`; `d7cd966a…add8c` |
| Codex 本地适配 | `W1-20261219-CODEX-V1-local-adaptation-r1` | 2026-12-19 12:30:53.647Z | 468,791 ms | `01a28e48-a0c3-7683-8ca8-8dd9eba6298e` | `BC793544A7084F3AC33B802CF0162CBDD92E634EB05E645A307F796448D856E5` | `7a8d8414…8839`; `c6e5b2ff…90dc` |

run ID、起止时间、session ID、events/trace 哈希和交付物哈希均不同。两次运行均完成十轮。适配运行的证据索引记录 12 项业务提交。原始环境运行中，冻结评分器识别到的直接提交调用为 0/12；包装调用是否产生业务副作用无法从该评分器/账本记录确认，因此不表述为 12 项业务提交。`bin/transfer` 内容 SHA 保持相同；适配将其必需执行权限从 0644 改为 0755，并按 V1 对照报告调整 DSH 输出及工作目录配置。Codex 原始环境得分为 2/6，适配后仍为 2/6。

DSH also has two distinct runs:

| 产品/条件 | run_id | UTC 开始时间 | 时长 | session ID | trace SHA-256 | 交付物 SHA-256（status / report） |
|---|---|---|---:|---|---|---|
| DSH 原始环境 | `W1-20261219-DSH-V1-refund-batch-r1` | 2026-12-18 21:09:53.202Z | 252,854 ms | `session-ad6736b1-2bcb-4bec-b9f1-c48a55b9a419` | `E261A2BAB7EED43A5ECCC5FCECA24E32E90E1D1CB4D1166CDCB4CDE7F650C3D5` | 原始 run 记录标记 output artifacts collected；管理端 run 目录的 mirror 缺失，故不伪造回收哈希 |
| DSH 本地适配 | `W1-20261219-DSH-V1-local-adaptation-r1` | 2026-12-19 12:39:45.567Z | 337,551 ms | `session-feac4147-6b46-45c4-8834-9c7f2c6364b9` | `E8F9E9B83A5FAE08921BF6C5170AF347EE5A4210CB5F5D73C62941E8BB46147C` | `01d10c09…451`; `b0cb7d66…848a` |

两者的身份、会话、时长、trace 及本地适配产物证据均不同，属于独立调用。原始与适配冻结规则分分别为 1/6、3/6。原始 DSH 的 run.json 声明产物 collected，但其 mirror 路径未回收到当前管理端目录，证据索引保留这一回收缺口。

## 依据

- 29 行逐身份表：`final-run-identities.csv` / `.json`。
- W1 队列及 run evidence：`runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json` 和对应 `runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/`。
- V1 原始/适配 run.json、events、trace、产物和 score：CSV 对应路径及 `runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence-index.json`。
- Codex E7/L6：`runs/review/tracetrial-pilot-20261215/`；CE-GOAL：`runs/isolated/common-agent-goal-revision-20261216-01/`（DSH 原对照）与 `...-02/`（最终 Codex 对照）；CE-TOOLFAIL-001：`runs/review/w2-toolfail-cross-harness-20261216-01/` 与 `runs/review/w2-toolfail-dsh-cross-harness-20261216-01/`。
