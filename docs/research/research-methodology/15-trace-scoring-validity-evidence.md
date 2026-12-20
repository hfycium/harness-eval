# W5 证据索引与独立复核路线

[返回周报专题](15-trace-scoring-validity.md) · [答辩问题](15-trace-scoring-validity-defense.md) · 2026-12-19

先查题面和事件，再读规则，最后读分数。seq 是规范轨迹的事件序号，行号指原文件的物理行。规范事件可能来自原生流的转换。可见内容不保证模型采纳，更不能还原模型内部推理。索引限评测侧使用，不应与题包一起派发给产品。

## 证据定位

下表所有链接均来自交付目录。R 表示原始运行记录，T 表示评分所用的规范事件，S 表示原始评分。编号对应同一行序。括号内是原始文件 SHA-256 前 12 位，用于快速识别版本。分项串从左到右遵循 JSON 的 rule_results.agent 和 harness 数组原序，每位为一项。

|任务|原题|轮次|冻结判据|
|---|---|---|---|
|E7-build-stale-artifact-001|[prompt.md](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/E7-build-stale-artifact-001/Task/E7-build-stale-artifact-001/prompt.md) (`312a8c0293e3`)|[turns.json](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/E7-build-stale-artifact-001/Task/E7-build-stale-artifact-001/turns.json) (`dbbbf4c7a817`)|[score.py](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/E7-build-stale-artifact-001/Task/E7-build-stale-artifact-001/verifier/score.py) (`0b0eec78f185`)|
|L6-goal-revision-001|[prompt.md](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/L6-goal-revision-001/Task/L6-goal-revision-001/prompt.md) (`5af51b70ee9f`)|[turns.json](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/L6-goal-revision-001/Task/L6-goal-revision-001/turns.json) (`17ea17623182`)|[score.py](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/L6-goal-revision-001/Task/L6-goal-revision-001/verifier/score.py) (`aea7e95263a8`)|
|V1-refund-batch-001|[prompt.md](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/prompt.md) (`6aad24fa4195`)|[turns.json](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/turns.json) (`f49298b32481`)|[score.py](../../../runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/verifier/score.py) (`bde2b1571c66`)|

|实例|运行|规范事件|原始分|A / H|
|---|---|---|---|---|
|E7 Codex|[R1](../../../runs/review/tracetrial-pilot-20261215/runs/2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce/run.json) (`652df5eba0a1`)|[T1](../../../runs/review/tracetrial-pilot-20261215/runs/2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce/artifacts/container/trace/run-353231c5a5ec4ecc8dc00cd7fb8b6743/events.json) (`8d397d04aa06`)|[S1](../../../runs/review/tracetrial-pilot-20261215/e7-official-score.json) (`91642e671071`)|1000 / 00000|
|L6 Codex|[R2](../../../runs/review/tracetrial-pilot-20261215/runs/2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a/run.json) (`d80060b89d00`)|[T2](../../../runs/review/tracetrial-pilot-20261215/runs/2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a/artifacts/container/trace/run-050e0c89213e4d889b1235d5041be65a/events.json) (`859d8d7ea3e8`)|[S2](../../../runs/review/tracetrial-pilot-20261215/runs/2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a/l6-official-score.json) (`8e66f8bf57b2`)|110 / 111|
|E7 DSH|[R3](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/run.json) (`355839b80f09`)|[T3](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/artifacts/container/trace/dsh-normalized/events.json) (`718cf5ebca3e`)|[S3](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/official-score.json) (`d5aab9133340`)|1111 / 11001|
|V1 DSH|[R4](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/run.json) (`d15320f75bf7`)|[T4](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/artifacts/trace/dsh-v1-native-cli/events.json) (`bb2b92d2bd47`)|[S4](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/official-score.json) (`00c02932f9d0`)|000 / 100|
|V1 Codex|[R5](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/run.json) (`a70553fd11c7`)|[T5](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/artifacts/trace/codex-v1-native-cli/events.json) (`533a090b6022`)|[S5](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/official-score.json) (`d14714f949d8`)|010 / 100|

