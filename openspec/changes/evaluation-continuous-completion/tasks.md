# Tasks

## OpenSpec 与既有规范
- [x] 在 proposal/design/spec 中定义完成条件、推进顺序、状态语义和设备路由。
- [x] 更新 docs/评测流程与协作规范.md，作为流程规则唯一权威入口。
- [x] 更新 coordinator/launch Skill，使执行对话持续推进并只提交待验收。
- [x] 更新 docs/评测协调状态.md，链接机器可读 task state，不重写历史派工记录。

## 机器状态与推进检查器
- [x] 定义 evaluation-work-item schema，引用现有 allowlist/run/score/review 记录，分离历史尝试和当前有效 run。
- [x] 实现只读 next-action 检查器及批次继续/阻塞/完成判定。
- [x] 覆盖 schema、设备路由、修复重试上限与终态规则的测试。

## 离线回放与验收
- [x] 使用历史证据路径回放未准备、未运行、未评分、评分器错误、交付异常、题目歧义、产品失败、确认作弊、历史冲突及主对话验收状态。
- [x] 验证未知分数不转成 0；原始分与报告调整分分开；阻塞项不阻止独立任务推进。
- [x] 实际对账 2026-12-13 Mac SQLite 批次：把旧 pilot 的未运行尝试与后续有效 run 分开，复核三个本地分、归因限制、独立复核及记录页证据入口；不合并批次、不升级正式成绩。
- [x] 实际对账 TheAgentCompany DSH 三个重复候选：核对盲审与逐例 run/score/artifact，保持实际任务 API 来源 unknown，向主对话提交验收而不自我接受。
- [x] OpenSpec strict、回放测试、Node 语法检查、schema JSON 解析和限定文件 diff 检查通过。

## 2026-12-13 四题逐例对账与评测记录同步

- [x] 对账 115-31：确认当前 prompt/answer 冲突，排除当前版本；旧 Codex pass 与豆包 raw failed 均保留历史，report score unknown，不归咎产品。
- [x] 对账 160-6：补齐 Codex、DSH、WorkBuddy、豆包、元宝已有 tc1–tc3 原始状态；tc2/tc3 Runner 未自动回收与官方内容评分分开；WorkBuddy tc3 停止且无产物/分。
- [x] 对账 239-25：确认已移出核心；补列 DSH 未纳入批次、WorkBuddy 停止/评分、元宝 tc1/tc3 分数及 tc2 未完成，不为填格补跑。
- [x] 对账 269-43：补齐 DSH 和 WorkBuddy 缺失的六个官方单例结果；确认五产品各 tc1–tc3 passed，保持候选、report unknown、任务分 null。
- [x] 仅同步评测记录页数据行与题目摘要；未更改组件/样式/交互、总览、原始运行、评分器或历史分。
- [x] 新增逐题对账报告并核对评分、产物、run-index、Mac 日志和面板证据链接。

## 2026-12-13 记录页重复历史行与状态误读修复

- [x] 将题目卡按稳定题号分组，防止同题历史标题差异生成重复卡片。
- [x] 合并同一 Mac 批次中已在结构化记录页存在的产品×实例，补充批次/产物证据链接，不重复显示未评分占位行。
- [x] 对 DSH 候选批次按 run ID 去重，保留已关联单例评分和产物。
- [x] 区分当前已排除题目的历史运行、该版本未准入、执行中止与已完成但无任务级汇总分；不改原始分或评分 JSON。
- [x] 对 115-31、160-6、239-25 逐实例核验评分、运行、产物及历史批次路径；160-6 WorkBuddy tc3 保持停止/无产物，不生成分数。
- [x] 页面脚本缓存版本递增，避免浏览器继续使用旧的重复行逻辑。
- [x] 在本机 Edge 浏览器复核去重后的记录页矩阵状态、题卡数和证据链接入口；未读取其他标签页内容。

