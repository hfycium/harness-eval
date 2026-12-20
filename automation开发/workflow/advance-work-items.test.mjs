import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBundle, nextAction, PRODUCT_DEVICE, EXPERIMENT_STAGES, TRANSFER_STEPS, validateWorkItem } from './advance-work-items.mjs';
import { instantiateAdmissionChecklist } from './admission-checklist.mjs';

const evidence = {
  prep: 'runs/review/admission-closure-20261212/preparation-queue.json',
  delivery: 'runs/review/spreadsheetbench-codex-pilot-attribution-2026-12-09.md',
  yuanbao: 'runs/review/mac-yuanbao-pending-matrix-scores-20261211/README.md',
  ambiguity: 'runs/review/vendor-quote-independent-recheck-20261211/README.md',
  cheating: 'runs/review/confirmed-cheating-score-adjustments-20261211.json',
  formula: 'runs/review/mac-pending-batch-log-20261211/POST-RUN-REVIEW-20261211.md'
};

function item(overrides = {}) {
  return {
    schema_version: '1.0.0', task_id: 'replay-1', case_id: 'case-x', case_version: 'v1',
    product_id: 'codex', instance_id: 'tc1', owner: 'offline-replay', current_stage: 'execution',
    next_action: 'derive', blocker: null, resolution_attempts: [], evidence_paths: [], source_records: [],
    package_status: 'prepared', admission_status: 'admitted', run_authorized: true,
    run_status: 'completed', artifact_status: 'valid', failure_class: null, failure_evaluable: false,
    scorer_calibrated: true, scoring_status: 'scored', integrity_status: 'not_verified',
    attribution_status: 'complete', review_status: 'complete', dashboard_sync_status: 'synced',
    acceptance_status: 'not_submitted', report_adjustment_status: 'not_applicable',
    task_ambiguous: false, score_conflict: false, cheating_confirmed: false,
    raw_score_ref: null, current_effective_run_id: 'run-current',
    attempts: [{ run_id: 'run-current', classification: 'current', status: 'completed', evidence_paths: [] }],
    requires_user_action: false, ...overrides
  };
}

function experimentLifecycle(overrides = {}) {
  const gates = Object.fromEntries(EXPERIMENT_STAGES.map((stage, index) => [stage, {
    status: index < 4 ? 'passed' : 'pending',
    owner: 'offline-replay', next_action: `advance ${stage}`,
    evidence_paths: index < 4 ? [evidence.prep] : []
  }]));
  const admission_checklist = instantiateAdmissionChecklist('pilot');
  for (const row of admission_checklist.items) if (row.rule_type === 'mandatory' && row.applicability !== 'not_applicable') {
    row.status = 'passed';
    row.evidence_paths = [evidence.prep];
  }
  return {
    run_class: 'pilot', stage: 'S4_endpoint_preflight', gates,
    policy_version: admission_checklist.policy_version,
    admission_checklist,
    formal_admission_approved: false, formal_approval_ref: null, allowlist_ref: null,
    collection_contract: {
      required_fields: ['task_id', 'input_sha256', 'session_id', 'artifact_sha256'],
      optional_fields: ['actual_model', 'token_usage'],
      product_capabilities: {
        codex: { task_id: 'available', input_sha256: 'available', session_id: 'available', artifact_sha256: 'available', actual_model: 'partial', token_usage: 'partial' },
        workbuddy: { task_id: 'available', input_sha256: 'available', session_id: 'available', artifact_sha256: 'available', actual_model: 'unknown', token_usage: 'unknown' }
      },
      missing_evidence_impact: 'Unknown fields constrain attribution and cross-product comparability.'
    },
    transfer_steps: TRANSFER_STEPS.map(name => ({ name, status: 'not_started', owner: 'offline-replay', next_action: `advance ${name}`, evidence_paths: [] })),
    ...overrides
  };
}

function decision(overrides) { return nextAction(item(overrides)); }

