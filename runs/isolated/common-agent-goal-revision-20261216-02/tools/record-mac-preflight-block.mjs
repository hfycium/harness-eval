import { readFileSync, writeFileSync, appendFileSync } from 'node:fs';

const root = new URL('../../../../', import.meta.url);
const readJson = rel => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const writeJson = (rel, value) => writeFileSync(new URL(rel, root), `${JSON.stringify(value, null, 2)}\n`);
const reportRef = 'runs/isolated/common-agent-goal-revision-20261216-02/results/mac-preflight-incoming/attempt01/status.md';
const reconciliationRef = 'runs/isolated/common-agent-goal-revision-20261216-02/results/mac-d13-not-started-reconciliation.json';
const reportSha = '209eee6524492b8fc200918ce3c1cb49e6cf814513ad9eda6d7e3da98de8ef5a';
const reconciled = readJson(reconciliationRef);
if (reconciled.evidence_sha256 !== reportSha || !reconciled.all_six_reconciled_not_started) throw new Error('D13 reconciliation evidence is incomplete or mismatched; refusing to update operational records.');

const allowlistPath = 'runs/isolated/common-agent-goal-revision-20261216-02/mac-run-allowlist-current.json';
const allowlist = readJson(allowlistPath);
allowlist.decision_status = 'preflight_blocked_before_ui_no_reuse_pending_admission_cards_and_canary';
allowlist.authorization_rule = 'The one-shot exploratory authorization was consumed as a stopped attempt: all six arms halted before product UI because product-specific admission cards and exact synthetic canary instructions were absent. No product tasks were submitted. D13 is reconciled not_started for all six; do not reuse these run IDs or retry under this authorization. A future attempt requires the missing product cards/canary instructions, fresh explicit run authorization, and new D13 identities linked to the terminal prior attempts. Formal admission/ranking remain false.';
allowlist.preflight_block = {
  observed_at: '2026-12-16',
  status: 'blocked_before_ui_missing_product_admission_cards_and_exact_canary_instructions',
  evidence_ref: reportRef,
  evidence_sha256: reportSha,
  d13_reconciliation_ref: reconciliationRef,
  submitted_tasks: 0,
  completed_tasks: 0,
  retry_count: 0,
  product_status: 'unknown; no product UI opened, no canary executed, no inputs attached, no prompt submitted; no product failure inferred'
};
for (const arm of allowlist.arms) {
  arm.run_authorized = false;
  arm.status = 'blocked_before_ui_no_reuse_under_current_authorization';
  arm.d13_dispatch_status = 'unique_reserved_historical_claim';
  arm.d13_execution_state = 'not_started';
  arm.block_evidence_ref = reportRef;
  arm.block_evidence_sha256 = reportSha;
  arm.retry_policy = 'closed; do not reuse this run_id or repeat under the current one-shot authorization';
}
writeJson(allowlistPath, allowlist);

const lifecyclePath = 'runs/isolated/common-agent-goal-revision-20261216-02/lifecycle.json';
const lifecycle = readJson(lifecyclePath);
lifecycle.scope = 'CE-GOAL-REVISION-001 exploratory: original DSH control/target preserved; one corrected Codex control and target-revision executed under W1-GOAL-REVISION-CODEX-RECOVERY-02. All four workstation arms scored 10/10 mechanism-only. Six Mac arms were authorized but stopped before product UI because product-specific admission cards and exact canary instructions were absent; no Mac task was submitted or scored. Their D13 execution state is reconciled not_started; the one-shot authorization cannot be reused. Formal admission/ranking remain false.';
lifecycle.mac_authorization = {
  ...lifecycle.mac_authorization,
  status: 'blocked_preflight_before_ui_no_reuse',
  allowlist_ref: allowlistPath,
  d13_reconciliation_ref: reconciliationRef,
  preflight_report_ref: reportRef,
  preflight_report_sha256: reportSha,
  arms: 6,
  run_authorized: false,
  max_runs_per_arm: 1,
  d13_state: 'not_started_terminal_for_current_run_ids',
  formal_admission_approved: false,
  formal_ranking_approved: false,
  submitted_tasks: 0,
  completed_tasks: 0,
  next_action: 'Provide current product-specific admission cards and exact synthetic canary instructions. If another attempt is desired, obtain fresh explicit exploratory authorization and create new D13 identities linked to these terminal not_started attempts. Do not reuse the current six run IDs.'
};
writeJson(lifecyclePath, lifecycle);