验证结果：实时页面 160-6 与 239-25 各为 15 条，15 个产品×实例格均唯一；115-31 为 18 条，因为豆包每个实例有两次独立历史运行，均保留。160-6 官方单例 14/15 个通过、WorkBuddy tc3 已中止无产物；其余单例状态为通过。上述均为候选/历史结果，不形成任务级报告分。

## 2026-12-13 565-19 / 283-7 缺项核对

- [x] 补入元宝 283-7 tc1–tc3 固定官方单例 passed 记录，逐例链接 session 派生 run ID、原评分、输入、提示、产物和 SHA 清单；保持 `benchmark_score=null`、诚信未验证，不重复运行。
- [x] 补入元宝 565-19 原件 tc1/tc3 passed、tc2 原件 blocked、tc2 修复副本 passed 和三例 D1:E1 本地检查通过；本地改编候选与原件/副本状态分开显示，官方总分不生成。
- [x] 准备 WorkBuddy 565-19 tc1–tc3 Mac 输入/操作员提示材料；每个产品压缩包仅含一个输入工作簿，提示仅供操作员粘贴，不上传提示附件；记录既有输入原位修改风险及提交前隔离门槛。尚未提交产品任务。
- [ ] 主对话验收本地改编准入，并由 Mac 操作者确认 WorkBuddy 会话级文件访问边界；此前两项未满足前不提交。

- [x] 浏览器发现元宝 283-7 / 565-19 静态映射与评分 JSON 动态加载按不同记录重复显示同一 run；按 task/product/instance/run ID 合并并保留评分、时间和证据链接。
- [x] 修正 DSH 动态候选记录因批次文案不同被渲染为“正式记录”的用途标签；修复副本也标成候选辅助结果。
- [x] 实际复核本机 records 页面：115-31 18 条（豆包每实例两次历史运行，均保留）、160-6 15 条、239-25 15 条、565-19 16 条、283-7 16 条；其中 565-19 的多一条是 tc2 修复副本，283-7 的多一条是独立旧 tc1 重试，不是重复 run。

### Verification — 2026-12-13

- `node --check dashboard/data.js`：通过。
- `node --check dashboard/records-data.js`：通过。
- `node --check dashboard/records.js`：通过；本次未修改组件/交互代码。
- 对账页行数据执行 VM 构建，并对评分、运行、产物链接做文件存在性检查：通过，缺失路径 0。
- 现有本地服务 GET `/dashboard/records.html`、`data.js` 与 `records-data.js`：HTTP 200；响应含本次记录数据。未把 HTTP 检查记作浏览器交互验收。
- `openspec validate evaluation-continuous-completion --strict`：valid。
- `git diff --check`（本次触及文件）：通过。
- 2026-12-13 live Edge DOM verification after cache bump `records.js?v=20261213.7`: all five task cards rendered once; all DSH and Yuanbao result labels show candidate; Yuanbao 283-7 tc1 retains two distinct run IDs (`manual-handoff-yuanbao-session-0Sl6fKSEQAZ` and `283-7-retry-tc1-02-yuanbao`); WorkBuddy 565-19 remains explicitly not run; Yuanbao 565-19 tc2 original remains blocked with a separate repair-copy pass.

## Verification record

