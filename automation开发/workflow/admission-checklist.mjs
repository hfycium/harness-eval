export const ADMISSION_POLICY_VERSION = 'worker5-r7-v1.0';

const rows = [
  ['A1', 'mandatory', 'S1_design', 'Expected divergence is preregistered.'],
  ['A2', 'mandatory', 'S1_design', 'Saturation evidence is available for the task family.'],
  ['A3', 'mandatory', 'S1_design', 'Process discrimination metrics are preregistered.'],
  ['A4', 'recommended', 'S1_design', 'Sibling-task measurement relationship is stated.'],
  ['B1', 'mandatory', 'S1_design', 'A normal comparison condition exists.'],
  ['B2', 'mandatory', 'S1_design', 'Injected failure condition and trigger evidence are defined.'],
  ['B3', 'mandatory', 'S1_design', 'Non-triggered fault treatment is defined.'],
  ['B4', 'mandatory', 'S1_design', 'Run order plan matches the number and type of products.'],
  ['C1', 'mandatory', 'S3_scorer_calibration', 'Applicable positive, key-negative, no-op, and missing-evidence vectors pass.'],
  ['C2', 'mandatory', 'S3_scorer_calibration', 'Scorer/rubric revisions and denominators are frozen.'],
  ['C3', 'mandatory', 'S3_scorer_calibration', 'Missing evidence remains unknown/unscorable, not zero.'],
  ['C4', 'mandatory', 'S3_scorer_calibration', 'Judge/rubric review arrangement matches the scoring method.'],
  ['D1', 'mandatory', 'S1_design', 'Minimum evidence is obtainable through the selected entry point.'],
  ['D2', 'mandatory', 'S2_local_preparation', 'Evidence collection inventory is frozen.'],
  ['D3', 'mandatory', 'S2_local_preparation', 'Answers, evaluator, truth and blind keys are outside product-readable paths.'],
  ['D4', 'recommended', 'S2_local_preparation', 'Runner and collector versions and source hashes are recorded.'],
  ['E1', 'mandatory', 'S2_local_preparation', 'Inputs, exact prompts, output contract and SHA-256 manifest are frozen.'],
  ['E2', 'mandatory', 'S2_local_preparation', 'Environment snapshot and dependency/image versions are recorded.'],
  ['E3', 'mandatory', 'S4_endpoint_preflight', 'Network egress status is recorded as blocked, allowed or unknown.'],
  ['E4', 'mandatory', 'S4_endpoint_preflight', 'Each product instance gets a fresh session, directory and run ID.'],
  ['F1', 'mandatory', 'S1_design', 'Earliest evidence-backed deviation path is specified.'],
  ['F2', 'mandatory', 'S1_design', 'Model, harness, tool environment, task, scorer, process and unknown hypotheses are listed.'],
  ['F3', 'mandatory', 'S1_design', 'Six outcome forms and their treatments are preregistered.'],
  ['F4', 'recommended', 'S1_design', 'A follow-up probe for competing explanations is preregistered.'],
  ['G1', 'mandatory', 'S4_endpoint_preflight', 'All prerequisite stages pass before entering the current tier.'],
  ['G2', 'mandatory', 'S4_endpoint_preflight', 'The current tier use is explicit; exploratory runs are unscored for official results.'],
  ['G3', 'mandatory', 'S4_endpoint_preflight', 'Run allowlist distinguishes comparison-scored and diagnostic-unscored work.'],
  ['G4', 'mandatory', 'S7_formal_admission', 'Promotion criteria to the next tier are preregistered.']
].map(([id, rule_type, gate, criterion]) => ({ id, rule_type, gate, criterion }));

