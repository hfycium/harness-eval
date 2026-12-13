import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateBundle, nextAction, PRODUCT_DEVICE, validateWorkItem } from './advance-work-items.mjs';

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

function decision(overrides) { return nextAction(item(overrides)); }

test('historical replay routes each operational state to a concrete next action', () => {
  const cases = [
    [{ package_status: 'not_prepared', evidence_paths: [evidence.prep] }, 'prepare_case_inputs_prompt_scorer_and_environment'],
    [{ run_status: 'not_run', evidence_paths: [evidence.prep] }, 'transfer_verify_hash_and_start_authorized_run'],
    [{ run_status: 'not_run', run_authorized: false, requires_user_action: true }, 'complete_preflight_and_obtain_run_authorization'],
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