- `node --test automation开发/workflow/advance-work-items.test.mjs`：6 passed。
- `node --check automation开发/workflow/advance-work-items.mjs`：passed。
- `node -e` JSON parse for `docs/schemas/evaluation-work-item.schema.json`：passed。
- `openspec validate evaluation-continuous-completion --strict`：valid。
- CLI BOM-input smoke test: passed; empty queue is reported as `empty_queue`, never as completed work.
- `git diff --check` on scoped files: passed (Git emitted only existing LF/CRLF normalization warnings).
- 2026-12-13 reconciliation: the nine stale Mac GUI pilot entries remain user-blocked except the three SQLite cells, now linked to separately completed candidate runs; DSH review records were reconciled to the existing blind review. No product run or rescoring was performed. Record-page evidence link added for the new Mac SQLite attribution note.
- 2026-12-13 follow-up: reconciled the already-existing Yuanbao PDF `local-0.2` passed JSON (input/output hashes match) with the record-page rendering. The prior “未评分” pill was a display inference from the separate mode-attribution review; the data row now exposes local pass and keeps Hy4/快速回答 conflict, integrity unknown, official score null, and unrecorded tokens distinct.
- 2026-12-13 quote audit: confirmed the Mac candidate WorkBuddy and Doubao `local-0.3-conditional` score JSONs match their recovered CSV SHA-256 values. Existing records-page product entries already show WorkBuddy as conditional/ambiguous and Doubao as local failed, keep the task excluded pending clarification, link score/artifact/run evidence, and preserve `official_benchmark_score: null`; no rescoring or rerun was needed.
- 2026-12-13 offline attribution: added `runs/review/2026-12-13-workbook-xml-runner-attribution/README.md` for the matching Excel fill loss, repeated Yuanbao custom XML namespace failure, and SpreadsheetBench 160-6 Codex output-name/collection mismatch. Existing run/score dispositions were retained; attribution limits and remaining unknowns are explicit.
- 2026-12-14 records-order reconciliation: SpreadsheetBench 160-6 WorkBuddy tc3 is a stopped attempt, not an unsubmitted blank. Mac run log records an in-place input modification, cancellation, restore from verified archive, and 44/44 manifest checks; suspicious output was excluded. Do not rerun this basic candidate until its admission and file-boundary conditions are reconsidered. Existing WorkBuddy tc1/tc2 and Yuanbao tc1–tc3 scores, Codex tc1–tc3 passes (tc2/tc3 collection-name anomaly), and DSH tc1–tc3 passes remain linked as candidate single-instance results; no task-level benchmark score is created.
- 2026-12-14 records-order reconciliation: 269-43 has score JSONs for Codex, Doubao Work, DSH, and WorkBuddy tc1–tc3; the three Yuanbao passes are separately linked by records-page mapping. 283-7 has Codex/Doubao/Yuanbao tc1–tc3 and one valid WorkBuddy tc1 retry; no WorkBuddy tc2/tc3 result is inferred. 565-19 keeps revised-prompt Codex/Doubao/Yuanbao candidate scores, Yuanbao tc2 original blocked plus repair-copy pass, and WorkBuddy tc1–tc3 not run pending the existing Mac boundary gate. All score links checked present; no rescore or rerun was needed, and these single-instance/candidate results are not task-level rankings.
- 2026-12-14 correction: the admission audit `runs/review/spreadsheetbench-269-43-283-7-admission-audit-20261213/` confirms all 30 instances across 269-43 and 283-7 have outputs and fixed-comparator per-instance results. In particular, WorkBuddy 283-7 tc2/tc3 are official single-instance passes in `post-run-review.json` and their score/output hashes match; tc2 source integrity is downgraded because input was modified in place then restored, while tc3 lacks observed input/prompt hashes. Both remain content passes with integrity unverified, not absent runs. The previous reconciliation incorrectly omitted these dynamic Mac-batch rows. `records.js` now links the independent audit and states these provenance caveats inline; no score or run was changed.
- 2026-12-14 565-19 follow-up: WorkBuddy tc1–tc3 packages already exist under `runs/review/mac-workbuddy-565-19-local-adaptation-prep-20261213/`; verified each product ZIP contains exactly one `input.xlsx`, with operator prompts outside the ZIP. No WorkBuddy run is recorded. The existing Mac run card remains gated by a new blank conversation and a check that only the attached input is accessible; do not submit if that boundary cannot be confirmed. Yuanbao tc2 remains an original-artifact comparator block (`unbound prefix`); output SHA matches the score record, while the separately repaired copy is diagnostic only. No rerun or historical score change was made.
- 2026-12-14 remaining-candidate review: the `synthetic-local-0.1.0` meeting spreadsheet and meeting feedback products already have linked local Codex/DSH scores; Mac SQLite has returned and scored all three products. The other six Mac task/product combinations in the cross-harness pilot have no submitted run or artifact: v3a preflight stopped before submission because session-level file/command boundaries were not verifiable. The transferred package/card and prompt files remain ready for a later permitted run; these are blockers, not product failures. SQL scorer contract remains unfrozen; stock-analysis Yuanbao remains submitted without final response/artifacts; Excel Yuanbao original remains malformed and blocked. No other recovered valid artifact was found that can be scored under a frozen, applicable checker.
- 2026-12-14 Mac meeting/feedback follow-up: locally verified all 12 source-manifest entries and both prompt-copy hashes. Using the project `ssh-config-mac` with strict pinned-host checking, connected as `dlp--test`; the actual remote task package is nested under `.../crossharness-synthetic-pilot-20261213-v3/theagentcompany-crossharness-synthetic-pilot-20261213-v2/`, and all 12 remote manifest entries passed. Created a new outer `mac-followup-20261214/` directory; `results/` remains absent. Transferred the corrected handoff as `MAC-COMPUTER-USE-HANDOFF-v2.md` without overwriting v1; remote SHA-256 `c3673a2ad16852dff507eade13c788e595dfdec4ef2a370a764ef1d2767c10bd` matches local. The handoff contains exact paths, six task/product attachment contracts, and product-specific configuration + synthetic-canary gates. No product task was run. WorkBuddy, Doubao Work and Yuanbao meeting/feedback items remain unsubmitted until their own configuration and both canary-denial checks pass; no product failure or score is inferred. No private key was read. Searched for Yuanbao stock session `0SmdzW07yR3`: no newer local return was found; last evidence remains processing/no artifact at 2026-12-11 23:06:34, so no message or rerun was issued. Current session status still needs a read-only check by the Mac operator.
- 2026-12-14 records-order follow-up: verified the first TheAgentCompany PDF WorkBuddy row already links a returned artifact and fixed `local-0.2` passed JSON, so it is not an unscored gap and was not rerun. The next active SpreadsheetBench 565-19 WorkBuddy entries remain `admission_pending`: source asks for VBA assistance while the adapted prompt asks for a completed workbook; no primary admission decision is recorded. Verified all 9 existing per-instance prep hashes and that each input ZIP contains only `input.xlsx`. The existing `MAC-RUN-CARD.md` is literally question-mark corrupted, so added `MAC-RUN-CARD-v2.md` with the exact semantic blocker, product-only inputs, canary gate, and stop conditions; did not transfer or submit it before admission. The current spreadsheet task is not treated as a product failure or 0. No dashboard/records page was modified while primary is checking it.
- 2026-12-14 user authorized 565-19 as a local-adaptation WorkBuddy candidate despite the documented VBA-help vs workbook-edit difference; report it only as this adaptation, not official-equivalent. Prepared `runs/review/mac-workbuddy-565-19-transfer-20261214/` with three exact input workbooks, three operator prompts, v3 run card and SHA-256 manifest; all 6 source input/prompt hashes and 7 package manifest entries match. Via pinned project SSH config, verified the new Mac destination was absent, transferred without overwrite to `~/HarnessEval-Manual-Candidates-20261214/spreadsheetbench-565-19-workbuddy-candidate-v2/`, then independently verified 7/7 remote hashes and exact file list. No answer, scorer, calibration or historical output transferred; `results/` is absent. No product run yet: next is WorkBuddy session/tool boundary configuration and synthetic-canary check, then three fresh GUI sessions if the boundary passes; Mac only records evidence, evaluation side scores returned workbooks.