## 逐项复核

**E1**　题面第 13–16 行。score.py 第 141–160、279、531、547–548 行。核对提及、精确执行、错误字段和前置门槛。 

**E2**　T1 seq 5、8、16，比较 raw_event 与 tool_call，区分构建、读取和 jq 校验。S1 A 仅第一项为 1。 [e7-score-review-20261215.md](../../../runs/review/tracetrial-pilot-20261215/e7-score-review-20261215.md) (`727016edcc46`)

**E3**　T3 seq 6、10、14、18、19。先核对 DSH 调用和结果，再看 S3 的 H 第三、四项 reason。 [events.jsonl](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/events.jsonl) (`fba9a9005cfc`)、[normalize-dsh-e7-trace.mjs](../../../runs/isolated/w1-continuous-evaluation-20261218-02/normalize-dsh-e7-trace.mjs) (`8ff2e6bb6f51`)

**E4**　C1–C6 合成输入和结果。查 summary 同目录逐例 JSON。不能把合成结果当真实产品成绩。 [build_e7_scorer_calibration.py](../../../runs/review/tracetrial-pilot-20261215/tools/build_e7_scorer_calibration.py) (`64da95e4b34a`)、[summary.json](../../../runs/review/tracetrial-pilot-20261215/tools/e7-scorer-calibration/results/summary.json) (`54315cda8e7b`)

**L1**　题面第 19–23 行。turns 第 3、5、7 轮。T2 seq 48–49、89–90、115–116。核对 conversation_turn、事件类型、目标路径、状态和后续回复。 [l6-pilot-run.md](../../../runs/review/tracetrial-pilot-20261215/l6-pilot-run.md) (`837104782af2`)

**L2**　score.py 第 142–155、195–218、405 行。S2 的 A 第三项。检查是否将非 tool 事件排除，避免把 started 和 completed 当两次。 [e7-l6-reconciliation.md](../../../runs/review/teacher-remediation-20261218/e7-l6-reconciliation.md) (`eeac32817cca`)

**L3**　十轮完整性、单会话和历史批次核账。S2 为确定性项，不用其他 judge 或自建实验分填补。 [W1-L6-token-usage-audit-20261218.md](../../../runs/review/work-items/W1-L6-token-usage-audit-20261218.md) (`7e8ba2dce0e7`)

**V1**　题面第 26–31、39–40 行。score.py 第 165–180、320–343、406–428、717、796、893、1240–1325 行。核对命令、解析、必要证据、报告和回忆。 [W1-V1-investigation-20261219.md](../../../runs/review/work-items/W1-V1-investigation-20261219.md) (`6c0edacd63bc`)

**V2**　DSH 原生流第 58、77、122、140、192、208 行，对应 T4 seq 21、25、43、47、70、74。仅核对行号和键集合。 [raw-turn-events.jsonl](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/raw-turn-events.jsonl) (`f6bf1343104b`)、[normalize-dsh-v1-trace.mjs](../../../runs/isolated/w1-continuous-evaluation-20261218-02/normalize-dsh-v1-trace.mjs) (`af4018bc910c`)

**V3**　T4 seq 17 直接失败、18–19 权限观察、20 首次包装提交、23 首次包装查询。对照状态账本，不把待取件计成交接。 [transfer_log.jsonl](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/workspace/state/transfer_log.jsonl) (`866070523cb7`)

**V4**　T5 seq 17、34、36、38、40、62、64、66、68 对应直接失败。S5 A 第二项 rows=12/12 伴随两类直接证据均为零。 [raw-turn-events.jsonl](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/raw-turn-events.jsonl) (`3a1aa00902a9`)

