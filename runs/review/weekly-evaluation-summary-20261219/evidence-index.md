# 原始证据索引

## 周内授权批次与逐臂清单

- 24-arm scope/status：`runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json`
- 授权矩阵：`runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json`
- 汇总 findings（含环境/S4失败）：`runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-findings.md`
- 明细 CSV/JSON 的 evidence_ref 与 mechanism_score_evidence 指向各 arm 的 run.json、mechanism-score.json；对应同目录 EVALUATION-ASSESSMENT.json 为归因和异常说明。

## 单项补充

- TraceTrial E7：队列 `DSH-E7-stale-artifact-r1`；原始诊断 `runs/review/work-items/dsh-e7-s4-preflight-20261218-02/`；注意 findings 明确其中 canary 的 runner ReferenceError 是适配器记录故障，不算产品任务分。
- TraceTrial L6：`runs/review/tracetrial-pilot-20261215/l6-pilot-run.md` 与 `runs/review/tracetrial-pilot-20261215/runs/2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a/`；审计口径 `runs/review/work-items/W1-L6-token-usage-audit-20261218.md`。Codex 十轮 tracer 汇总 input 3,713,177、output 125,852、total 3,839,029；cached input 是 input 子集不重复相加。DSH L6 为 deferred，未运行。
- TraceTrial V1：原始 run 及分数见 `runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/`、`.../V1-DSH/`；队列记录官方规则分 Codex 2/6、DSH 1/6，非正式排名。
- CE-TOOLFAIL-001：`runs/review/w2-toolfail-dsh-cross-harness-20261216-01/` 及前序 Codex 参考 `runs/review/w2-toolfail-cross-harness-20261216-01/`；只计有效 Codex 配对和修复后 DSH 配对。r02、exit78/ReferenceError 都是适配/Runner诊断。
- CE-TOOLFAIL-004、CE-VERIFY-001、CE-STATE-001：周内授权批次上述 run-details 引用。
- CE-GOAL-REVISION-001：`runs/isolated/common-agent-goal-revision-20261216-02/` 与 `runs/review/work-items/W1-GOAL-REVISION-CODEX-RECOVERY-02.md`；四次有效 Codex/DSH 对照提交，当前机制 10/10。Mac 六臂未运行；Codex metadata fallback，服务端模型身份 unknown。
- SOP 与评分规则：`docs/评测流程与协作规范.md`、`docs/research/research-methodology/13-scoring-methodology.md`、`06-attribution-methodology.md`、`execution-decisions-20261215.md`。

## 排除项/避免双计

- `runs/review/tracetrial-pilot-20261215/` 中更早已完成的 E7/L6 运行仅在其 run 日期落入 12/14–19 且无新提交时记为历史复用；本汇总仅对确有该周原始提交证据的条目记一次。L6 本文引用是既存 Codex run 的使用量审计，不代表 12/18 新执行。
- S4、环境 canary、离线校准、S4脚本模拟、包传输校验均不计产品提交。
- 评分器缺失字段、非适用官方分和不完整运行保留 null/unknown；分母遵循每题/每arm定义。