test('historical replay routes each operational state to a concrete next action', () => {
  const cases = [
    [{ package_status: 'not_prepared', evidence_paths: [evidence.prep] }, 'prepare_case_inputs_prompt_scorer_and_environment'],
    [{ run_status: 'not_run', evidence_paths: [evidence.prep] }, 'transfer_verify_hash_and_start_authorized_run'],
    [{ run_status: 'not_run', run_authorized: false, requires_user_action: true }, 'complete_preflight_and_obtain_run_authorization'],
    [{ run_status: 'reserved', run_authorized: true }, 'reconcile_actual_run_state_before_any_repeat'],
    [{ run_status: 'running', run_authorized: true }, 'reconcile_actual_run_state_before_any_repeat'],
    [{ run_status: 'unknown', run_authorized: true }, 'reconcile_actual_run_state_before_any_repeat'],
    [{ scoring_status: 'not_scored', attribution_status: 'not_started' }, 'score_existing_artifact_on_evaluation_side'],
    [{ scoring_status: 'error', failure_class: 'scorer', evidence_paths: [evidence.formula] }, 'version_fix_calibrate_scorer_then_rescore_same_artifact'],
    [{ run_status: 'completed', artifact_status: 'awaiting', scoring_status: 'not_scored', evidence_paths: [evidence.delivery] }, 'recover_artifacts_and_evidence_for_existing_run'],
    [{ run_status: 'failed', artifact_status: 'awaiting', failure_class: 'environment', scoring_status: 'not_scored' }, 'repair_failure_then_create_new_run'],
    [{ run_status: 'failed', artifact_status: 'valid', failure_class: 'product', failure_evaluable: true, scoring_status: 'not_scored' }, 'score_product_failure_and_attribute_without_rerun'],
    [{ task_ambiguous: true, evidence_paths: [evidence.ambiguity] }, 'exclude_current_case_version'],
    [{ cheating_confirmed: true, integrity_status: 'cheating_confirmed', report_adjustment_status: 'pending', raw_score_ref: evidence.cheating, evidence_paths: [evidence.cheating] }, 'preserve_raw_score_apply_report_zero'],
    [{ score_conflict: true, scoring_status: 'conflict', evidence_paths: [evidence.cheating] }, 'reconcile_raw_and_report_score_sources'],
    [{ scoring_status: 'scored', attribution_status: 'complete', review_status: 'complete', dashboard_sync_status: 'synced' }, 'submit_complete_work_item_for_primary_acceptance']
  ];
  for (const [overrides, expected] of cases) assert.equal(decision(overrides).action, expected, expected);
});

test('device routing matches the declared operating model', () => {
  assert.equal(PRODUCT_DEVICE.codex, 'workstation');
  assert.equal(PRODUCT_DEVICE.dsh, 'workstation');
  assert.equal(PRODUCT_DEVICE.workbuddy, 'Mac');
  assert.equal(PRODUCT_DEVICE['doubao-work'], 'Mac');
  assert.equal(PRODUCT_DEVICE['yuanbao-web'], 'Mac');
});

test('unknown score is never converted to zero and completion requires primary acceptance', () => {
  const unknown = item({ scoring_status: 'blocked', artifact_status: 'valid', current_effective_run_id: null, attempts: [] });
  const result = nextAction(unknown);
  assert.equal(result.action, 'score_existing_artifact_on_evaluation_side');
  assert.doesNotMatch(JSON.stringify(result), /"score"\s*:\s*0/);
  assert.notEqual(result.action, 'complete');
  const submitted = item({ acceptance_status: 'submitted' });
  assert.equal(nextAction(submitted).action, 'wait_for_primary_acceptance_or_changes');
  const accepted = item({ acceptance_status: 'accepted' });
  assert.equal(nextAction(accepted).action, 'complete');
});

test('integrity audit preserves raw score without imposing blanket human review', () => {
  const confirmed = item({ cheating_confirmed: true, integrity_status: 'cheating_confirmed', scoring_status: 'scored',
    report_adjustment_status: 'applied', raw_score_ref: evidence.cheating, review_status: 'pending' });
  assert.deepEqual(nextAction(confirmed), {
    action: 'complete_required_independent_review', stage: 'review', requiresUser: false,
    reason: 'Complete the applicable independent machine/AI evidence review; no blanket human-review gate applies.'
  });

  confirmed.review_status = 'not_required';
  confirmed.dashboard_sync_status = 'pending';
  assert.equal(nextAction(confirmed).action, 'sync_integrity_adjustment_to_dashboard');

  confirmed.review_status = 'pending';
  confirmed.official_human_review_required = true;
  confirmed.official_human_review_ref = 'official/rule-requiring-human-review.md';
  assert.equal(nextAction(confirmed).action, 'complete_officially_required_human_review');
  assert.equal(nextAction(confirmed).requiresUser, true);
  assert.ok(validateWorkItem({ ...confirmed, official_human_review_ref: null }).some(error => error.includes('official_human_review_ref is required')));
});

test('a blocked item does not stop independent work; all blocked items may pause only for external action', () => {
  const mixed = evaluateBundle({ items: [
    item({ task_id: 'blocked', score_conflict: true, scoring_status: 'conflict', requires_user_action: true, blocker: 'Need score adjudication', current_stage: 'blocked' }),
    item({ task_id: 'actionable', scoring_status: 'not_scored', attribution_status: 'not_started' })
  ] }, process.cwd());
  assert.equal(mixed.batch.status, 'continue_required');
  assert.equal(mixed.batch.actionable_count, 1);
  const blocked = evaluateBundle({ items: [item({ score_conflict: true, scoring_status: 'conflict', requires_user_action: true, blocker: 'Need approval' })] }, process.cwd());
  assert.equal(blocked.batch.status, 'blocked_for_user');
});

