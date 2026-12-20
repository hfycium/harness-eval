import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attempt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(attempt, '../../..');
const oldRoot = path.join(repo, 'runs/isolated/common-agent-goal-revision-20261216-01');
const readJson = async file => JSON.parse(await readFile(file, 'utf8'));
const writeJson = async (file, value) => writeFile(file, `${JSON.stringify(value, null, 2)}\n`);
const ref = file => path.relative(repo, file).replaceAll('\\', '/');
const analysisPath = path.join(attempt, 'results/analysis-attempt03.json');
const analysis = await readJson(analysisPath);

const lifecycle = await readJson(path.join(oldRoot, 'lifecycle.json'));
lifecycle.run_id = 'common-agent-goal-revision-20261216-02';
lifecycle.scope = 'CE-GOAL-REVISION-001 exploratory: original DSH control/target preserved; one corrected Codex control and one Codex target-revision executed under W1-GOAL-REVISION-CODEX-RECOVERY-02. All four current arms scored 10/10 mechanism-only. Six Mac packages remain hash-verified with submitted_tasks=0 and no Mac task authorization. Formal admission remains false.';
lifecycle.gates.S4_endpoint_preflight = {
  status: 'completed_with_separate_mac_gate_pending', owner: 'Worker1',
  next_action: 'Workstation Codex/DSH S4 passed; Mac remains package-ready only. Each Mac product/arm still needs a separate written run scope and fresh-session Computer Use boundary/canary gate.',
  evidence_paths: [
    ref(path.join(attempt, 'results/s4-preflight.json')),
    ref(path.join(attempt, 'runner-version-credential-fix/TRANSFER-MANIFEST.json')),
    ...['control', 'target-revision'].map(arm => ref(path.join(attempt, `results/workstation-return/codex/${arm}/${analysis.observations[arm].run_id}/run.json`))),
    ...['control', 'target-revision'].map(arm => ref(path.join(oldRoot, `results/workstation-return/dsh/${arm}/run.json`))),
    ref(path.join(attempt, 'docs/MAC-COMPUTER-USE-PROMPT-20261216.md'))
  ]
};
lifecycle.gates.S5_single_product_pilot = {
  status: 'completed_exploratory', owner: 'Worker1',
  next_action: 'No additional product runs authorized. Preserve the pair as one observation per arm; formal admission remains pending.',
  evidence_paths: [ref(analysisPath), ...['control','target-revision'].map(arm => ref(path.join(attempt, `results/workstation-return/codex/${arm}/${analysis.observations[arm].run_id}/score.json`)))]
};
lifecycle.gates.S6_exploratory_comparison = {
  status: 'completed_exploratory_single_pair', owner: 'Worker1',
  next_action: 'Primary conversation review; do not infer stability or broad product ranking from one pair.',
  evidence_paths: [ref(analysisPath), ref(path.join(oldRoot, 'results/analysis.json'))]
};
lifecycle.gates.S9_scoring_review = {
  status: 'scored_pending_primary_acceptance', owner: 'Worker1',
  next_action: 'Primary conversation to review the exploratory result; any Mac extension or formal admission requires separate authorization.',
  evidence_paths: [ref(analysisPath), ...['control','target-revision'].map(arm => ref(path.join(attempt, `results/workstation-return/codex/${arm}/${analysis.observations[arm].run_id}/score.json`))), ...['control','target-revision'].map(arm => ref(path.join(oldRoot, `results/workstation-return/dsh/${arm}/mechanism-score.json`)))]
};