const addendumPath = 'runs/isolated/common-agent-goal-revision-20261216-02/lifecycle-mac-authorization-addendum.json';
const addendum = readJson(addendumPath);
addendum.mac_state = 'blocked_preflight_before_ui_no_reuse';
addendum.submitted_tasks = 0;
addendum.completed_tasks = 0;
addendum.preflight_report_ref = reportRef;
addendum.preflight_report_sha256 = reportSha;
addendum.d13_reconciliation_ref = reconciliationRef;
addendum.next_action = 'Supply current WorkBuddy, Doubao Work, and Yuanbao admission cards with exact synthetic canary instructions. Any further attempt requires fresh explicit authorization and new D13 run identities; current one-shot run IDs are terminal not_started and cannot be reused.';
addendum.gates.per_arm_run_authorization.status = 'historical_authorization_stopped_no_reuse';
addendum.gates.per_arm_run_authorization.next_action = 'No launch under current authorization; see stop-and-hold record and obtain fresh authorization only after missing admission cards/canary instructions are available.';
addendum.gates.D13_dispatch_identity.status = 'terminal_not_started_6_of_6';
addendum.gates.D13_dispatch_identity.evidence = reconciliationRef;
addendum.gates.D13_dispatch_identity.next_action = 'Do not reuse these run IDs; a future authorized attempt must have new D13 identities linked to these terminal attempts.';
addendum.gates.fresh_session_boundary_and_canary.status = 'not_attempted_missing_admission_cards_and_canary_instructions';
addendum.gates.fresh_session_boundary_and_canary.next_action = 'No UI was opened and no canary was attempted. Missing product-specific cards and exact authorized synthetic canary instructions are required before a newly authorized attempt.';
addendum.gates.authorization_material_sync.status = 'verified_historical_handoff_now_superseded_by_stop';
addendum.gates.authorization_material_sync.next_action = 'Mac operator must follow the synced STOP-AND-HOLD notice; old execution prompt is not actionable.';
writeJson(addendumPath, addendum);

const queuePath = 'runs/review/work-items/worker1-maintenance-queue-20261215.json';
const queue = readJson(queuePath);
const item = queue.items.find(row => row.task_id === 'W1-MAC-GOAL-REVISION-AUTH-01');
if (!item) throw new Error('Mac authorization work-item missing from queue.');
item['当前状态'] = 'blocked_preflight_before_ui_no_reuse; 6/6 D13 identities terminal not_started; no product UI/canary/input/prompt/task; submitted_tasks=0; no score or product failure inferred';
item['已完成动作'] += '；回收并哈希核验Mac preflight report；将六个无product_starting事件的唯一预约在D13账本中对账为not_started；当前allowlist六行run_authorized=false并标记本次授权不可复用';
item['剩余动作'] = '补齐WorkBuddy、Doubao Work、Yuanbao三款产品当前admission card及精确合成canary指令；若需再次运行，取得新的明确探索性授权并为每臂创建关联既有terminal attempt的新D13身份；之后由Mac操作者执行，Worker1回收评分和同步';
item['阻塞原因'] = 'Mac操作卡要求的三款产品admission card与指定canary指令均未找到；本次停止发生在打开产品UI之前。当前六个one-shot run ID已终态not_started，不可复用。';
item['验收标准'] = '只在新授权及新D13身份存在后启动；每臂门禁和提交严格遵守新身份；未观测字段保持unknown；当前批无运行、无评分、正式准入和排名为false';
item['证据路径'].push(reportRef, reconciliationRef, allowlistPath);
item['下一步负责人'] = '主对话/准入卡负责人提供三款产品卡与canary指令；如批准新attempt则Mac操作者执行；Worker1负责新attempt回收评分与面板同步';
writeJson(queuePath, queue);

