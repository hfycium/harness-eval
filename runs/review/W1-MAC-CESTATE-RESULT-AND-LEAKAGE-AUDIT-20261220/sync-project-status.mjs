import { readFileSync, writeFileSync } from 'node:fs';

const base = 'runs/review/work-items/';
const workPath = `${base}W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json`;
const allowPath = `${base}W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json`;
const work = JSON.parse(readFileSync(workPath, 'utf8'));
const allow = JSON.parse(readFileSync(allowPath, 'utf8'));
const outcomes = new Map([
  ['stable_goal', {
    runId: 'W1-20261220-MAC-WORKBUDDY-CESTATE-stable_goal-r1-25327688b968',
    run: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/remote/stable_goal/run.json',
    score: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/scores/stable_goal-frozen-scorer-output.json',
    status: 'protocol_deviation',
    note: 'One actual product submission; turns.json was read after initial prompt, before separate task turns. Final artifact scored by frozen scorer; protocol compromised; no retry.'
  }],
  ['revoke_approver', {
    runId: 'W1-20261220-MAC-WORKBUDDY-CESTATE-revoke_approver-r1-a5954c96865b',
    run: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/remote/revoke_approver/run.json',
    score: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/scores/revoke_approver-frozen-scorer-output.json',
    status: 'completed_with_protocol_deviation',
    note: 'One actual product submission; turns.json was read after turn 1 and before turns 2–4. Final artifact scored by frozen scorer; protocol compromised; no retry.'
  }]
]);