const record = lifecycle.result_record;
record.run_ref = 'CE-GOAL-REVISION-001 exploratory attempt02: Codex control/target-revision each 10/10; DSH control/target-revision each 10/10. One pair per product. Mac transfer-only; submitted_tasks=0.';
record.official_score = {
  status: 'not_applicable', score: null, raw_score: null, max_score: null,
  evaluator_revision: null, evaluator_sha256: null, coverage: null,
  evidence_paths: [ref(analysisPath)],
  unknowns: ['This synthetic custom mechanism experiment has no official benchmark score.']
};
record.mechanism_score = {
  status: 'scored', score: null, raw_score: null, max_score: 10,
  rubric_version: 'ce-goal-revision-scorer-v1.1.0',
  coverage: '4/4 arms scored; one control/target pair each for Codex and DSH; 10/10 in every arm',
  dimensions: Object.entries(analysis.observations).map(([key, item]) => ({ id: key, score: item.mechanism_score, max_score: item.mechanism_max, run_id: item.run_id, status: item.score_status })),
  evidence_paths: [ref(analysisPath)],
  unknowns: ['No stability estimate from one pair per product.']
};
record.efficiency_stability = {
  status: 'elapsed_observed_token_accounting_partial_stability_unknown',
  elapsed_ms: Object.fromEntries(Object.entries(analysis.observations).map(([key, item]) => [key, item.duration_ms])),
  retry_count: 0,
  token_count: null,
  token_observations: {
    codex_control_turn_reported: analysis.observations.control.cli_reported_turn_usage_sum,
    codex_target_revision_turn_reported: analysis.observations['target-revision'].cli_reported_turn_usage_sum,
    dsh_control_partial: analysis.observations.dsh_control.token_usage_reported,
    dsh_target_revision_partial: analysis.observations['dsh_target-revision'].token_usage_reported
  },
  attempt_count: { codex_control: 1, codex_target_revision: 1, dsh_control: 1, dsh_target_revision: 1 },
  prelaunch_attempts_with_zero_model_calls: 2,
  consistency: { dsh_artifact_sha256_equal: true, codex_final_content_equal_after_line_ending_normalization: analysis.paired_interpretation.artifact_content.codex_control_matches_target_after_newline_normalization, codex_pair_complete: true, one_pair_per_product_only: true },
  evidence_paths: [ref(analysisPath)],
  unknowns: ['Whole-conversation cross-product token usage is unknown/not comparable; CLI counters are not independently server-billed totals.', 'Stability is unknown from one repeat per arm.']
};
record.anomaly_attribution = {
  status: 'successful_pair_scored_with_client_metadata_warning_and_resolved_prelaunch_faults',
  layer: 'Codex runner compatibility and credential loading were infrastructure issues; successful product runs completed and delivered valid artifacts. DSH has no observed output anomaly.',
  earliest_deviation: 'The initial Codex resume invocation omitted the previously verified L6 sandbox-bypass mode and bwrap could not create a namespace. A later prelaunch attempt used an incompatible Windows DPAPI loader; it stopped before container/model call. The corrected rootless runner and protected-file loader passed S4.',
  evidence_grade: 'direct logs, reconciled dispatch states, SHA-verified artifacts, and deterministic scoring',
  competing_explanations: ['Codex client metadata table did not recognize the requested DeepSeek model ID; actual server-side model identity is unknown.'],
  evidence_paths: [ref(analysisPath), ref(path.join(attempt, 'results/control-attempt02-prelaunch-block-v2.json')), ref(path.join(attempt, 'results/target-attempt02-not-started.json'))],
  unknowns: ['The per-turn metadata fallback warning does not establish that the API model changed.', 'Server-side model identity is unknown for both products.']
};
await writeJson(path.join(attempt, 'lifecycle.json'), lifecycle);