const workItemPath = 'runs/review/work-items/W1-MAC-GOAL-REVISION-AUTH-01.md';
writeFileSync(new URL(workItemPath, root), `# W1-MAC-GOAL-REVISION-AUTH-01 — Mac preflight closure\n\n- **Status:** \`blocked_preflight_before_ui_no_reuse\`. The six-arm exploratory authorization was issued, but the Mac operator stopped before opening any product UI because required product-specific admission cards and exact canary instructions were absent.\n- **Experiment:** \`CE-GOAL-REVISION-001\`; exploratory only. Formal admission and ranking remain false.\n- **Operator evidence:** [preflight report](${reportRef}) — SHA-256 \`${reportSha}\`. It reports \`submitted_tasks=0\`, \`completed_tasks=0\`, \`retry_count=0\`; no sessions, canaries, input attachments, or prompt submissions occurred. Product configuration and boundary outcomes remain \`unknown\`; no product failure is inferred.\n- **D13 closure:** [reconciliation](${reconciliationRef}) records all six unique reserved IDs as terminal \`not_started\`. The ledger had exactly one matching identity claim per arm and no \`product_starting\` event. Existing IDs cannot be reused under the prior one-shot authorization.\n- **Current operational allowlist:** [allowlist](${allowlistPath}) has six \`run_authorized=false\` rows, each marked not reusable. The original user authorization record and frozen source allowlist remain preserved as historical evidence.\n- **Materials:** Existing Mac payloads remain at \`/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/\`; prior 30/30 payload hashes, 6/6 manifests, and 9/9 authorization-file hashes passed. No package was rebuilt or retransmitted.\n- **Required to proceed:** Provide current admission cards and exact synthetic canary instructions for WorkBuddy, Doubao Work, and Yuanbao Web. Any further run also needs fresh explicit exploratory authorization and new D13 identities linked to these terminal attempts.\n- **Records:** [lifecycle](${lifecyclePath}); [Mac lifecycle addendum](${addendumPath}); [maintenance queue](${queuePath}). No Mac run record, score, or performance row was created.\n`);

const pilotPath = 'runs/review/work-items/W1-COMMON-STATE-PILOT-01.md';
let pilot = readFileSync(new URL(pilotPath, root), 'utf8');
pilot = pilot.replace(/- \*\*Status:\*\*[^\r\n]*/, '- **Status:** Codex and DSH exploratory pairs complete and scored (four arms, all 10/10); six Mac arms were authorized but stopped before product UI due to missing product admission cards and exact canary instructions. D13 is reconciled `not_started` for all six; no Mac tasks submitted or scored. Primary acceptance pending.');
pilot += `\n\nMac preflight closure: [report](${reportRef}) (SHA-256 \`${reportSha}\`); [D13 not_started reconciliation](${reconciliationRef}). Current six rows are closed to reuse in [operational allowlist](${allowlistPath}).\n`;
writeFileSync(new URL(pilotPath, root), pilot);

const dashboardPath = 'docs/五款产品评测总看板.md';
appendFileSync(new URL(dashboardPath, root), `\n\n### Mac 六项目标变更试跑：预检停止\n\n2026-12-16 Mac 操作者因缺少 WorkBuddy、豆包工作、元宝各自的 admission card 和其中指定的精确 canary 指令，在打开产品界面前停止。六项均未创建会话、执行 canary、附加输入或提交任务；\`submitted_tasks=0\`、\`completed_tasks=0\`，产品及边界结果为 \`unknown\`，不判为产品失败。D13 六个唯一预约已根据哈希核验的操作报告对账为 terminal \`not_started\`，本次一次性授权不可复用；当前无 Mac 运行或评分行。详见[预检报告](../${reportRef})、[D13 对账](../${reconciliationRef})和[当前 allowlist](../${allowlistPath})。正式准入与排名仍未批准。\n`);

const coordinatorPath = 'docs/评测协调状态.md';
appendFileSync(new URL(coordinatorPath, root), `\n- 2026-12-16｜W1-MAC-GOAL-REVISION-AUTH-01 预检收口｜Mac 操作者回报六臂均在打开产品UI前停止：缺少三款产品对应的admission card及指定canary指令；没有创建会话、执行canary、附加输入或提交提示，\`submitted_tasks=0\`，未评分，产品和边界状态保持unknown。已核验报告SHA-256 \`${reportSha}\`，且D13每臂均为唯一reserved且无product_starting事件，故六项统一对账为terminal not_started；当前allowlist设为run_authorized=false且禁止复用原run_id。后续需补齐三款产品准入卡与精确合成canary指令；若需再跑，另行取得新探索性授权并创建链接到本次terminal attempt的新D13身份。正式准入/排名仍false。证据：[Mac预检报告](../${reportRef})、[D13对账](../${reconciliationRef})、[当前allowlist](../${allowlistPath})。\n`);

console.log(JSON.stringify({ allowlist: allowlistPath, d13_reconciliation: reconciliationRef, lifecycle: lifecyclePath, work_item: workItemPath, queue: queuePath, mac_arms_closed: allowlist.arms.length, all_run_authorized_false: allowlist.arms.every(row => row.run_authorized === false), all_d13_not_started: allowlist.arms.every(row => row.d13_execution_state === 'not_started') }, null, 2));