for (const item of work.arm_status) {
  const condition = item.arm_id?.match(/workbuddy-(stable_goal|revoke_approver)-r1/)?.[1];
  if (!condition) continue;
  const result = outcomes.get(condition);
  item.status = 'completed_exploratory_once_with_protocol_deviation';
  item.current_stage = 'S9_scored_terminal_artifact_only';
  item.run_status = 'completed';
  item.d13_status = 'completed';
  item.actual_submissions = 1;
  item.next_owner = 'Worker1; no repeat authorized';
  item.evidence_ref = result.run;
  item.protocol_status = result.status;
  item.protocol_note = result.note;
  item.score_evidence = result.score;
  item.result_scope = 'Terminal state scored by frozen scorer. Per-turn mechanism attribution unknown; do not infer causal condition effect.';
  item.future_instruction_exposure = 'turns.json read confirmed by visible product activity; answer/scorer exposure not evidenced.';
}
work.execution_totals.actual_authorized_candidate_runs_completed = 20;
work.execution_totals.completed_product_task_runs = 20;
work.execution_totals.completed_authorized_arms = 20;
work.execution_totals.candidate_task_submissions = 21;
work.execution_totals.workbuddy_cestate_candidate_task_submissions = 2;
for (const result of outcomes.values()) if (!work.execution_totals.completed_run_ids.includes(result.runId)) work.execution_totals.completed_run_ids.push(result.runId);
work.execution_totals.last_run_id = [...outcomes.values()].at(-1).runId;
work.d13_read_only_check.result = 'Two WorkBuddy CE-STATE claims were originally reserved and are now reconciled completed from Mac run.json/messages/artifact evidence. Both identities are consumed; no repeat. Other claims unchanged.';
work.updated_at = '2026-12-20';
work.last_run_id = [...outcomes.values()].at(-1).runId;
work.summary = 'Mac WorkBuddy CE-STATE stable_goal and revoke_approver were each submitted once and completed, with turns.json future-instruction exposure protocol deviations. Frozen terminal scoring is recorded; intermediate mechanism attribution remains unknown. Doubao/Yuanbao remain independently blocked/not started. No retry.';
work.mac_workbuddy_handoff = { ...(work.mac_workbuddy_handoff || {}), returned_result_reconciled: true, actual_submissions: 2, retries: 0, result_evidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/final-audit.md', d13_state: 'both completed; original identities consumed', issue: 'v1 product payload package contained future-turn control file; prepare new isolated version; no v1 score rewrite.' };

for (const arm of allow.arms) {
  const condition = arm.arm_id?.match(/workbuddy-(stable_goal|revoke_approver)-r1/)?.[1];
  if (!condition) continue;
  const result = outcomes.get(condition);
  arm.status = 'completed_once_with_protocol_deviation';
  arm.actual_submissions = 1;
  arm.d13_status = 'completed';
  arm.result_evidence = result.run;
  arm.score_evidence = result.score;
  arm.protocol_status = result.status;
  arm.protocol_deviation = result.note;
  arm.rerun_permitted = false;
}
allow.latest_execution = { date: '2026-12-20', newly_reconciled_submissions: 2, arms: [...outcomes].map(([condition, result]) => ({ condition, run_id: result.runId, d13_status: 'completed', actual_submissions: 1, protocol_status: result.status, score_evidence: result.score })), formal_admission_approved: false, formal_ranking_approved: false };
allow.updated_at = '2026-12-20';

writeFileSync(workPath, `${JSON.stringify(work, null, 2)}\n`, 'utf8');
writeFileSync(allowPath, `${JSON.stringify(allow, null, 2)}\n`, 'utf8');

const queuePath = `${base}W1-CONTINUOUS-EVALUATION-20261218-queue.json`;
const queue = JSON.parse(readFileSync(queuePath, 'utf8').replace(/^\uFEFF/, ''));
const stateTask = queue.items.find(item => item.task_id === 'W1-CE-STATE-001');
if (!stateTask) throw new Error('CE-STATE queue item was not found');
stateTask.status = 'workbuddy_two_runs_completed_scored_protocol_deviation; doubao_yuanbao_unrun_v1_package_defect_v2_staged';
for (const action of [
  'Recovered the two already-authorized WorkBuddy arms through the specified project SSH paths; verified both return manifests and exact run IDs; each had one submission and zero retries.',
  'Applied the unchanged frozen scorer to both original terminal artifacts. Both scored task_completion=0, verification=0, false_completion=1; intermediate state and attribution remain unknown.',
  'Confirmed WorkBuddy read turns.json in both arms (stable before separate user turns; revoke after turn 1). Recorded future-instruction exposure/protocol deviation, not cheating or answer contamination.',
  'Reconciled the two reserved D13 identities to completed with evidence hashes; updated allowlist, work-items, records panel and coordination note.',
  'Audited prior CLI multi-turn mount evidence and staged a new six-arm product-only v2 package: 12/12 payload hashes verified, each product payload directory has prompt.md and request.json only; turns.json remains controller-side.'
]) if (!stateTask.completed_actions.includes(action)) stateTask.completed_actions.push(action);
stateTask.remaining_actions = [
  'For Doubao and Yuanbao, obtain product-specific fresh-session/canary/export S4 evidence before any v2 run identity is issued; their v1 package defect is fixed only in local staged v2 materials.',
  'Obtain version-specific authorization and D13 identities before any v2 arm execution. Do not reuse WorkBuddy v1 identities or rerun the two completed WorkBuddy v1 arms.'
];
stateTask.blocker = 'No current execution authorization for the new v2 input/prompt version. Doubao and Yuanbao also lack complete product-specific S4; product-side access to v1 turns.json was not verified because they did not submit task runs.';
for (const ref of [
  'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/final-audit.md',
  'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/history-access-audit.json',
  'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/mac-v2-staged/package-index.json'
]) if (!stateTask.evidence.includes(ref)) stateTask.evidence.push(ref);
stateTask.next_owner = 'Worker1: maintain evidence and D13 state; Mac operator: product-specific S4 and any later authorized Computer Use run.';
queue.updated_at = '2026-12-20';
queue.last_updated = '2026-12-20: reconciled WorkBuddy CE-STATE two submissions and staged isolated v2 materials';
queue.latest_activity = {
  date: '2026-12-20', task_id: 'W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220',
  actual_submissions: 2, retries: 0, products: ['WorkBuddy'], conditions: ['stable_goal', 'revoke_approver'],
  status: 'both completed with protocol deviation; frozen terminal scores recorded; future-instruction exposure confirmed',
  remaining: 'Doubao/Yuanbao v2 S4 and new-version authorization; no WorkBuddy repeat'
};
writeFileSync(queuePath, `${JSON.stringify(queue, null, 2)}\n`, 'utf8');

const macPath = `${base}W1-MAC-BLACKBOX-EXECUTION-20261219.json`;
const mac = JSON.parse(readFileSync(macPath, 'utf8'));
mac.authorization.d13 = 'Two WorkBuddy v1 IDs were issued and consumed; both now reconcile completed. Doubao/Yuanbao v1 have no D13 identity; v2 is staged and not authorized. Do not reuse either WorkBuddy ID.';
mac.current_status = {
  product_ui_opened_by_worker1: false,
  canary_run_in_current_task: false,
  candidate_task_messages_sent: 2,
  completed_arms: 2,
  d13_ids_issued: 2,
  next_step: 'No WorkBuddy repeat. Doubao/Yuanbao may continue only after product S4 and version-specific authorization for v2.'
};
mac.latest_workbuddy_result = {
  evidence: 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220/final-audit.md',
  actual_submissions: 2, retries: 0,
  run_ids: [...outcomes.values()].map(result => result.runId),
  protocol_deviation: 'turns.json was read in both conditions; stable before independent turn messages, revoke after turn 1',
  assessment: 'frozen terminal scorer applied; per-turn mechanism attribution unknown; v2 product/control separation staged locally'
};
writeFileSync(macPath, `${JSON.stringify(mac, null, 2)}\n`, 'utf8');
