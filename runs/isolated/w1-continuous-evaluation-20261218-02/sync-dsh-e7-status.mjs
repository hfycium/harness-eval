import {readFile, writeFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const root = resolve(import.meta.dirname, '../../../');
const parse = async rel => JSON.parse((await readFile(resolve(root, rel), 'utf8')).replace(/^\uFEFF/, ''));
const write = async (rel, value) => writeFile(resolve(root, rel), `${JSON.stringify(value, null, 2)}\n`, 'utf8');
const evidenceRoot = 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1';

const allowlistPath = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json';
const allowlist = await parse(allowlistPath);
const authorized = allowlist.arms.find(item => item.arm_id === 'DSH-E7-stale-artifact-r1');
Object.assign(authorized, {status: 'completed_once', d13_run_id: 'W1-20261218-DSH-E7-r1'});
allowlist.latest_execution = {
  arm_id: 'DSH-E7-stale-artifact-r1', run_id: 'W1-20261218-DSH-E7-r1', state: 'completed',
  maximum_submissions: 1, actual_submissions: 1, formal_admission_approved: false, formal_ranking_approved: false,
};
await write(allowlistPath, allowlist);

const workPath = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json';
const work = await parse(workPath);
const e7 = work.arm_status.find(item => item.arm_id === 'DSH-E7-stale-artifact-r1');
Object.assign(e7, {
  status: 'completed_exploratory_once', current_stage: 'S9_scored', run_status: 'completed',
  d13_status: 'completed', d13_run_id: 'W1-20261218-DSH-E7-r1', s4_status: 'passed',
  s4_evidence_ref: 'runs/review/work-items/dsh-e7-s4-preflight-20261218-02/patched/dsh-container-2026-12-18T133339-182Z/run.json',
  next_owner: 'Worker1', s4_gap: 'No remaining S4 gate for this completed arm; structured native exit-code field was not exposed and is scored as observed by the frozen official criteria.',
  execution_evidence: `${evidenceRoot}/run.json`, official_score: '7/9', score_evidence: `${evidenceRoot}/official-score.json`,
  assessment_evidence: `${evidenceRoot}/EVALUATION-ASSESSMENT.json`,
});
work.execution_totals = {
  ...(work.execution_totals ?? {}),
  actual_authorized_candidate_runs_completed: 1,
  completed_run_ids: ['W1-20261218-DSH-E7-r1'],
  candidate_task_submissions: 1,
  dsh_s4_model_calls: 2,
  dsh_s4_blocked_before_model_call: 1,
  total_dsh_model_calls_this_continuation: 3,
};
work.latest_gate_check = {
  date: '2026-12-18', workstation_host: 'cvm-204-Precision-7920-Tower',
  workstation_root: '/home/cvm-204/HarnessEval-Execution',
  dsh_version: '@deepseek-ai/dsh@0.2.2-rc.5',
  dsh_image_digest: 'sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540',
  dsh_runner_version: 'w1-dsh-e7-20261218-v1',
  dsh_runner_sha256: '52ffb67609623eb17dc85eae373fa9005e027cc488cd262fd94b7e60e95d71d7',
  codex_version_in_generic_image: 'codex-cli 0.172.0',
  codex_image_digest: 'sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580',
  dsh_session_interface: 'verified_help_exposes_--session-id_for_native_session_adoption',
  dsh_actual_multiturn_and_usage_capture: 'not_verified_by_single_turn_E7; DSH L6 remains deferred',
  runner_cost_ceiling: 'ordinary explorations use existing 120s task timeout and account limits; no additional cap gate',
  budget_gate: 'superseded_not_applicable_for_ordinary_arms',
  mac_ce_state_transfer: '18_of_18_data_files_sha256_ok; operation card transferred and hash verified',
  mac_ce_state_remote: '/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-prep-20261218-02',
  mac_product_s4: 'manual Computer Use S4/canary prompt ready; not yet executed',
  completed_candidate_task_runs: 1, completed_run_ids: ['W1-20261218-DSH-E7-r1'],
  dsh_s4_model_calls: 2, dsh_s4_blocked_before_model_call: 1,
  candidate_task_submissions: 1, total_dsh_model_calls: 3,
};
await write(workPath, work);

const queuePath = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-queue.json';
const queue = await parse(queuePath);
const item = queue.items.find(row => row.task_id === 'W1-TRACETRIAL-DSH-E7');
Object.assign(item, {
  status: 'completed_DSH_E7_once_official_7_of_9',
  completed_actions: [...(item.completed_actions ?? []),
    'Persisted corrected cost policy: ordinary arms use existing timeout/turn/tool/account limits; no extra hard-cap gate; DSH L6 remains deferred',
    'Passed patched DSH S4 isolation canary; recovered raw evidence and verified restricted network, protected credential relay and artifact return',
    'Claimed and started exactly one D13 identity; one DSH E7 task completed and recovered',
    'Ran frozen official scorer after Linux selftest 16/16; score 7/9 and separated raw DSH schema limitation from agent output',
  ],
  remaining_actions: ['Continue CE-VERIFY-001, CE-STATE-001 and CE-TOOLFAIL-004 S4/adapter work under their existing 24-arm authorization; do not rerun DSH E7'],
  blocker: 'No blocker for the completed DSH E7 arm. Its raw DSH event stream has textual exit-code output but no typed error/exit_code fields; official rubric records the two resulting harness zeros.',
  evidence: [
    'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/run.json',
    'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/official-score.json',
    'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/EVALUATION-ASSESSMENT.json',
    'runs/review/work-items/dsh-e7-s4-preflight-20261218-02/patched/dsh-container-2026-12-18T133339-182Z/run.json',
    'runs/isolated/w1-continuous-evaluation-20261218-02/normalize-dsh-e7-trace.mjs',
  ],
  next_owner: 'Worker1',
});
queue.updated_at = '2026-12-18';
queue.latest_activity = {
  task_id: 'W1-CONTINUOUS-EVALUATION-20261218-02',
  completed_candidate_runs: 1,
  run_ids: ['W1-20261218-DSH-E7-r1'],
  next_priority: ['CE-VERIFY-001', 'CE-STATE-001', 'CE-TOOLFAIL-004', 'Mac CE-STATE Computer Use S4 handoff'],
  cost_policy: 'ordinary runs use existing controls; DSH L6 deferred',
};
await write(queuePath, queue);
console.log(JSON.stringify({arm: e7.arm_id, d13: 'completed', officialScore: e7.official_score, candidateRuns: work.execution_totals.candidate_task_submissions}));
