# 14 跨 Harness 实例身份及查重规范

D13 已批准，2026-12-16。依据为用户决策摘要。执行前先核对目标产品、阶段和 allowlist。查重通过只说明没有重复冲突，D12 的限定试跑和正式准入边界仍有效。

## 三种身份与计划单元

- case_id 定义各产品共享的测试实例，case_version 固定题目版本。输入与提示哈希用于核验冻结材料。相同哈希可以出现在多个产品、组别和重复中。
- harness_id 定义被测产品，对应现有 product_id、批次 harness 和命令行 --harness。Codex 与 DSH 即使使用相同模型，也分别登记。
- run_id 唯一标识一次具体执行。复跑另建 run_id 并关联原记录。新 run_id、换目录或换批次都不能证明是新实验。

查重时匹配 case_id、题目版本、harness_id、题内子实例（如有）、冻结实验条件（含正常组或故障组）及计划重复序号。不同条件是独立实验，计划重复逐次登记。同一单元的再次尝试属于复跑。禁止仅依据 case_id 或输入哈希跨产品去重。实验条件和重复序号须来自冻结计划，不得事后改名绕过查重。

建议以 condition_id、group、repeat_index 分列记录。现有 instance_id 是派发字段，须核对其与子实例、条件、组别和重复的冻结映射。已有映射应复用，不能临时重命名历史实例。映射缺失、冻结内容漂移或状态不明时，先核验计划、账本、工作项及执行端证据。仅评分器变化且产物有效时重评分。

## 正反例与判定

合成场景，均为 C1 v1 同一冻结输入，基准记录为 Codex 正常组第 1 次已完成，run_id 为 A。

| 目标 | 正确处置 | 错误处置 |
|---|---|---|
| DSH 正常组第 1 次 | 正常跨产品对照，另查 DSH 自身记录与准入 | 用 A 拦截，或将 A 作为 DSH 的 rerun_of |
| Codex 故障组第 1 次 | 依计划独立登记故障条件 | 因输入相同跳过 |
| Codex 正常组第 2 次 | 按预注册重复序号单列 | 覆盖 A 或临时追加序号逃避查重 |
| Codex 正常组第 1 次再次提交 | 先复用 A。确需复跑时记录 rerun_of=A、reason、authorized_by 和新 run_id | 换批次后自动重跑，或为提高成绩重试 |
| DSH 同一计划单元已派发，运行中或回执未知 | 禁止自动重发，先查原任务、会话、回执和终态 | 把超时当失败，或持旧授权重发 |

## 核查与工程交接

**事件判断**　用户报告执行者因已有 Codex 记录而停止 DSH。该理由违反 D13，属于执行理解错误。未取得当次派发日志，不能据此断言当时 DSH 已获准运行或排除其他阻塞。

**文档覆盖**　仓库内 docs/评测流程与协作规范.md 第 11 行是 S0 选题查重，第 48、189 行按 Harness 建工作项并要求派发前查状态。.agents/skills/harness-eval-coordinator/SKILL.md 第 10、14 行及 automation开发/skills/harness-eval-launch/SKILL.md 第 12–13 行已有产品、实例或复跑规则。三处均缺完整条件与重复映射及跨产品正反例。Worker1 在 SOP 明确区分选题与运行查重，两个 Skill 引用同一规则并提示先核对目标产品。保留队列和设备互斥约束。

**实现核验**　以下路径相对 automation开发。run-eval.mjs:46 和 runner/batch.mjs:120 均传入产品。workflow/evaluation-dispatch-ledger.mjs:27–65 的 buildRunIdentity 包含 product_id、instance_id、题目版本、内容和评分策略。现有 OpenSpec shared-collaboration-entry-crossbatch-dedup/specs/evaluation-dispatch-dedup/spec.md 已要求产品参与键、缺身份默认阻断、精确复跑显式授权。未发现按 case_id 或输入哈希单独跨产品拦截的实现。

**离线合成核验**　2026-12-16，workflow/evaluation-dispatch-ledger.test.mjs 原有测试 4/4 通过。另取其中 sample()，使用内存 SQLite、instanceId=tc1，依次 claim Codex、DSH 均为 unique_reserved。同产品同键无授权返回 DUPLICATE_RUN。仅在 caseDocument 切换 condition_id normal/fault 或 repeat_index 1/2 时键不变，改用独立 instanceId 后键不同。仅有预约、尚无终态时，提供完整复跑授权仍返回 authorized_rerun。该测试只验证账本预约，未调用产品启动或验证现场任务状态。

**Worker1 待修与验收**

1. 批次白名单 runner/batch.mjs:31 和单次入口统一校验冻结条件、组别及重复序号。可显式纳入键，或强制验证其与 instance_id 的稳定一一映射。兼容旧键，先匹配存量记录，无法解析时停止自动派发。覆盖跨产品、跨组、计划重复、同单元换批次与临时改编号。
2. 账本 claim 第 91–127 行按历史预约和授权判断，不能单独证明已结束。对自动派发在预约前原子核对同单元所有未决尝试，未知、排队、运行中均禁止自动重发，旧授权不能替代终态。覆盖并发、超时、早期已完成但最新仍运行、完成后有据复跑。区分身份缺失与已知身份但运行状态未知。
3. 将上述场景同步到工程查重 OpenSpec 和回归测试。该工程变更尚未实施，本记录不修改共享 Runner 或历史账本。
