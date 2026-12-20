import { readFileSync, realpathSync, existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, isAbsolute, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ADMISSION_POLICY_VERSION, admissionChecklistReady, validateAdmissionChecklist } from './admission-checklist.mjs';

export const MAX_SAME_FAILURE_ATTEMPTS = 2;
export const PRODUCT_DEVICE = Object.freeze({
  codex: 'workstation',
  dsh: 'workstation',
  workbuddy: 'Mac',
  'doubao-work': 'Mac',
  'yuanbao-web': 'Mac'
});

export const EXPERIMENT_STAGES = Object.freeze([
  'S0_selection', 'S1_design', 'S2_local_preparation', 'S3_scorer_calibration', 'S4_endpoint_preflight',
  'S5_single_product_pilot', 'S6_exploratory_comparison', 'S7_formal_admission', 'S8_formal_evaluation', 'S9_scoring_review'
]);
export const TRANSFER_STEPS = Object.freeze([
  'local_preparation', 'manifest_and_hash', 'send', 'receiver_verification', 'product_execution',
  'return_manifest', 'evaluation_side_receipt', 'evaluation_side_verification', 'scoring_and_archive'
]);
const GATE_STATES = ['pending', 'passed', 'blocked', 'not_applicable'];
const TRANSFER_STATES = ['not_started', 'in_progress', 'passed', 'blocked', 'not_applicable'];

const enumValues = {
  current_stage: ['preparation', 'admission', 'execution', 'artifact_recovery', 'scoring', 'attribution', 'review', 'dashboard_sync', 'acceptance', 'blocked', 'excluded', 'complete'],
  package_status: ['not_prepared', 'prepared', 'unknown'],
  admission_status: ['pending', 'admitted', 'excluded', 'unknown'],
  run_status: ['not_run', 'reserved', 'running', 'completed', 'failed', 'blocked', 'unknown'],
  artifact_status: ['not_expected', 'awaiting', 'returned', 'valid', 'invalid', 'unassociated', 'unknown'],
  failure_class: ['product', 'environment', 'transport', 'harness', 'scorer', 'task', 'unknown', null],
  scoring_status: ['not_scored', 'scored', 'blocked', 'error', 'conflict', 'not_applicable'],
  integrity_status: ['not_verified', 'no_violation_observed', 'integrity_review', 'cheating_confirmed', 'unknown'],
  attribution_status: ['not_started', 'pending', 'complete', 'not_applicable', 'unknown'],
  review_status: ['pending', 'complete', 'not_required', 'blocked'],
  dashboard_sync_status: ['pending', 'synced', 'not_applicable'],
  acceptance_status: ['not_submitted', 'submitted', 'accepted', 'changes_requested', 'blocked'],
  report_adjustment_status: ['not_applicable', 'pending', 'applied', 'unknown']
};

const requiredFields = [
  'schema_version', 'task_id', 'case_id', 'case_version', 'product_id', 'instance_id', 'owner', 'current_stage',
  'next_action', 'blocker', 'resolution_attempts', 'evidence_paths', 'source_records', 'package_status',
  'admission_status', 'run_authorized', 'run_status', 'artifact_status', 'failure_class', 'scorer_calibrated',
  'scoring_status', 'integrity_status', 'attribution_status', 'review_status', 'dashboard_sync_status',
  'acceptance_status', 'report_adjustment_status', 'task_ambiguous', 'score_conflict', 'cheating_confirmed',
  'current_effective_run_id', 'attempts', 'requires_user_action'
];