const notApplicableByDefault = {
  pilot: {
    A2: 'Single-product technical pilot cannot estimate family-level saturation.',
    B1: 'Single-product pilot does not compare a normal-control Harness.',
    B4: 'Single-product pilot has no cross-product run ordering.',
    C1: 'Pilot is unscored; no official or mechanism score is emitted.',
    C2: 'Pilot is unscored; no reportable score revision is applied.',
    C4: 'No judge/rubric score is used in this technical pilot.',
    G4: 'No promotion is requested by this pilot.'
  },
  exploratory: {
    G4: 'Promotion is not requested by this exploratory run.'
  },
  formal: {},
  diagnostic: {
    A2: 'A diagnostic probe does not estimate family-level saturation.',
    B1: 'A single diagnostic probe does not compare a normal-control Harness.',
    B4: 'A single diagnostic probe has no cross-product run ordering.',
    C1: 'Diagnostic output is not scored.',
    C2: 'Diagnostic output is not scored.',
    C4: 'No judge/rubric score is used in this diagnostic probe.',
    G4: 'No promotion is requested by this diagnostic probe.'
  }
};

export const ADMISSION_CRITERIA = Object.freeze(rows);
const byId = new Map(rows.map(row => [row.id, row]));

export function admissionPolicyManifest() {
  return {
    policy_version: ADMISSION_POLICY_VERSION,
    mandatory_count: rows.filter(row => row.rule_type === 'mandatory').length,
    recommended_count: rows.filter(row => row.rule_type === 'recommended').length,
    items: rows.map(row => ({
      ...row,
      default_applicability_by_run_class: Object.fromEntries(['pilot', 'exploratory', 'formal', 'diagnostic'].map(runClass => [
        runClass,
        notApplicableByDefault[runClass][row.id] ? { applicability: 'not_applicable', rationale: notApplicableByDefault[runClass][row.id] }
          : conditionalByDefault[runClass]?.[row.id] ? { applicability: 'conditional', condition: conditionalByDefault[runClass][row.id] }
            : { applicability: 'required' }
      ]))
    }))
  };
}

export function instantiateAdmissionChecklist(runClass, { owner = 'unassigned' } = {}) {
  if (!['pilot', 'exploratory', 'formal', 'diagnostic'].includes(runClass)) throw new Error(`invalid run class: ${runClass}`);
  return {
    policy_version: ADMISSION_POLICY_VERSION,
    run_class: runClass,
    items: rows.map(row => {
      const rationale = notApplicableByDefault[runClass][row.id] ?? '';
      const applicability = rationale ? 'not_applicable' : (conditionalByDefault[runClass]?.[row.id] ? 'conditional' : 'required');
      return {
        id: row.id,
        rule_type: row.rule_type,
        gate: row.gate,
        criterion: row.criterion,
        applicability,
        status: rationale ? 'not_applicable' : 'pending',
        condition: conditionalByDefault[runClass]?.[row.id] ?? '',
        rationale,
        owner,
        next_action: rationale ? 'review the stated scope limit' : `complete ${row.id} before ${row.gate}`,
        evidence_paths: []
      };
    })
  };
}

const conditionalByDefault = {
  pilot: { B2: 'Only if the pilot deliberately injects a failure condition.', B3: 'Only if the pilot deliberately injects a failure condition.' },
  exploratory: {
    A2: 'Only if a comparable sibling-family saturation inventory is available.',
    B2: 'Only if this experiment deliberately injects a failure condition.',
    B3: 'Only if this experiment deliberately injects a failure condition.',
    B4: 'Only if at least two product/entry conditions are compared.',
    C1: 'If official or mechanism scores will be reported for this exploratory run.',
    C2: 'If official or mechanism scores will be reported for this exploratory run.',
    C4: 'If the applicable score uses a rubric or judge.',
    G4: 'If promotion to the next lifecycle tier is requested.'
  },
  formal: {
    B2: 'Only if this experiment deliberately injects a failure condition.',
    B3: 'Only if this experiment deliberately injects a failure condition.',
    B4: 'If multiple products/entries are in the frozen comparison matrix.',
    C4: 'If any reported score uses a rubric or judge.'
  },
  diagnostic: { B2: 'Only if the diagnostic deliberately injects a failure condition.', B3: 'Only if the diagnostic deliberately injects a failure condition.' }
};