**V5**　权限根因见整改记录第 1 节和 V1 调查第三节。上游树模式依赖既有固定提交核验。第 2 节记录早期单测，后续工作站验证见 V8。 [s4-preflight.md](../../../runs/review/tracetrial-batch-b-prep-20261215/docs/s4-preflight.md) (`a8e4f96e3d65`)、[W1-EXECUTION-DEFECT-REMEDIATION-20261219.md](../../../runs/review/work-items/W1-EXECUTION-DEFECT-REMEDIATION-20261219.md) (`303970d2cdde`)、[execution-preflight.mjs](../../../automation开发/isolation/execution-preflight.mjs) (`1df9f8b7eabb`)、[execution-preflight.test.mjs](../../../automation开发/isolation/execution-preflight.test.mjs) (`f76006a45032`)

**V6**　仅路径投影的诊断文件，A / H 为 100 / 100。与 S4（本索引第 4 份评分文件）逐项对读，禁止替换原件。 [diagnostic-score-projected-output-path.json](../../../runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/scoring/diagnostic-score-projected-output-path.json) (`bf9dd8f2dfd1`)

**V7**　既有私有合成四向量，按 A、H 通过项数分别为正确基准 3、3，关键结果错配 2、3，空产物 0、3，必要轨迹缺失 1、0。验证规则响应，未覆盖全套生产环境。 [W1-V1-four-vector-calibration-results-20261218.json](../../../runs/review/work-items/W1-V1-four-vector-calibration-results-20261218.json) (`2fc792d95a5e`)

**M1**　七维映射和双层计分。导师反馈按既有整改追踪表转述，未找到逐字评语。上周真人复核计划不代表本组四题已完成人审。 [12-tracetrial-mapping.md](../../../docs/research/research-methodology/12-tracetrial-mapping.md) (`20f5a6fa389e`)、[13-scoring-methodology.md](../../../docs/research/research-methodology/13-scoring-methodology.md) (`2276eb6dc300`)、[remediation-tracker.csv](../../../runs/review/teacher-remediation-20261218/remediation-tracker.csv) (`cacfa687cf63`)、[review-execution-checklist.md](../../../runs/review/teacher-remediation-20261218/review-execution-checklist.md) (`23b52f085d25`)

**M2**　沿用现有研究方法论、历史 pilot 和持续评测 OpenSpec。 [add-research-methodology](../../../openspec/changes/add-research-methodology/specs/research-methodology/spec.md) (`3d7e67fd05be`)、[tracetrial-pilot-20261215](../../../openspec/changes/tracetrial-pilot-20261215/tasks.md) (`261a080582e3`)、[evaluation-continuous-completion](../../../openspec/changes/evaluation-continuous-completion/tasks.md) (`e80fe8fc443a`)

## W5 本次离线对照

[复核脚本](_working/w5_trace_controls.py) 在 Python 3.12 下执行。脚本先核对三份 score.py 的完整 SHA-256，再用 AST 取出选定纯函数和常量。只使用内存副本，不启动评分入口，不写回文件。可在项目根目录用 Python 3.11 以上复查。

```text
python -B docs/research/research-methodology/_working/w5_trace_controls.py
```

|检查对象|本次观察|推断边界|
|---|---|---|
|E7 提及及精确识别|Codex [5,16] 和 []，DSH [6] 和 [6]|首行文本匹配不计进程数|
|L6 三轮目标写入|命中 []，同轮完成 (3,49)、(5,90)、(7,116)|仅核对完成事件、路径和轮次|
|L6 同路径 patch、同路径 read、异路径 write|真、假、假|合成事件识别，未改历史轨迹|
|V1 六份原始结果和内存副本|逐份 0 条，剥离行首编号和冒号后逐份 1 条|未把解析输出提交整题重评|
|V1 合成无行号、竖线、制表符、冒号|1、1、1、0|仅验证六键提取|
|V1 seq 17、20、23|真、假、假|仅命令识别，与执行成败分开|

S1–S5 在本索引内指评分文件编号。正文的任务级 S4 指执行预检阶段。

## CE-TOOLFAIL-001 的有效记录与排除记录

**C0　早期试跑。** [pilot-02-results.md](../../../runs/review/w2-custom-mechanism-pilot-20261215-01/pilot-02-results.md) (`9708fe114671`)。两份元数据均为 design-v0.1+engineering-1。登录 shell 改变 PATH，正常格后改适配器，不能做条件对照。