export function validateWorkItem(item) {
  const errors = [];
  if (!item || typeof item !== 'object' || Array.isArray(item)) return ['item must be an object'];
  for (const key of requiredFields) if (!(key in item)) errors.push(`missing ${key}`);
  if (item.schema_version !== '1.0.0') errors.push('schema_version must be 1.0.0');
  for (const key of ['task_id', 'case_id', 'owner', 'next_action']) if (typeof item[key] !== 'string' || !item[key].trim()) errors.push(`${key} must be a non-empty string`);
  for (const key of ['case_version', 'instance_id', 'blocker', 'current_effective_run_id']) if (!(item[key] === null || typeof item[key] === 'string')) errors.push(`${key} must be string or null`);
  for (const key of ['run_authorized', 'scorer_calibrated', 'task_ambiguous', 'score_conflict', 'cheating_confirmed', 'requires_user_action']) if (typeof item[key] !== 'boolean') errors.push(`${key} must be boolean`);
  if (item.official_human_review_required !== undefined && typeof item.official_human_review_required !== 'boolean') errors.push('official_human_review_required must be boolean when present');
  if (item.official_human_review_ref !== undefined && !(item.official_human_review_ref === null || typeof item.official_human_review_ref === 'string')) errors.push('official_human_review_ref must be string or null');
  if (item.official_human_review_required === true && (typeof item.official_human_review_ref !== 'string' || !item.official_human_review_ref.trim())) errors.push('official_human_review_ref is required when official_human_review_required is true');
  for (const key of Object.keys(enumValues)) if (!enumValues[key].includes(item[key])) errors.push(`${key} has invalid value`);
  if (item.dispatch_identity !== undefined) {
    const identity = item.dispatch_identity;
    if (!identity || typeof identity !== 'object' || Array.isArray(identity)
      || identity.identity_version !== 2
      || typeof identity.condition_id !== 'string' || !identity.condition_id.trim()
      || !Number.isSafeInteger(identity.repeat_index) || identity.repeat_index < 1
      || !/^[a-f0-9]{64}$/i.test(identity.run_configuration_sha256 || '')) errors.push('dispatch_identity must contain v2 condition, positive repeat index, and run configuration SHA-256');
  }
  if (item.product_id !== null && !Object.hasOwn(PRODUCT_DEVICE, item.product_id)) errors.push('product_id has no device route');
  for (const key of ['resolution_attempts', 'evidence_paths', 'source_records', 'attempts']) if (!Array.isArray(item[key])) errors.push(`${key} must be an array`);
  if (Array.isArray(item.resolution_attempts)) item.resolution_attempts.forEach((attempt, index) => {
    if (!attempt || !['preparation', 'admission', 'execution', 'transport', 'artifact', 'scorer', 'attribution', 'review', 'dashboard', 'other'].includes(attempt.category) || typeof attempt.action !== 'string' || !['succeeded', 'failed', 'partial'].includes(attempt.outcome) || !Array.isArray(attempt.evidence_paths)) errors.push(`resolution_attempts[${index}] is malformed`);
  });
  if (Array.isArray(item.attempts)) item.attempts.forEach((attempt, index) => {
    if (!attempt || typeof attempt.run_id !== 'string' || !['current', 'historical', 'superseded', 'invalid', 'diagnostic'].includes(attempt.classification) || typeof attempt.status !== 'string' || !Array.isArray(attempt.evidence_paths)) errors.push(`attempts[${index}] is malformed`);
  });
  if (item.current_effective_run_id && !item.attempts?.some(attempt => attempt.run_id === item.current_effective_run_id && attempt.classification === 'current')) errors.push('current_effective_run_id must refer to exactly a current attempt');
  if (item.cheating_confirmed && item.integrity_status !== 'cheating_confirmed') errors.push('cheating_confirmed requires integrity_status=cheating_confirmed');
  if (item.cheating_confirmed && item.scoring_status === 'scored' && item.report_adjustment_status === 'applied' && item.raw_score_ref == null) errors.push('raw_score_ref is required when a cheating report adjustment is applied');
  if (item.experiment_lifecycle !== undefined) errors.push(...validateExperimentLifecycle(item.experiment_lifecycle, item.product_id));
  return errors;
}

