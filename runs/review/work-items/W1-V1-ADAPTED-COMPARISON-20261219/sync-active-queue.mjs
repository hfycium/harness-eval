import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');
const read = async rel => JSON.parse(await readFile(path.join(root, rel), 'utf8'));
const write = async (rel, value) => writeFile(path.join(root, rel), JSON.stringify(value, null, 2) + '\n', 'utf8');

const workRel = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json';
const work = await read(workRel);
const ids = ['W1-20261219-CODEX-V1-local-adaptation-r1', 'W1-20261219-DSH-V1-local-adaptation-r1'];
work.execution_summary.started = 19;
work.execution_summary.submitted_tasks = 19;
work.execution_summary.product_calls = 19;
work.execution_summary.model_calls = 19;
work.execution_summary.note = '18 completed authorized candidate runs plus one incomplete submitted DSH CE-STATE arm. Original Codex/DSH V1 runs remain preserved; local-adaptation V1 Codex 2/6 and DSH 3/6 were each run once and officially scored, with Codex runtime-isolation evidence and DSH artifact-mirror caveats recorded. No V1 repeat. Six CE-STATE Mac task arms remain unstarted; their S4 states differ (WorkBuddy canary send disabled, Doubao canary passed but continuity/export incomplete, Yuanbao distinct-session control unverified); manual Computer Use is required. DSH CE-STATE stable_goal consumed its identity after incomplete product submission. DSH L6 remains deferred pending same-session/usage verification and a practical high-consumption bound.';
work.execution_totals.actual_authorized_candidate_runs_completed = 18;
work.execution_totals.completed_product_task_runs = 18;
work.execution_totals.completed_authorized_arms = 18;
work.execution_totals.candidate_task_submissions = 19;
work.execution_totals.dsh_s4_model_calls = 4;
work.execution_totals.total_dsh_model_calls_this_continuation = 7;
work.execution_totals.completed_run_ids = [...new Set([...work.execution_totals.completed_run_ids, ...ids])];
work.execution_totals.last_run_id = ids.at(-1);
const l6Arm = work.arm_status.find(row => row.arm_id === 'DSH-L6-goal-revision-r1');
if (l6Arm) {
  l6Arm.session_interface = 'DSH V1 adapted run completed ten turns in one native session (session id and per-turn continuation evidenced by turns.json and normalized trace); 47 usage-bearing events observed, but cumulative/accounting semantics unknown. This is capability evidence from V1, not an L6 run.';
  l6Arm.s4_status = 'partial_same_session_and_usage_events_observed_not_L6_task_specific_pass';
  l6Arm.s4_gap = 'L6 remains deferred high-consumption: V1 does not establish L6-specific token/cost bounds or its artifact collector reliability. Keep unstarted until acceptable bound and L6-specific input/output S4 are recorded; then fresh D13 check before any task run.';
  l6Arm.evidence_ref = 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/run/run.json';
}
work.updated_at = new Date().toISOString();
await write(workRel, work);

const queueRel = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-queue.json';
const queue = await read(queueRel);
const item = queue.items.find(row => row.task_id === 'W1-TRACETRIAL-V1');
if (!item) throw new Error('W1-TRACETRIAL-V1 queue row missing');
item.status = 'Codex_DSH_original_and_adapted_V1_runs_completed_and_scored_once';
for (const action of [
  'Completed the separately authorized local-adaptation comparison once per product: Codex 2/6 and DSH 3/6 by the unchanged official scorer; no formal ranking and no repeat.',
  'Recovered and SHA-verified both full run archives; recorded matching frozen prompt/turn hashes, successful 12-transfer channel logs, usage limits, and the DSH missing artifact mirror.',
  'Recorded Codex command-wrapper parsing and run-specific isolation-verification caveat; recorded DSH colon-prefixed receipt parsing limitation without altering the official scorer.'
]) if (!item.completed_actions.includes(action)) item.completed_actions.push(action);
item.remaining_actions = [
  'Mac CE-STATE task execution remains unstarted; S4 is incomplete: WorkBuddy canary send is disabled; Doubao canary passed but continuity/export is unverified; Yuanbao distinct blank session is unverified. A Mac operator with Computer Use must supply the remaining evidence; do not bypass product UI boundaries.',
  'Keep DSH L6 deferred pending same-session continuation and usage capture evidence plus a practical high-consumption execution bound.'
];
item.blocker = 'Only Mac GUI S4/manual Computer Use remains for Mac CE-STATE; the DSH CE-STATE stable_goal identity was consumed by its incomplete submitted run and must not be repeated. DSH L6 remains deferred. V1 original and adapted Codex/DSH runs are complete; do not repeat.';
for (const evidence of [
  'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/comparison-report.md',
  'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/evidence-index.json',
  'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/CODEX/official-score.json',
  'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/official-score.json'
]) if (!item.evidence.includes(evidence)) item.evidence.push(evidence);
item.next_owner = 'Worker1 for workstation tasks; Mac operator for manual Computer Use S4; primary conversation for any change to DSH L6 deferral.';
queue.updated_at = new Date().toISOString();
queue.last_updated = 'W1-V1-ADAPTED-COMPARISON-20261219: Codex and DSH local-adaptation V1 completed and scored once each; remaining task queue items are Mac product S4 or DSH L6 deferred.';
await write(queueRel, queue);

const l6 = queue.items.find(row => row.task_id === 'W1-TRACETRIAL-L6-DSH-USAGE');
if (l6) {
  l6.status = 'DSH_same_native_session_observed_in_V1; usage_events_observed_semantics_unknown; L6_deferred_high_consumption';
  for (const action of [
    'A separate authorized DSH adapted V1 task completed ten turns in one native session; this is evidence of DSH continuity capability, not a DSH L6 task run.',
    'Observed 47 DSH usage-bearing events in the V1 raw event stream. Last event reports totalTokens 41328, inputTokens 6265, outputTokens 375 and cacheReadTokens 34688; cumulative/accounting semantics and fee remain unknown.',
    'Recovered V1 trace and workspace output, but the run archive lacked the output artifact mirror declared by run.json; do not use that collector path as verified for L6 without checking it.'
  ]) if (!l6.completed_actions.includes(action)) l6.completed_actions.push(action);
  l6.remaining_actions = [
    'Keep the DSH L6 product arm deferred until its own execution bound is acceptable and its input/runner/output recovery S4 is passed; then use the existing one-attempt authorization and a fresh D13 identity if authorization remains current.',
    'For any future run, record native session id and preserve raw usage events; do not turn the last event total or event-field sums into a billing claim.'
  ];
  l6.blocker = 'The V1 run proves one ten-turn native DSH session can be continued and exposes usage-bearing events, but it does not establish L6-specific consumption or price bounds. L6 remains deferred under the high-consumption gate; no L6 run was started.';
  for (const evidence of [
    'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/comparison-report.md',
    'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/run/run.json',
    'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/run/turns.json',
    'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/run/events.jsonl',
    'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/run/raw-turn-events.jsonl'
  ]) if (!l6.evidence.includes(evidence)) l6.evidence.push(evidence);
  l6.next_owner = 'Worker1 for bounded offline S4/usage analysis; primary conversation for resolving the L6 high-consumption deferral if no acceptable bound is available.';
}
await write(queueRel, queue);
console.log(JSON.stringify({work_items: workRel, queue: queueRel, completed_product_task_runs: work.execution_totals.completed_product_task_runs, v1_queue_status: item.status}, null, 2));