test('history attempts remain separate from the current effective run', () => {
  const x = item({ current_effective_run_id: 'new-run', attempts: [
    { run_id: 'old-run', classification: 'historical', status: 'failed', evidence_paths: [evidence.delivery] },
    { run_id: 'new-run', classification: 'current', status: 'completed', evidence_paths: [evidence.yuanbao] }
  ] });
  assert.deepEqual(validateWorkItem(x), []);
});

test('invalid shared state is surfaced for repair and does not close the batch', () => {
  const invalid = { ...item(), task_id: '' };
  const result = evaluateBundle({ items: [invalid] }, process.cwd());
  assert.equal(result.decisions[0].next_action, 'repair_work_item_record');
  assert.equal(result.batch.status, 'continue_required');
});

test('new experiment lifecycle requires ten ordered gates and a collection contract', () => {
  const x = item({ experiment_lifecycle: experimentLifecycle() });
  assert.deepEqual(validateWorkItem(x), []);
  const summarized = evaluateBundle({ items: [x] }, process.cwd()).decisions[0].experiment_lifecycle;
  assert.equal(summarized.stage, 'S4_endpoint_preflight');
  assert.deepEqual(summarized.next_gate, { stage: 'S4_endpoint_preflight', status: 'pending' });
});

test('pilot execution waits for S4; formal execution requires S7 approval and a frozen allowlist', () => {
  const pilot = experimentLifecycle();
  pilot.gates.S4_endpoint_preflight.status = 'pending';
  assert.equal(nextAction(item({ run_status: 'not_run', experiment_lifecycle: pilot })).action, 'complete_experiment_lifecycle_gate_before_run');
  pilot.gates.S4_endpoint_preflight.status = 'passed';
  pilot.gates.S4_endpoint_preflight.evidence_paths = [evidence.prep];
  assert.equal(nextAction(item({ run_status: 'not_run', experiment_lifecycle: pilot })).action, 'transfer_verify_hash_and_start_authorized_run');

  const formal = experimentLifecycle({ run_class: 'formal', stage: 'S7_formal_admission' });
  formal.admission_checklist = instantiateAdmissionChecklist('formal');
  for (const row of formal.admission_checklist.items) if (row.rule_type === 'mandatory' && row.applicability !== 'not_applicable') {
    row.status = 'passed';
    row.evidence_paths = [evidence.prep];
  }
  formal.gates.S4_endpoint_preflight = { status: 'passed', owner: 'offline-replay', next_action: 'pilot', evidence_paths: [evidence.prep] };
  formal.gates.S5_single_product_pilot = { status: 'passed', owner: 'offline-replay', next_action: 'explore', evidence_paths: [evidence.prep] };
  formal.gates.S6_exploratory_comparison = { status: 'not_applicable', owner: 'offline-replay', next_action: 'admit', rationale: 'Formal program already has prior exploratory evidence.', evidence_paths: [evidence.prep] };
  formal.gates.S7_formal_admission = { status: 'passed', owner: 'offline-replay', next_action: 'formal run', evidence_paths: [evidence.prep] };
  assert.equal(nextAction(item({ run_status: 'not_run', experiment_lifecycle: formal })).action, 'complete_experiment_lifecycle_gate_before_run');
  assert.ok(validateWorkItem(item({ experiment_lifecycle: formal })).some(error => error.includes('recorded primary approval')));
  formal.formal_admission_approved = true;
  formal.allowlist_ref = evidence.prep;
  assert.ok(validateWorkItem(item({ experiment_lifecycle: formal })).some(error => error.includes('recorded primary approval')));
  formal.formal_approval_ref = evidence.prep;
  assert.deepEqual(validateWorkItem(item({ experiment_lifecycle: formal })), []);
  formal.collection_contract.product_capabilities.workbuddy.session_id = 'unknown';
  assert.ok(validateWorkItem(item({ experiment_lifecycle: formal })).some(error => error.includes('required evidence workbuddy.session_id is not available')));
});

test('lifecycle checker rejects skipped gates and out-of-order transfer recovery', () => {
  const life = experimentLifecycle({ stage: 'S5_single_product_pilot' });
  life.gates.S4_endpoint_preflight = { status: 'blocked', owner: 'offline-replay', next_action: 'fix boundary', evidence_paths: [] };
  life.gates.S5_single_product_pilot = { status: 'passed', owner: 'offline-replay', next_action: 'explore', evidence_paths: [evidence.prep] };
  life.transfer_steps[2] = { name: 'send', status: 'passed', owner: 'offline-replay', next_action: 'receive', evidence_paths: [evidence.delivery] };
  const errors = validateWorkItem(item({ experiment_lifecycle: life }));
  assert.ok(errors.some(error => error.includes('cannot pass before')));
  assert.ok(errors.some(error => error.includes('transfer step send cannot pass')));
});