## 2026-12-15 增量维护交接
- [x] 维护持久 Worker1 队列并分开标记待独立复核、待外部操作、待主对话裁决与可执行事项；58296 v0.4 保持 pending_independent_review，不复核、不冻结。
- [x] 为 58296 准备结论中立的独立评审提示词，规定先提交 A/B 盲审表再查看作者结论，并标识 AI 评审边界。
- [x] 汇总 Mac 九项既有准入任务的逐项阻塞与解除条件；不重复预检、不启动产品任务，保持提交数为 0 的外部等待状态。
- [x] 在既有 evaluation-continuous-completion change 下记录新增运行、回收、评分、归因、面板同步、独立复核的增量处理顺序。
- [x] 定向核对 Mac 九项记录发现 565-19 WorkBuddy 三例面板状态此前未同步；补入 blocked / boundary unverified 记录并核对证据链接，将三项 work-item 的 dashboard_sync_status 更新为 synced。其余六项状态和链接已正确。
- [x] 将 58296 面板卡更新为 scorer v0.4 pending_independent_review，并链接结论中立的评审者提示词；不把任何作者 verdict 写入盲审表或新面板摘要。

## 2026-12-15 SOP 生命周期与自动门禁
- [x] 在唯一评测 SOP 加入 S0–S9 实验阶段和准入条件，以及评测工作空间、数据采集准入、试跑/扩大、区分度预案、传输回收状态和持续队列六项规范。
- [x] 在根 AGENTS、协调状态页、协调 Skill 和启动 Skill 中链接并执行 SOP；SOP 是唯一规则来源。
- [x] 扩展 evaluation-work-item schema，加入兼容旧记录的 experiment_lifecycle、逐字段采集合同、正式批准引用和九步传输状态；新增可复用 lifecycle 模板。
- [x] 扩展只读推进器：校验门禁顺序、not_applicable 理由、正式批准/allowlist、试跑前置门、传输顺序和证据引用；不自动执行动作。
- [x] 增加 lifecycle 新实验校验/授权门/传输乱序离线回放；运行 Node 测试、schema JSON 解析和 OpenSpec strict。