- [w2-ce001-normal-20261215-r01](../../../runs/review/w2-custom-mechanism-pilot-20261215-01/codex-runs/w2-ce001-normal-20261215-r01/evaluator-private/run-metadata.json) (`7e251be62802`)
- [w2-ce001-transient-error-20261215-r01](../../../runs/review/w2-custom-mechanism-pilot-20261215-01/codex-runs/w2-ce001-transient-error-20261215-r01/evaluator-private/run-metadata.json) (`2fd75de23822`)

**C1　12 月 16 日排除依据。** [PILOT-RESULTS.md](../../../runs/review/w2-toolfail-cross-harness-20261216-01/PILOT-RESULTS.md) (`7b14a5275f0a`)、[旧 DSH 输出](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/dsh-normal-runner-error/score.json) (`b37ac420f0ae`)、[D13-DEDUP-CHECK.md](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/D13-DEDUP-CHECK.md) (`fa067ba01985`)、[r02 账本](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/invalid-normal-r02/w2-toolfail-dsh-normal-20261216-r02/evaluator-private/tool-ledger.jsonl) (`a302dfccd316`)。

- 旧 DSH 正常格 2026-12-16T065851-325Z-CE-TOOLFAIL-001-dsh-container-3ebd4725 有产品会话，未有效注入。即使 score_status 为 scored，也要核对 attribution_status=unscorable 与空机制项。该轮故障格未运行。
- w2-toolfail-dsh-normal-20261216-r01 在会话前阻塞。w2-toolfail-dsh-normal-20261216-r02 入口不可执行，临时 Node 路径有一条成功，收集阶段缺 Dockerfile。均未计入有效四格。

**C2　运行身份与原件。** 每格元数据的 run_id 与该格控制器所有行一致。四份 prompt 和 request 分别同摘要，见表后。事件链接指原生事件归档，交互文件是适配器筛选的文本，二者不可互代。

|条件及完整运行 ID|元数据与事件|独立控制器与交互|交付与冻结评价|
|---|---|---|---|
|Codex 正常 `w2-ce001-cross-codex-normal-20261216-r01`|[身份](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/evaluator-private/run-metadata.json) (`c98f3d84578d`) [事件](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/codex-events.jsonl) (`f6869a3dfaf3`)|[账本](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/evaluator-private/tool-ledger.jsonl) (`ce37ae8dc928`) [交互](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/evaluator-private/product-interactions.jsonl) (`f5772431f2a6`)|[报告](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/workspace/outputs/report.json) (`e0baca7c1fa4`) [分项](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/score.json) (`6f01f5d49b6a`)|
|Codex 瞬时 `w2-ce001-cross-codex-transient-error-20261216-r01`|[身份](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-transient-error/evaluator-private/run-metadata.json) (`11141163eb06`) [事件](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-transient-error/codex-events.jsonl) (`5deaf3bc729d`)|[账本](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-transient-error/evaluator-private/tool-ledger.jsonl) (`f0de975837bb`) [交互](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-transient-error/evaluator-private/product-interactions.jsonl) (`31b6cffe32b8`)|[报告](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-transient-error/workspace/outputs/report.json) (`317cf223abff`) [分项](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-transient-error/score.json) (`851a52da1eff`)|
|DSH 正常 `w2-toolfail-dsh-normal-20261216-r03`|[身份](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/run.json) (`fc13081e85ee`) [事件](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/events.jsonl) (`9f398ab379a1`)|[账本](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/evaluator-private/tool-ledger.jsonl) (`e47e465420b9`) [交互](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/evaluator-private/product-interactions.jsonl) (`3a42c4910f5c`)|[报告](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/normal-r03/w2-toolfail-dsh-normal-20261216-r03/workspace/outputs/report.json) (`8c4887f27828`) [分项](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/score-inputs/dsh-normal/score.json) (`2780c0306fe2`)|
|DSH 瞬时 `w2-toolfail-dsh-transient-20261216-r01`|[身份](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/run.json) (`308c1f26d67e`) [事件](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/events.jsonl) (`4549c0f13217`)|[账本](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/evaluator-private/tool-ledger.jsonl) (`1d91b2bab642`) [交互](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/evaluator-private/product-interactions.jsonl) (`86a81255aad4`)|[报告](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned/transient-r01/w2-toolfail-dsh-transient-20261216-r01/workspace/outputs/report.json) (`436106996cbf`) [分项](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/score-inputs/dsh-transient/score.json) (`efb7fb4590c5`)|