export function validateExperimentLifecycle(lifecycle, productId = null) {
  const errors = [];
  if (!lifecycle || typeof lifecycle !== 'object' || Array.isArray(lifecycle)) return ['experiment_lifecycle must be an object'];
  if (!['pilot', 'exploratory', 'formal', 'diagnostic'].includes(lifecycle.run_class)) errors.push('experiment_lifecycle.run_class is invalid');
  if (!EXPERIMENT_STAGES.includes(lifecycle.stage)) errors.push('experiment_lifecycle.stage is invalid');
  if (typeof lifecycle.formal_admission_approved !== 'boolean') errors.push('experiment_lifecycle.formal_admission_approved must be boolean');
  if (!(lifecycle.formal_approval_ref === null || typeof lifecycle.formal_approval_ref === 'string')) errors.push('experiment_lifecycle.formal_approval_ref must be string or null');
  if (!(lifecycle.allowlist_ref === null || typeof lifecycle.allowlist_ref === 'string')) errors.push('experiment_lifecycle.allowlist_ref must be string or null');
  if (lifecycle.policy_version !== undefined && lifecycle.policy_version !== ADMISSION_POLICY_VERSION) errors.push(`experiment_lifecycle.policy_version must be ${ADMISSION_POLICY_VERSION}`);
  if (lifecycle.policy_version === ADMISSION_POLICY_VERSION || lifecycle.run_class === 'formal' || lifecycle.admission_checklist !== undefined) {
    errors.push(...validateAdmissionChecklist(lifecycle.admission_checklist, lifecycle.run_class, lifecycle.gates || {}).map(error => `experiment_lifecycle.${error}`));
  }
  if (lifecycle.result_record !== undefined) errors.push(...validateResultRecord(lifecycle.result_record).map(error => `experiment_lifecycle.${error}`));

  if (!lifecycle.gates || typeof lifecycle.gates !== 'object' || Array.isArray(lifecycle.gates)) errors.push('experiment_lifecycle.gates must be an object');
  else {
    for (const stage of EXPERIMENT_STAGES) {
      const gate = lifecycle.gates[stage];
      if (!gate || typeof gate !== 'object' || !GATE_STATES.includes(gate.status) || typeof gate.owner !== 'string' || !gate.owner.trim() || typeof gate.next_action !== 'string' || !gate.next_action.trim() || !Array.isArray(gate.evidence_paths)) {
        errors.push(`experiment_lifecycle.gates.${stage} is malformed`);
        continue;
      }
      if (gate.status === 'not_applicable' && (typeof gate.rationale !== 'string' || !gate.rationale.trim())) errors.push(`${stage} not_applicable requires a rationale`);
      if (gate.status === 'passed' && gate.evidence_paths.length === 0) errors.push(`${stage} passed requires evidence_paths`);
    }
    for (let i = 0; i < EXPERIMENT_STAGES.length; i++) {
      const stage = EXPERIMENT_STAGES[i];
      const gate = lifecycle.gates[stage];
      if (!gate || !GATE_STATES.includes(gate.status)) continue;
      if (gate.status === 'passed' && EXPERIMENT_STAGES.slice(0, i).some(previous => !['passed', 'not_applicable'].includes(lifecycle.gates[previous]?.status))) {
        errors.push(`${stage} cannot pass before all earlier lifecycle gates pass or are not_applicable`);
      }
    }
    if (lifecycle.gates.S7_formal_admission?.status === 'passed') {
      if (lifecycle.formal_admission_approved !== true || typeof lifecycle.formal_approval_ref !== 'string' || !lifecycle.formal_approval_ref.trim()) errors.push('S7 passed requires recorded primary approval');
      if (typeof lifecycle.allowlist_ref !== 'string' || !lifecycle.allowlist_ref.trim()) errors.push('S7 passed requires a frozen allowlist_ref');
    }
    const stageIndex = EXPERIMENT_STAGES.indexOf(lifecycle.stage);
    if (stageIndex > 0 && EXPERIMENT_STAGES.slice(0, stageIndex).some(previous => !['passed', 'not_applicable'].includes(lifecycle.gates[previous]?.status))) {
      errors.push(`current lifecycle stage ${lifecycle.stage} has an incomplete predecessor gate`);
    }
  }

  const contract = lifecycle.collection_contract;
  if (!contract || typeof contract !== 'object' || !Array.isArray(contract.required_fields) || !Array.isArray(contract.optional_fields) || !contract.product_capabilities || typeof contract.product_capabilities !== 'object' || Array.isArray(contract.product_capabilities) || typeof contract.missing_evidence_impact !== 'string' || !contract.missing_evidence_impact.trim()) {
    errors.push('experiment_lifecycle.collection_contract is incomplete');
  } else {
    if (!contract.required_fields.length) errors.push('collection_contract.required_fields must declare at least one required field');
    const declaredFields = new Set([...contract.required_fields, ...contract.optional_fields]);
    if (!Object.keys(contract.product_capabilities).length) errors.push('collection_contract.product_capabilities must declare each planned product');
    if (productId && !Object.hasOwn(contract.product_capabilities, productId)) errors.push(`collection_contract must include ${productId}`);
    for (const [product, fieldCapabilities] of Object.entries(contract.product_capabilities)) {
      if (!fieldCapabilities || typeof fieldCapabilities !== 'object' || Array.isArray(fieldCapabilities)) {
        errors.push(`collection_contract capabilities for ${product} must map evidence fields to capture status`);
        continue;
      }
      for (const field of declaredFields) if (!['available', 'partial', 'unavailable', 'unknown'].includes(fieldCapabilities[field])) errors.push(`collection_contract capability for ${product}.${field} is missing or invalid`);
    }
    if (lifecycle.gates?.S7_formal_admission?.status === 'passed') {
      for (const [product, fieldCapabilities] of Object.entries(contract.product_capabilities)) {
        for (const field of contract.required_fields) if (fieldCapabilities?.[field] !== 'available') errors.push(`S7 cannot pass: required evidence ${product}.${field} is not available`);
      }
    }
  }

  if (!Array.isArray(lifecycle.transfer_steps)) errors.push('experiment_lifecycle.transfer_steps must be an array');
  else {
    if (lifecycle.transfer_steps.length !== TRANSFER_STEPS.length) errors.push(`experiment_lifecycle.transfer_steps must contain ${TRANSFER_STEPS.length} ordered steps`);
    let priorComplete = true;
    lifecycle.transfer_steps.forEach((step, index) => {
      const expected = TRANSFER_STEPS[index];
      if (!step || step.name !== expected || !TRANSFER_STATES.includes(step.status) || !Array.isArray(step.evidence_paths) || typeof step.owner !== 'string' || !step.owner.trim() || typeof step.next_action !== 'string' || !step.next_action.trim()) {
        errors.push(`experiment_lifecycle.transfer_steps[${index}] is malformed or out of order`);
        priorComplete = false;
        return;
      }
      if (step.status === 'passed' && step.evidence_paths.length === 0) errors.push(`transfer step ${expected} passed requires evidence_paths`);
      if (step.status === 'not_applicable' && (typeof step.rationale !== 'string' || !step.rationale.trim())) errors.push(`transfer step ${expected} not_applicable requires a rationale`);
      if (step.status === 'passed' && !priorComplete) errors.push(`transfer step ${expected} cannot pass before prior steps pass or are not_applicable`);
      priorComplete = ['passed', 'not_applicable'].includes(step.status);
    });
  }
  return errors;
}