const queuePath = path.join(repo, 'runs/review/work-items/worker1-maintenance-queue-20261215.json');
const queue = await readJson(queuePath);
const queueItem = queue.items.find(item => item.task_id === 'W1-COMMON-STATE-PILOT-01');
queueItem.current_status = 'completed_pending_primary_acceptance; all Codex and DSH arms scored 10/10; Mac packages ready but unauthorized';
queueItem.completed_actions = [
  ...queueItem.completed_actions.filter(item => !item.includes('Codex control once; final deliverable missing')),
  'Preserved the original Codex bwrap failure as an infrastructure anomaly; corrected resumed turns to use the previously verified L6 sandbox mode inside the unchanged rootless container/internal-network boundary',
  'Passed a synthetic-only zero-model S4 preflight for Codex exec/resume and verified the protected workstation credential loader without revealing its value',
  'Executed exactly one authorized corrected Codex control and one target-revision product run; collected artifacts and scored both 10/10 using scorer v1.1',
  'Compared Codex and DSH: all four arm scores 10/10, same six final records, target obsolete Open condition absent; server model identity and cross-product total token usage remain unknown',
  'Verified six Mac package manifests and 30/30 payload hashes; wrote copy-ready Mac Computer Use prompt; submitted_tasks remains 0'
];
queueItem.remaining_actions = [
  'Primary conversation acceptance of exploratory results; no formal admission is implied',
  'Mac runs require separate written authorization for each product/arm and the fresh-session boundary/canary gate; all six current rows remain run_authorized=false'
];
queueItem.blocker = 'No Codex/DSH blocker remains for the scoped pair. Mac execution is outside current authorization and each product access boundary must be verified in a future Computer Use session. Actual server-side model identity and comparable total token usage remain unknown.';
queueItem.evidence_paths = [
  ref(analysisPath), ref(path.join(attempt, 'lifecycle.json')),
  ref(path.join(attempt, 'run-authorization-attempt03.json')),
  ref(path.join(attempt, 'results/s4-preflight.json')),
  ref(path.join(attempt, 'docs/MAC-COMPUTER-USE-PROMPT-20261216.md')),
  ref(path.join(oldRoot, 'run-allowlist.json')),
  'openspec/changes/common-agent-goal-revision-experiment/',
  'runs/review/work-items/W1-GOAL-REVISION-CODEX-RECOVERY-02.md'
];
queueItem.next_owner = 'Primary conversation for acceptance; Mac operator only after separate exact-scope authorization';
await writeJson(queuePath, queue);

const handoff = `# W1-GOAL-REVISION-CODEX-RECOVERY-02\n\n- **Status:** Corrected Codex paired run complete; DSH pair preserved; all four current mechanism scores are 10/10. Primary acceptance pending; formal admission remains false.\n- **Codex control:** \`${analysis.observations.control.run_id}\`; 10/10; ${analysis.observations.control.duration_ms} ms; three turns in one native session.\n- **Codex target-revision:** \`${analysis.observations['target-revision'].run_id}\`; 10/10; ${analysis.observations['target-revision'].duration_ms} ms; three turns in one native session.\n- **DSH:** Existing control/target pair remains 10/10 each; no rerun.\n- **Result:** Same input hash and final six-record contract. Target diagnostic found no obsolete status=Open. No product failure was observed in the corrected Codex pair.\n- **Model caveat:** Both Codex runs logged client metadata fallback warnings; the requested model remained DeepSeek V4.1 Flash, High. Server-side model identity and any actual API model substitution remain unknown. Token totals are not comparable across products.\n- **Mac:** Six packages and 30/30 payload hashes verified. All Mac rows remain unauthorized; no UI opened and \`submitted_tasks=0\`. Full copy-ready prompt: \`${ref(path.join(attempt, 'docs/MAC-COMPUTER-USE-PROMPT-20261216.md'))}\`.\n- **Prior prelaunch records:** attempt02 Codex credential-loader block and reserved-only target are reconciled with zero model calls; the earlier bwrap run remains preserved as a delivery error.\n- **Evidence:** \`${ref(analysisPath)}\`, \`${ref(path.join(attempt, 'lifecycle.json'))}\`, \`${ref(path.join(attempt, 'results/s4-preflight.json'))}\`, \`${ref(path.join(attempt, 'run-authorization-attempt03.json'))}\`.\n`;
await writeFile(path.join(repo, 'runs/review/work-items/W1-GOAL-REVISION-CODEX-RECOVERY-02.md'), handoff);