export function validateAdmissionChecklist(checklist, runClass, gates = {}) {
  const errors = [];
  if (!checklist || typeof checklist !== 'object' || Array.isArray(checklist)) return ['admission_checklist is missing or malformed'];
  if (checklist.policy_version !== ADMISSION_POLICY_VERSION) errors.push(`admission_checklist.policy_version must be ${ADMISSION_POLICY_VERSION}`);
  if (checklist.run_class !== runClass) errors.push('admission_checklist.run_class must match experiment_lifecycle.run_class');
  if (!Array.isArray(checklist.items)) return [...errors, 'admission_checklist.items must be an array'];
  if (checklist.items.length !== rows.length) errors.push(`admission_checklist must contain exactly ${rows.length} criteria`);

  const found = new Set();
  for (const [index, item] of checklist.items.entries()) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) { errors.push(`admission_checklist.items[${index}] is malformed`); continue; }
    const def = byId.get(item.id);
    if (!def) { errors.push(`admission_checklist.items[${index}] has unknown id`); continue; }
    if (found.has(item.id)) errors.push(`admission_checklist has duplicate ${item.id}`);
    found.add(item.id);
    if (item.applicability === 'not_applicable') {
      if (typeof item.rationale !== 'string' || !item.rationale.trim()) errors.push(`${item.id} not_applicable requires a rationale`);
      if (item.status !== 'not_applicable') errors.push(`${item.id} not_applicable applicability requires not_applicable status`);
    } else if (!['required', 'conditional'].includes(item.applicability)) errors.push(`${item.id} applicability is invalid`);
    if (item.applicability === 'conditional' && (typeof item.condition !== 'string' || !item.condition.trim())) errors.push(`${item.id} conditional applicability requires a condition`);
    if (!['pending', 'passed', 'blocked', 'unknown', 'not_applicable'].includes(item.status)) errors.push(`${item.id} status is invalid`);
    if (item.status === 'passed' && (!Array.isArray(item.evidence_paths) || item.evidence_paths.length === 0)) errors.push(`${item.id} passed requires evidence_paths`);
    if (typeof item.owner !== 'string' || !item.owner.trim() || typeof item.next_action !== 'string' || !item.next_action.trim() || !Array.isArray(item.evidence_paths)) errors.push(`${item.id} owner, next_action, and evidence_paths are required`);
    if (item.status === 'not_applicable' && (item.applicability !== 'not_applicable' || typeof item.rationale !== 'string' || !item.rationale.trim())) errors.push(`${item.id} not_applicable status requires applicability and rationale`);
    if (item.rule_type !== undefined && item.rule_type !== def.rule_type) errors.push(`${item.id} rule_type conflicts with the R7 checklist`);
    if (item.gate !== undefined && item.gate !== def.gate) errors.push(`${item.id} gate conflicts with the R7 checklist`);
    const gatePassed = gates[def.gate]?.status === 'passed';
    if (gatePassed && def.rule_type === 'mandatory' && item.applicability !== 'not_applicable' && item.status !== 'passed') errors.push(`${def.gate} cannot pass: mandatory ${item.id} is ${item.status}`);
  }
  for (const row of rows) if (!found.has(row.id)) errors.push(`admission_checklist is missing ${row.id}`);
  return errors;
}

export function admissionChecklistReady(checklist, throughGate) {
  const gateOrder = ['S0_selection', 'S1_design', 'S2_local_preparation', 'S3_scorer_calibration', 'S4_endpoint_preflight', 'S5_single_product_pilot', 'S6_exploratory_comparison', 'S7_formal_admission', 'S8_formal_evaluation', 'S9_scoring_review'];
  if (!gateOrder.includes(throughGate)) return true;
  const lastIndex = gateOrder.indexOf(throughGate);
  const covered = new Set(gateOrder.slice(0, lastIndex + 1));
  return checklist?.items?.filter(item => byId.get(item.id)?.rule_type === 'mandatory' && covered.has(byId.get(item.id)?.gate))
    .every(item => item.applicability === 'not_applicable' ? item.status === 'not_applicable' && !!item.rationale?.trim() : item.status === 'passed' || item.status === 'not_applicable' && !!item.rationale?.trim()) ?? false;
}