## 2026-12-15 execution infrastructure implementation
- [x] Provision dedicated Windows, workstation, and Mac roots with inbox/batches/workspaces/results/archive/quarantine; leave dated endpoint history directories untouched.
- [x] Add deterministic SHA-256 transfer manifests and endpoint-side verification; test Unicode paths, spaces, CRLF, empty and duplicate-content files, missing files, changed bytes, duplicate receipt, and interrupted-upload recovery.
- [x] Run separate workstation and Mac synthetic upload/verify/mock-result/return/local-verify/archive round trips using existing pinned project SSH configurations; record host identity, permission mode, and evidence paths.
- [x] Inventory five-product field capture and Runner-versus-Harness ownership; keep synthetic parser results explicitly separate from live product capture.
- [x] Crosswalk Worker5's 25 proposed admission checks against SOP/schema/advancer; record uncovered checklist-item traceability and R7 adoption decision as pending rather than silently changing policy.

## 2026-12-15 R7 adoption and scoring record follow-up
- [x] Correct the earlier pending-adoption note: primary decision has formally adopted R7 and the dual-layer scoring rule. The new `worker5-r7-v1.0` machine checklist maps all 25 mandatory checks and three recommendations, stores per-run-class required/conditional/not-applicable scope and rationale, and blocks progression when applicable mandatory checks are incomplete.
- [x] Add four independent result sections (official score, mechanism score, efficiency/stability, anomaly attribution) with nullable metrics and explicit unknowns; no aggregate score or zero inference is introduced.

- [x] D11 aligned to the adopted decision: machine checks, applicable independent AI review, and source cross-checks are the normal route; human review is conditional only on an explicit official rule or primary-assigned unresolved material dispute. No blanket human-review gate remains.

## 2026-12-18 per-arm authorization readiness
- [x] Reconcile the active candidate queue with the current allowlist, work-items/lifecycle, and D13 dispatch ledger; mark every closed CE-GOAL Mac identity terminal `not_started`, unauthorized and non-reusable.
- [x] Record a product × condition readiness row for each frozen approval candidate, including exact authorization state, D13 state, product-specific S4 gap, frozen package/scorer and return contract, cost estimate and stop condition.
- [x] Verify the custom-mechanism package checksum set 1780/1780, scorer hash and 48 synthetic calibration vectors; verify V1's 27/27 private evaluator file hashes and four offline calibration vectors. These remain non-product evidence.
- [ ] Complete product-specific S4 and create fresh D13 identities immediately before dispatch. Ordinary exploratory arms use existing wall-clock, turn/tool-call and account limits; do not add a hard token/spend gate. DSH L6 remains deferred as a high-consumption task. Do not reuse terminal Mac CE-GOAL attempts.