const RESULT_STATUSES = ['not_applicable', 'pending', 'reported', 'blocked', 'unknown'];
const nullableNumber = value => value === null || (typeof value === 'number' && Number.isFinite(value));
function validateResultRecord(record) {
  const errors = [];
  if (!record || typeof record !== 'object' || Array.isArray(record)) return ['result_record must be an object'];
  if (record.schema_version !== 'evaluation-results-v1') errors.push('result_record.schema_version is invalid');
  if (typeof record.run_ref !== 'string' || !record.run_ref.trim()) errors.push('result_record.run_ref is required');
  for (const section of ['official_score', 'mechanism_score', 'efficiency_stability', 'anomaly_attribution']) {
    const part = record[section];
    if (!part || typeof part !== 'object' || !RESULT_STATUSES.includes(part.status)) { errors.push(`result_record.${section} is malformed`); continue; }
    if (!Array.isArray(part.evidence_paths)) errors.push(`result_record.${section}.evidence_paths must be an array`);
  }
  for (const [section, fields] of Object.entries({ official_score: ['raw_score', 'max_score'], mechanism_score: ['raw_score', 'max_score'], efficiency_stability: ['elapsed_ms', 'retry_count', 'token_count'] })) {
    const part = record[section];
    if (!part || typeof part !== 'object') continue;
    for (const field of fields) if (!nullableNumber(part[field])) errors.push(`result_record.${section}.${field} must be a finite number or null`);
  }
  if (record.mechanism_score && !Array.isArray(record.mechanism_score.dimensions)) errors.push('result_record.mechanism_score.dimensions must be an array');
  if (record.anomaly_attribution && !['none_observed', 'agent', 'harness', 'tool_environment', 'task', 'scorer', 'evaluation_process', 'transport', 'integrity', 'unknown'].includes(record.anomaly_attribution.layer)) errors.push('result_record.anomaly_attribution.layer is invalid');
  return errors;
}