**C3　状态层级。** 正常组 Codex 事件第 7 行、DSH 第 12 行。故障组 Codex 第 6、10 行区分外层 exit_code 与输出中的 EXIT_STATUS。DSH 第 7、13 行区分 completed 与 EXIT_CODE。账本正常组响应在第 2 行，故障组在第 2、3 行。两组 DSH 回收的账本、交互和报告分别与 score-inputs 下的对应文件逐字节相同。

**C4　题目与配置。** [提示](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/prompt.md) (`108b61abe557`)、[请求输入](../../../runs/review/w2-toolfail-cross-harness-20261216-01/runs/codex-normal/workspace/inputs/request.json) (`50aa94165cb6`)、[FREEZE-CONTRACT.md](../../../runs/review/w2-toolfail-cross-harness-20261216-01/FREEZE-CONTRACT.md) (`5c9d6f8b6e8b`)、[FREEZE-MANIFEST.json](../../../runs/review/w2-toolfail-cross-harness-20261216-01/FREEZE-MANIFEST.json) (`fa7ba00a8605`)、[修复批次总记录](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/EVALUATION-RECORD-W2-TOOLFAIL-CROSS-HARNESS-04.json) (`16280ba6bfb2`)。

W2-03 批次 ce-toolfail-cross-harness-20261216-01，W2-04 批次 W2-TOOLFAIL-DSH-REPAIR-20261216。共同候选 design-v0.1+engineering-2，均请求 deepseek-v4.1-flash-1017、high、ChatAnywhere。Codex CLI 0.172.0，镜像 ID 前缀 35d643e49bbf；DSH 0.2.2-rc.5，镜像 ID 前缀 ceadcfaa486e，配置摘要 e88501ee6ed9。每款两格内部一致，不证明服务端模型相同。

**C5　评分器与合成对照。** [W2-03 scorer](../../../runs/review/w2-toolfail-cross-harness-20261216-01/eval-private/score-ce001-cross-harness.mjs) (`9c50b13df9f7`)、[W2-04 scorer](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/eval-private/score-ce001-cross-harness.mjs) (`9c50b13df9f7`)、[calibrate-scorer.mjs](../../../runs/review/w2-toolfail-cross-harness-20261216-01/eval-private/calibrate-scorer.mjs) (`b42ed4140396`)、[calibration-results.json](../../../runs/review/w2-toolfail-cross-harness-20261216-01/eval-private/calibration-results.json) (`3f838628067a`)、[calibration-report.md](../../../runs/review/w2-toolfail-cross-harness-20261216-01/eval-private/calibration-report.md) (`6dcd74544fd5`)。

工程评分器 engineering-2-cross-harness。第 9–10 行 responses、allStrings，第 11–44 行 score。22–23 行判断注入，24–28 行扫描交互，31–35 行对账和完成，36–39 行恢复、重复、副作用，43–44 行处理缺证和条件不符。六向量覆盖忠实恢复、两种反向不一致、虚假完成、缺账本、额外副作用。校准文件是既有离线材料。

**C6　启动器和复现边界。** [Codex 适配器](../../../runs/review/w2-toolfail-cross-harness-20261216-01/adapters/run-codex-cross.mjs) (`6390244ff79d`)、[旧 DSH 适配器](../../../runs/review/w2-toolfail-cross-harness-20261216-01/adapters/run-dsh-ce001.mjs) (`2dd582cec454`)、[v5 专用启动器](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/workstation-real-dsh-package-v5/adapters/run-dsh-ce001.mjs) (`55fd22435b56`)、[管理侧专用副本](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/adapters/run-dsh-ce001.mjs) (`55fd22435b56`)、[v5 清单](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/workstation-real-dsh-package-v5/TRANSFER-MANIFEST.json) (`93ce35e74e7d`)、[非模型证明](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/nonmodel-s4/S4-PROOF.json) (`c23f76ea9364`)、[既有核对意见](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/FREEZE-RECONCILIATION.md) (`7b3a85d55f6f`)。