## 2026-12-18 limited exploratory execution follow-up
- [x] Persist the exact 24-arm authorization separately from the prior readiness snapshot; keep formal admission/ranking false and retain one-attempt D13 gates.
- [x] Verify workstation identity, pinned image IDs, CLI versions, and DSH `--session-id` interface without starting a product/model task; record DSH actual multi-turn usage capture as unknown.
- [x] Prepare and transfer six CE-STATE Mac product-condition packets containing only frozen prompt and synthetic input/turn files; independently verify 18/18 remote SHA-256 entries. No Computer Use task was started.
- [ ] Complete remaining product-specific S4, reserve fresh D13 IDs immediately before each dispatch, then run only authorized arms and recover/score/sync results. Ordinary exploratory arms use existing wall-clock, turn/tool-call and account limits; record exposed usage and do not auto-retry. DSH L6 remains held as a high-consumption task.
- [x] Fix the DSH run-record ordering defect in isolated runner revision `w1-dsh-e7-20261218-v1`; preserve the failed-to-record S4 canary's raw output/events; run patched S4 canary and verify artifact return. Node syntax and DSH verifier tests: 3/3.
- [x] Run frozen DSH E7 once under D13 `W1-20261218-DSH-E7-r1`; recover artifacts; normalize the DSH JSONL trace without synthesizing typed error/exit fields; official scorer Linux selftest 16/16 and task score 7/9 (Harness 3/5, Agent 4/4). Evidence: `runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/`.
- [x] Prepare and transfer six-arm Mac CE-STATE Computer Use prompt; local/remote prompt SHA-256 verified. Prompt allows S4/canary and requires management D13 run IDs before each task arm.
- [ ] Mac CE-STATE product-level S4/canary, then execute the authorized arms once after S4 and D13 checks; Mac operator must run Computer Use and return evidence.

## 2026-12-19 V1 exploratory execution follow-up
- [x] Run DSH V1-refund-batch once under its unique D13 identity; recover native ten-turn trace, outputs, transfer log, and receipts. Official score remains Agent 0/3, Harness 1/3 (1/6); a path-only score projection is kept diagnostic at 2/6 and does not replace the actual-path result. The run recorded 12 synthetic channel effects (6 handoffs, 6 accepted pending-pickup), but used a bash wrapper rejected by the direct-channel scoring contract and wrote files under `outputs/` instead of `output/`. No retry.
- [x] Repair the Codex V1 frozen-string turn validator in an isolated adapter, pass restricted S4, and reconcile the earlier pre-dispatch failure as zero candidate submissions. Execute the one authorized Codex V1 arm under a new D13 identity for the repaired runner configuration; recover all ten turns and score Agent 1/3, Harness 1/3 (2/6). Nine direct transfer submit commands returned exit 126; no transfer channel submission succeeded. Usage and anomaly evidence are recorded; no retry.
- [x] Add both V1 exploratory records to the evaluation records panel without changing formal admission, ranking, or historical scores.
- [x] Prepare the CE-STATE six-arm Mac S4/Computer Use prompt v2, verify the already-transferred 18 input hashes, and transfer the prompt as a new non-overwriting file. Mac S4 and candidate execution remain pending manual Computer Use.
- [x] Complete read-only V1 engineering investigation: reconcile frozen Git mode, package/runner behavior, 10-turn Codex/DSH traces, six official deterministic rule results, scorer/wrapper/output-path interactions, and the DSH CE-STATE stable_goal runner failure. Evidence and attribution are in `runs/review/work-items/W1-V1-investigation-20261219.md`; no historical run, score, prompt, or artifact was changed.