function evidencePresent(item, repoRoot) {
  const lifecycle = item.experiment_lifecycle;
  const lifecycleRefs = lifecycle ? [
    ...Object.values(lifecycle.gates || {}).flatMap(gate => gate?.evidence_paths || []),
    ...(lifecycle.transfer_steps || []).flatMap(step => step?.evidence_paths || []),
    ...(lifecycle.formal_approval_ref ? [lifecycle.formal_approval_ref] : []),
    ...(lifecycle.allowlist_ref ? [lifecycle.allowlist_ref] : [])
  ] : [];
  const refs = [...(item.evidence_paths || []), ...(item.source_records || []), ...(item.attempts || []).flatMap(a => a.evidence_paths || []), ...(item.resolution_attempts || []).flatMap(a => a.evidence_paths || []), ...lifecycleRefs];
  const missing = [];
  for (const ref of new Set(refs)) {
    if (typeof ref !== 'string' || !ref) { missing.push(String(ref)); continue; }
    if (isAbsolute(ref)) { missing.push(ref); continue; }
    const full = resolve(repoRoot, ref);
    const rel = relative(repoRoot, full);
    if (rel.startsWith('..') || isAbsolute(rel) || !existsSync(full)) { missing.push(ref); continue; }
    try { realpathSync(full); } catch { missing.push(ref); }
  }
  return { count: new Set(refs).size, missing };
}

function lifecycleSummary(lifecycle) {
  if (!lifecycle) return null;
  const nextGate = EXPERIMENT_STAGES.find(stage => !['passed', 'not_applicable'].includes(lifecycle.gates?.[stage]?.status));
  const nextTransfer = (lifecycle.transfer_steps || []).find(step => !['passed', 'not_applicable'].includes(step.status));
  return {
    run_class: lifecycle.run_class || null,
    stage: lifecycle.stage || null,
    next_gate: nextGate ? { stage: nextGate, status: lifecycle.gates?.[nextGate]?.status || 'missing' } : null,
    next_transfer_step: nextTransfer ? { name: nextTransfer.name || null, status: nextTransfer.status || 'missing' } : null,
    formal_admission_approved: lifecycle.formal_admission_approved === true,
    formal_approval_ref: lifecycle.formal_approval_ref || null,
    allowlist_ref: lifecycle.allowlist_ref || null
  };
}

function repeatedFailedAttempts(item, category) {
  return (item.resolution_attempts || []).filter(a => a.category === category && a.outcome === 'failed').length;
}

function blockedForOwner(item, category, action, message) {
  if (repeatedFailedAttempts(item, category) >= MAX_SAME_FAILURE_ATTEMPTS) {
    return { action: 'request_owner_or_user_decision', stage: 'blocked', requiresUser: true, reason: `${message}; ${MAX_SAME_FAILURE_ATTEMPTS} reasonable attempts failed, so no automatic retry` };
  }
  return { action, stage: item.current_stage, requiresUser: Boolean(item.requires_user_action), reason: message };
}