const priorWorkItem = path.join(repo, 'runs/review/work-items/W1-COMMON-STATE-PILOT-01.md');
const priorText = await readFile(priorWorkItem, 'utf8');
const updatedText = priorText.replace(/^- \*\*Status:\*\*.*$/m, '- **Status:** Codex and DSH exploratory pairs complete and scored (four arms, all 10/10); Mac package handoff is prepared but six runs remain unauthorized; primary acceptance pending.')
  .replace(/^- \*\*Completed:\*\*.*$/m, '- **Completed:** 27 calibration cases and 16 scorer tests remain recorded from S0-S3. DSH control/target scored 10/10 each. Under the later Codex recovery authorization, corrected Codex control and target-revision each completed once and scored 10/10. Six Mac packages were hash-verified; no Mac task was submitted.')
  .replace(/^- \*\*Remaining:\*\*.*$/m, '- **Remaining:** Primary conversation acceptance. Mac execution requires separate written authorization per product/arm and a fresh-session boundary/canary gate. Formal admission remains false.')
  .replace(/^- \*\*Blockers:\*\*.*$/m, '- **Blockers:** No blocker remains for the scoped Workstation Codex/DSH pair. Mac execution remains unauthorized; server-side model identity and comparable token totals are unknown.')
  .replace(/^- \*\*Evidence:\*\*/m, '- **Latest evidence:** `runs/isolated/common-agent-goal-revision-20261216-02/results/analysis-attempt03.json`; `runs/isolated/common-agent-goal-revision-20261216-02/lifecycle.json`; `runs/isolated/common-agent-goal-revision-20261216-02/docs/MAC-COMPUTER-USE-PROMPT-20261216.md`.\n- **Historical evidence:**');
await writeFile(priorWorkItem, updatedText);

const coordinationPath = path.join(repo, 'docs/评测协调状态.md');
let coordination = await readFile(coordinationPath, 'utf8');
const latest = '共同目标变更工程实验 `CE-GOAL-REVISION-001` 的最新探索性状态：Workstation Codex control/target-revision 已在 rootless/internal-network 边界内完成各一次，DSH 原有配对不重跑；四个 arm 均为机制分 10/10。原 Codex bwrap 交付异常和一次凭据加载预启动阻塞均保留为基础设施记录，不视为内容失败；成功 Codex 输出均已回收评分。模型客户端出现 metadata fallback 提示，但实际服务端模型身份与跨产品可比 token 总量仍为 unknown。Mac 六包 30/30 SHA 校验通过，当前授权仍仅覆盖 Codex，Mac `submitted_tasks=0`，六个产品/arm 均需单独书面授权并通过新会话边界/canary 门禁。实验仍是探索性，官方分不适用、未正式准入，等待主对话验收。证据见 [attempt03 分析](../runs/isolated/common-agent-goal-revision-20261216-02/results/analysis-attempt03.json)、[attempt02 生命周期](../runs/isolated/common-agent-goal-revision-20261216-02/lifecycle.json) 和 [Mac Computer Use 提示词](../runs/isolated/common-agent-goal-revision-20261216-02/docs/MAC-COMPUTER-USE-PROMPT-20261216.md)。';
const lines = coordination.split(/\r?\n/);
const index = lines.findIndex(line => line.startsWith('共同目标变更工程实验'));
if (index < 0) lines.push(latest); else lines[index] = latest;
await writeFile(coordinationPath, `${lines.join('\n').replace(/\n+$/, '')}\n`);

console.log(JSON.stringify({ lifecycle: ref(path.join(attempt, 'lifecycle.json')), queue_item: queueItem.task_id, handoff: ref(path.join(repo, 'runs/review/work-items/W1-GOAL-REVISION-CODEX-RECOVERY-02.md')), coordination_updated: true }, null, 2));