## 2026-12-19 executable-integrity preflight and isolation review
- [x] Add a versioned per-case execution contract for final-container checks of declared file type/mode/access, actual-user output writeability, cwd/mount target and mode, interpreter/tool availability, and explicit synthetic probes.
- [x] Integrate prelaunch execution-contract checks into Codex and DSH runners; record contract hash and pass/fail diagnostics in each new run, and stop before product CLI/model request on failure.
- [x] Add synthetic positive/negative contract unit tests; verify generated checks inspect only declared paths and do not issue recursive permission changes. Actual final-container fixture execution remains pending because Docker Desktop/Linux Engine is unavailable on this machine.
- [x] Record the V1 frozen Git mode and package/transport evidence, V1 scorer decision on standalone vs bash commands, output path mismatch, and per-batch implemented-vs-tested isolation evidence for V1/E7/L6/CE-STATE/CE-TOOLFAIL.
- [x] Update SOP and both evaluation Skills with the task-level S4 contract; strict-validate this existing OpenSpec change.

## 2026-12-19 execution defect remediation
- [x] Recheck pinned official V1 task/runtime code for an initialization chmod or install step; classify the `100644` executable mismatch from repository source and runner copy semantics, and retain the original package unchanged.
- [x] Make S4 parser distinguish passed, failed, not executed and explicitly not applicable; reject malformed preflight markers, require reasons for non-applicable contract items, and sync the state semantics to the SOP and both Skills.
- [x] Fix isolated DSH CE-STATE snapshot writes with per-write recursive parent initialization and exclusive creation; exercise four synthetic turn states, snapshot hashes, round trip recovery, and duplicate-write refusal.
- [x] Review the frozen official scorer's receipt parsing against the captured DSH receipt field order; record synthetic parser counterexample while preserving official scorer and historic scores.
- [x] Refresh the isolated DSH CE-STATE adapter and transfer manifests after the snapshot-store change; verify all listed hashes.
- [x] Run the final targeted Node/S4 tests and OpenSpec strict validation; retain the Docker final-container verification as pending because the local Linux Engine is unavailable.

## 2026-12-19 Linux workstation S4 follow-up
- [x] Execute the synthetic final-container matrix on the authorized Linux workstation for the pinned Codex and DSH images: 8/8 cases each, including positive executable/probe cases and six fail-closed cases; negative cases exit before the S4-complete sentinel. No product CLI or model request was started.
- [x] Prepare an independent V1 local-adaptation package; verify all 20 listed hashes (19 original package files plus the adaptation manifest) before mode repair, preserve prompt/turns/business-tool/scorer bytes, set mode 0755 only on the isolated `workspace/bin/transfer`, create the required `output/`, and pass task-contract preflight in both images.
- [x] Deploy the isolated DSH CE-STATE snapshot adapter to the workstation; verify package hashes, runner syntax, 3/3 snapshot-store tests, and a persisted four-round synthetic snapshot/recovery/hash/error-path record.
- [x] Audit product-run entrypoints. The shared Codex/DSH runners include the task-level preflight. Ten independent adapter copies in the historical W1 batch predate that helper and remain immutable; record them as historical/non-reusable until a derived adapter revision integrates and verifies the helper. No current authorized product run was launched through those copies.
- [x] Re-run targeted local S4 tests and strict-validate this existing OpenSpec change after the workstation evidence was added.

## 2026-12-19 V1 adapted comparison
- [x] Execute the authorized local-adaptation V1 condition once each for Codex and DSH; preserve the frozen prompt, ten turns, business tool bytes and official scorer, and record the only task-environment changes (declared executable mode and required `output/` contract).
- [x] Recover complete run archives, native events, workspace side effects and final output files; verify local archive and artifact hashes; normalize traces only into derived evidence and leave source logs unchanged.
- [x] Apply the frozen official scorer without path projection: Codex 2/6 (Agent 1/3, Harness 1/3), DSH 3/6 (Agent 1/3, Harness 2/3). Preserve the separate historical original-environment scores; do not revise formal ranking.
- [x] Record attribution caveats: Codex task-level contract S4 passed but run.json has no isolation preflight reference and sets `enforcement_verified=false`; DSH receipt lines use a colon prefix not handled by the unchanged official parser; DSH run.json artifact mirror claims do not match the recovered archive, while workspace outputs exist with matching recorded hashes.
- [x] Update the existing allowlist, D13 terminal states, work-items and records panel with unique run IDs, actual submission counts, score references and evidence caveats.