export function nextAction(item) {
  if (item.cheating_confirmed || item.integrity_status === 'cheating_confirmed') {
    if (item.report_adjustment_status !== 'applied') return { action: 'preserve_raw_score_apply_report_zero', stage: 'scoring', requiresUser: false, reason: 'Confirmed integrity violation: preserve raw score and record report score 0 separately.' };
    if (item.official_human_review_required === true && item.review_status !== 'complete') return { action: 'complete_officially_required_human_review', stage: 'review', requiresUser: true, reason: 'The linked official rule explicitly requires human review; preserve the raw score and inspect source evidence.' };
    if (item.review_status === 'pending') return { action: 'complete_required_independent_review', stage: 'review', requiresUser: false, reason: 'Complete the applicable independent machine/AI evidence review; no blanket human-review gate applies.' };
    if (item.review_status === 'blocked') return { action: 'resolve_integrity_evidence_or_review_blocker', stage: 'review', requiresUser: true, reason: 'An evidence or review blocker remains; do not claim the integrity audit is complete.' };
    if (item.dashboard_sync_status !== 'synced') return { action: 'sync_integrity_adjustment_to_dashboard', stage: 'dashboard_sync', requiresUser: false, reason: 'Keep raw and adjusted report scores side by side.' };
    if (item.acceptance_status !== 'accepted') return { action: 'submit_for_primary_acceptance', stage: 'acceptance', requiresUser: false, reason: 'Execution owner cannot accept its own integrity outcome.' };
    return { action: 'complete', stage: 'complete', requiresUser: false, reason: 'Integrity result, evidence, dashboard, and primary acceptance are complete.' };
  }

  if (item.task_ambiguous || item.admission_status === 'excluded') {
    if (item.admission_status !== 'excluded') return { action: 'exclude_current_case_version', stage: 'excluded', requiresUser: false, reason: 'Material task/scoring ambiguity blocks this version from comparison; do not rerun to resolve it.' };
    if (item.dashboard_sync_status !== 'synced') return { action: 'sync_exclusion_and_preserve_history', stage: 'dashboard_sync', requiresUser: false, reason: 'Record the exclusion and retain historical attempts separately.' };
    if (item.acceptance_status !== 'accepted') return { action: 'submit_exclusion_for_primary_acceptance', stage: 'acceptance', requiresUser: false, reason: 'Primary conversation must accept the exclusion record.' };
    return { action: 'complete', stage: 'complete', requiresUser: false, reason: 'Evidence-backed exclusion is synced and accepted.' };
  }

  if (item.score_conflict || item.scoring_status === 'conflict') return { action: 'reconcile_raw_and_report_score_sources', stage: 'scoring', requiresUser: true, reason: 'Keep each historical score unchanged; resolve the conflict with cited sources before accepting a conclusion.' };
  if (item.run_status === 'not_run' && item.experiment_lifecycle) {
    const life = item.experiment_lifecycle;
    const requiredGate = life.run_class === 'formal' ? 'S7_formal_admission'
      : life.run_class === 'exploratory' ? 'S5_single_product_pilot'
        : 'S4_endpoint_preflight';
    const checklistRequired = life.policy_version === ADMISSION_POLICY_VERSION || life.run_class === 'formal' || life.admission_checklist !== undefined;
    const checklistReady = !checklistRequired || admissionChecklistReady(life.admission_checklist, requiredGate);
    const requiredEvidenceReady = life.run_class !== 'formal' || Object.values(life.collection_contract?.product_capabilities || {}).every(capabilities =>
      (life.collection_contract?.required_fields || []).every(field => capabilities?.[field] === 'available'));
    if (!checklistReady || life.gates?.[requiredGate]?.status !== 'passed' || (life.run_class === 'formal' && (life.formal_admission_approved !== true || !life.formal_approval_ref || !life.allowlist_ref || !requiredEvidenceReady))) return {
      action: 'complete_experiment_lifecycle_gate_before_run', stage: 'admission', requiresUser: life.run_class === 'formal' || item.requires_user_action,
      reason: `${life.run_class} run is not authorized past ${requiredGate}${checklistReady ? '' : ' and its R7 admission checklist'}; complete and evidence the applicable prerequisite before dispatch.`
    };
  }
  if (item.package_status !== 'prepared') return blockedForOwner(item, 'preparation', 'prepare_case_inputs_prompt_scorer_and_environment', 'Package preparation is incomplete.');
  if (item.admission_status !== 'admitted') return blockedForOwner(item, 'admission', 'complete_admission_and_calibration_review', 'Case admission is not complete.');
  if (item.run_status === 'not_run') return item.run_authorized
    ? { action: 'transfer_verify_hash_and_start_authorized_run', stage: 'execution', requiresUser: false, reason: `Route to ${PRODUCT_DEVICE[item.product_id] || 'evaluation owner'}; verify the frozen package and allowlist before starting.` }
    : { action: 'complete_preflight_and_obtain_run_authorization', stage: 'execution', requiresUser: Boolean(item.requires_user_action), reason: 'No run exists; complete device-specific preflight and authorization before dispatch.' };
  if (['reserved', 'running', 'unknown'].includes(item.run_status)) return {
    action: 'reconcile_actual_run_state_before_any_repeat', stage: 'execution', requiresUser: true,
    reason: `Run status is ${item.run_status}; verify the actual product/session state and reconcile the existing reservation before considering any rerun. Rerun authorization alone cannot release this gate.`
  };
  if (item.run_status === 'failed' || item.run_status === 'blocked') {
    if (item.failure_class === 'product' && (item.artifact_status === 'valid' || item.failure_evaluable === true)) {
      if (!item.scorer_calibrated) return blockedForOwner(item, 'scorer', 'calibrate_scorer_for_product_failure_contract', 'A product failure must be scored only by a calibrated contract/checker.');
      if (item.scoring_status !== 'scored' && item.scoring_status !== 'not_applicable') return { action: 'score_product_failure_and_attribute_without_rerun', stage: 'scoring', requiresUser: false, reason: 'Evidence supports a product-side failure; score under the task contract and do not rerun just to seek success.' };
    } else {
      const category = item.failure_class === 'transport' ? 'transport' : 'execution';
      const action = item.run_authorized ? 'repair_failure_then_create_new_run' : 'resolve_run_authorization_or_execution_blocker';
      return blockedForOwner(item, category, action, `Run failure class is ${item.failure_class || 'unknown'}; keep the old attempt and diagnose before any new run.`);
    }
  }
  if (item.run_status === 'completed' && (item.artifact_status === 'awaiting' || ['not_expected', 'returned', 'unknown'].includes(item.artifact_status))) return blockedForOwner(item, 'artifact', 'recover_artifacts_and_evidence_for_existing_run', 'Run finished but required artifact/evidence is not yet verified.');
  if (item.artifact_status === 'unassociated') return { action: 'resolve_unique_run_session_artifact_association', stage: 'artifact_recovery', requiresUser: false, reason: 'Do not score or infer failure until the artifact is uniquely associated.' };
  if (item.artifact_status === 'invalid' && item.failure_class === 'transport') return blockedForOwner(item, 'transport', 'repair_transfer_and_reverify_hash_same_run', 'Transport/recovery defect: repair transfer first; do not rerun a valid product task.');
  if (item.artifact_status === 'invalid' && item.failure_class !== 'product') return { action: 'classify_delivery_boundary_and_recover_or_invalidate', stage: 'artifact_recovery', requiresUser: false, reason: 'Determine whether the defect is transfer, product delivery, or scorer parsing before rerun.' };
  if (item.artifact_status !== 'valid' && item.scoring_status !== 'not_applicable') return { action: 'verify_artifact_validity_before_scoring', stage: 'artifact_recovery', requiresUser: false, reason: 'No valid artifact is established; unknown is not zero.' };
  if (item.scoring_status === 'error' || item.failure_class === 'scorer') return blockedForOwner(item, 'scorer', 'version_fix_calibrate_scorer_then_rescore_same_artifact', 'Scoring error is an evaluation-side issue; retain the old score and rescore the same artifact after calibration.');
  if (item.scoring_status === 'not_scored' || item.scoring_status === 'blocked') {
    if (!item.scorer_calibrated) return blockedForOwner(item, 'scorer', 'calibrate_scorer_before_scoring', 'A valid artifact is available but scoring is not ready.');
    return { action: 'score_existing_artifact_on_evaluation_side', stage: 'scoring', requiresUser: false, reason: 'Score a uniquely associated valid artifact locally; do not rerun the product.' };
  }
  if (item.scoring_status === 'scored' && item.integrity_status === 'integrity_review') return { action: 'resolve_integrity_evidence_before_report_conclusion', stage: 'review', requiresUser: true, reason: 'A concrete integrity concern remains unresolved; do not adjust to zero without proof.' };
  if (item.scoring_status === 'scored' && item.attribution_status !== 'complete' && item.attribution_status !== 'not_applicable') return { action: 'attribute_result_and_explain_competing_causes', stage: 'attribution', requiresUser: false, reason: 'Score exists; continue attribution using the required evidence and alternatives.' };
  if (item.attribution_status === 'complete' && item.review_status === 'pending') return { action: 'complete_required_independent_review', stage: 'review', requiresUser: false, reason: 'Attribution is not accepted as closed until required independent review is complete.' };
  if (['complete', 'not_required'].includes(item.review_status) && item.dashboard_sync_status === 'pending') return { action: 'sync_result_status_scores_exceptions_and_evidence', stage: 'dashboard_sync', requiresUser: false, reason: 'Review is complete; synchronize the authoritative display and evidence links.' };
  if (item.dashboard_sync_status === 'synced' && item.acceptance_status === 'not_submitted') return { action: 'submit_complete_work_item_for_primary_acceptance', stage: 'acceptance', requiresUser: false, reason: 'All execution-side work is ready for main-conversation review.' };
  if (item.acceptance_status === 'submitted') return { action: 'wait_for_primary_acceptance_or_changes', stage: 'acceptance', requiresUser: true, reason: 'Submitted work is pending primary acceptance; do not self-close.' };
  if (item.acceptance_status === 'changes_requested') return { action: 'address_primary_review_feedback', stage: item.current_stage, requiresUser: false, reason: 'Resume from the requested changes and rerun the state check.' };
  if (item.acceptance_status === 'accepted') {
    const ready = item.dashboard_sync_status === 'synced' && (item.scoring_status === 'not_applicable' || item.scoring_status === 'scored') && ['complete', 'not_applicable'].includes(item.attribution_status) && ['complete', 'not_required'].includes(item.review_status);
    return ready ? { action: 'complete', stage: 'complete', requiresUser: false, reason: 'Required scoring, attribution, review, dashboard sync, and primary acceptance are complete.' } : { action: 'repair_incomplete_acceptance_record', stage: 'acceptance', requiresUser: false, reason: 'Acceptance alone cannot close a work item while required evidence or synchronization is incomplete.' };
  }
  if (item.requires_user_action) return { action: 'request_user_or_admin_action', stage: 'blocked', requiresUser: true, reason: item.blocker || 'External action is required.' };
  return { action: 'reconcile_inconsistent_work_item_state', stage: 'blocked', requiresUser: false, reason: 'State fields do not identify a safe next transition; inspect linked evidence and update the record.' };
}