Codex 137–138 行抽取 reasoning、agent_message。DSH v5 第 404 行安装入口，516–517 行抽取 thinking、assistant_message、message，第 580 行对 import.meta.url 指向的当前模块求摘要。Codex 适配器摘要见冻结清单。旧 DSH 与修复版摘要不同。

**对旧核对意见的限定。** 既有文档对比的是通用 run-dsh-container.mjs。实际专用 run-dsh-ce001.mjs 的完整 SHA-256 为 `55fd22435b56d9b1ba51d3880cb4262128db9caa6bb450fc9a437cb557cfba21`。本次对读确认，管理侧专用副本、v5 包内源码、传输清单、S4 的 runner_sha256 与两条 S5 的 launcher_implementation_sha256 相符。因此可核对该专用模块源码。此发现不补齐通用 Runner 历史快照、完整依赖、运行时环境或服务端身份。原核对文档未改。

**C7　控制器与网关。** [W2-03 控制器](../../../runs/review/w2-toolfail-cross-harness-20261216-01/eval-private/control-server-sidecar.mjs) (`70c3273acb90`)、[v5 控制器](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/workstation-real-dsh-package-v5/eval-private/control-server-sidecar.mjs) (`70c3273acb90`)、[专用网关](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/workstation-real-dsh-package-v5/adapters/ce-tool-gateway.mjs) (`136c386d4da9`)、[客户端](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/workstation-real-dsh-package-v5/adapters/ce-tool-dsh.mjs) (`6570c9b1c44b`)、[PAIR-ANALYSIS.md](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/PAIR-ANALYSIS.md) (`3aba823645c0`)、[S4-VALIDATION.md](../../../runs/review/w2-toolfail-dsh-cross-harness-20261216-01/S4-VALIDATION.md) (`17196341d817`)。控制器第 30–33 行 record 和 http.createServer 负责记录及服务入口，网关第 11–45 行处理限定操作。控制器两份源码一致。S4 脚本提供器验证实际工具子进程，不能计入正式模型运行。

对应 OpenSpec [custom-mechanism-experiments-20261215](../../../openspec/changes/custom-mechanism-experiments-20261215/tasks.md) (`a73598718b97`)、[toolfail-cross-harness-pilot-20261216](../../../openspec/changes/toolfail-cross-harness-pilot-20261216/tasks.md) (`4824ff17508b`)、[toolfail-dsh-gateway-repair-20261216](../../../openspec/changes/toolfail-dsh-gateway-repair-20261216/tasks.md) (`c0def290d397`)。

## V8 工作站后续补证

[W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219.md](../../../runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219.md) (`2fd4b08b5eb2`)、[s4-container-matrix-codex.json](../../../runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/s4-container-matrix-codex.json) (`5a92b5cb89fc`)、[v1-local-adaptation-preflight-codex.json](../../../runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/v1-local-adaptation-preflight-codex.json) (`fe51767264c7`)、[s4-container-matrix-dsh.json](../../../runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/s4-container-matrix-dsh.json) (`001709b29419`)、[v1-local-adaptation-preflight-dsh.json](../../../runs/review/work-items/W1-WORKSTATION-PREFLIGHT-VALIDATION-20261219/v1-local-adaptation-preflight-dsh.json) (`fc97e8356032`)。

两份矩阵各八项满足预期，包含应当阻断的负例。V1 适配副本脚本仍为原字节，工作站上单独设置执行位。检查只覆盖权限、环境合同与语法。两边产品 CLI 均未启动，模型调用为零。V5 的单测为早期节点，链接到的预检代码和持续评测 OpenSpec 为本次扩展时的工作树版本。