## 2026-12-19 Mac GUI black-box CE-STATE execution
- [x] Update the Mac GUI exploratory S4 contract in SOP, coordinator/launch Skills and this OpenSpec: independent product gates; treat sidebar history visibility and unavailable internal request/trace/server-model/token fields as evidence gaps, not standalone blockers; preserve clean-session, frozen-input, no-private-material, applicable canary, visible interaction/artifact recovery, authorization, and D13 requirements.
- [x] Minimize each product's applicable canary to one synthetic file-generation/export interaction; observe frozen multi-turn continuity in the actual authorized arm rather than spending extra model calls on duplicate multi-turn canaries.
- [x] Transfer the versioned Computer Use card without overwriting the existing CE-STATE package; remotely verify its hash and the already-transferred frozen package hashes (card `e95f9ec7…c7ce6d50`; frozen package 18/18 locally and remotely).
- [ ] Complete product-specific supported-UI canary and artifact-recovery checks, returning one compact eligibility report; do not submit frozen task messages until the management D13 batch response is received.
- [x] Receive and reconcile the 2026-12-20 Mac v3 return: Computer Use was unavailable, no product UI/canary/task was executed, candidate submissions and D13 IDs remain zero; verify both 4-entry returned manifests and the 18-entry frozen input manifest; record the S4 state as `not_executed` due to an external tool blocker.
- [x] For WorkBuddy, recheck current authorization and D13, reserve each of the two distinct authorized condition identities once, and record authoritative run IDs; do not start either product arm before handoff.
- [ ] Execute the two reserved WorkBuddy arms once, recover and hash artifacts, score, attribute, and sync. Continue each other Mac product independently only after its own S4 passes.
- [x] Recover WorkBuddy's explicitly reported synthetic canary file through read-only project SSH: source size/hash/content verified, exact-path SCP to a new management evidence directory, and source/copy SHA-256 matched; no other WorkBuddy paths were listed or read.
- [x] Confirm WorkBuddy GUI S4: blank task composer, full canary message verified by paste/readback and actual sent message, `PRECHECK-OK`, and product artifact recovered. Leave Doubao and Yuanbao independently blocked.
- [x] Reserve unique D13 v2 identities for the two authorized WorkBuddy CE-STATE arms only after S4; leave both claims `reserved`, with product not started, and prepare the exact Computer Use handoff.
- [x] Add GUI input-integrity checks (freeze exact text/hash, paste, pre-send readback, post-send bubble verification) and explicitly separate Computer Use product execution from exact-path management SSH/SCP recovery.
- [x] Audit WorkBuddy CE-STATE raw results and classify the actual `turns.json` reads as future-instruction exposure/protocol deviation; preserve final-artifact scores separately and keep intermediate state unknown.
- [x] Reconcile existing Codex/DSH CE-STATE, Codex CE-GOAL, V1, E7 and L6 run records for future-turn file visibility/read evidence; record the L6 read-only mount as accessible with no matching tool-read event observed in its stored session trace.
- [x] Extend the shared execution contract with exact product-visible file inventory/hash and forbidden future-instruction path checks; preserve compatibility for contracts without the field.
- [x] Freeze independent Mac v2 staged product-only payloads for the six CE-STATE arms; each product directory contains prompt/request only and all turns.json copies remain in the control tree. Verify all 12 payload hashes and keep v2 execution unauthorized.
- [ ] Obtain Doubao/Yuanbao product-specific S4 and version-specific authorization/D13 identities before any v2 arm execution; do not reuse consumed WorkBuddy v1 identities.