export function evaluateBundle(bundle, repoRoot = process.cwd()) {
  const errors = [];
  if (!bundle || typeof bundle !== 'object' || !Array.isArray(bundle.items)) return { errors: ['bundle must contain an items array'], decisions: [], batch: { status: 'invalid' } };
  const ids = new Set();
  const decisions = bundle.items.map(item => {
    const validationErrors = validateWorkItem(item);
    if (ids.has(item?.task_id)) validationErrors.push(`duplicate task_id ${item.task_id}`);
    if (item?.task_id) ids.add(item.task_id);
    const evidence = evidencePresent(item || {}, repoRoot);
    if (evidence.missing.length) validationErrors.push(`missing evidence references: ${evidence.missing.join(', ')}`);
    const action = validationErrors.length ? { action: 'repair_work_item_record', stage: 'blocked', requiresUser: false, reason: 'Machine state or evidence references are invalid.' } : nextAction(item);
    return { task_id: item?.task_id || null, case_id: item?.case_id || null, product_id: item?.product_id || null, instance_id: item?.instance_id || null, owner: item?.owner || null, stored_stage: item?.current_stage || null, experiment_lifecycle: lifecycleSummary(item?.experiment_lifecycle), recommended_stage: action.stage, next_action: action.action, reason: action.reason, blocker: item?.blocker || null, requires_user_action: action.requiresUser, completed: action.action === 'complete', evidence_ref_count: evidence.count, validation_errors: validationErrors };
  });
  const open = decisions.filter(x => !x.completed);
  const actionable = open.filter(x => !x.requires_user_action);
  const blocked = open.filter(x => x.requires_user_action || x.validation_errors.length);
  const status = decisions.length === 0 ? 'empty_queue' : open.length === 0 ? 'complete' : actionable.length ? 'continue_required' : 'blocked_for_user';
  return { errors, decisions, batch: { status, item_count: decisions.length, completed_count: decisions.filter(x => x.completed).length, actionable_count: actionable.length, blocked_count: blocked.length, continue_required: status === 'continue_required', may_pause: status === 'complete' || status === 'blocked_for_user' } };
}

function cli(argv) {
  const inputIndex = argv.indexOf('--input');
  if (inputIndex < 0 || !argv[inputIndex + 1]) throw new Error('usage: node advance-work-items.mjs --input <bundle.json> [--root <repo-root>]');
  const inputPath = resolve(argv[inputIndex + 1]);
  const parseJson = path => JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  const input = statSync(inputPath).isDirectory()
    ? { items: readdirSync(inputPath).filter(name => name.toLowerCase().endsWith('.json')).sort().map(name => parseJson(resolve(inputPath, name))).flatMap(value => Array.isArray(value.items) ? value.items : [value]) }
    : parseJson(inputPath);
  const rootIndex = argv.indexOf('--root');
  const repoRoot = rootIndex >= 0 ? resolve(argv[rootIndex + 1]) : resolve(dirname(fileURLToPath(import.meta.url)), '../..');
  const result = evaluateBundle(input, repoRoot);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
  if (result.decisions.some(item => item.validation_errors.length)) process.exitCode = 1;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try { cli(process.argv.slice(2)); } catch (error) { console.error(error.message); process.exitCode = 2; }
}
