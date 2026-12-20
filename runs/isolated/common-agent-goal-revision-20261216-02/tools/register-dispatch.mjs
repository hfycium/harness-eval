import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRunIdentity, openEvaluationDispatchLedger } from '../../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const attemptDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(attemptDir, '../../..');
const previousRunRef = 'runs/isolated/common-agent-goal-revision-20261216-01/results/workstation-return/codex/control';
const ledgerPath = path.join(attemptDir, 'dispatch-ledger.sqlite');
const identities = JSON.parse(readFileSync(path.join(attemptDir, 'dispatch-identities.json'), 'utf8'));
const plan = JSON.parse(readFileSync(path.join(attemptDir, 'run-plan.json'), 'utf8'));
const controlCase = JSON.parse(readFileSync(path.join(attemptDir, 'tools/workstation-cases/control.case.json'), 'utf8'));
const targetCase = JSON.parse(readFileSync(path.join(attemptDir, 'tools/workstation-cases/target-revision.case.json'), 'utf8'));
const priorRunPath = path.join(projectRoot, previousRunRef, 'run.json');
const priorRun = JSON.parse(readFileSync(priorRunPath, 'utf8'));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const identityFor = (caseDocument, config = caseDocument.run_configuration_identity) => buildRunIdentity({
  caseDocument, productId: 'codex', instanceId: caseDocument.instance_id,
  conditionId: caseDocument.condition_id, repeatIndex: caseDocument.repeat_index,
  runConfiguration: config
});

if (priorRun.run_id !== plan.prior_control_run_id || priorRun.execution?.status !== 'completed'
  || priorRun.submission?.status !== 'unconfirmed' || priorRun.artifacts?.[0]?.collection_status !== 'missing') {
  throw new Error('Previous Codex control record does not match the reviewed terminal-delivery-error state.');
}
if (priorRun.task?.task_id !== 'CE-GOAL-REVISION-001'
  || priorRun.product?.product_id !== 'codex'
  || priorRun.model_condition?.requested_model !== 'deepseek-v4.1-flash-1017'
  || priorRun.model_condition?.reasoning_effort !== 'high'
  || priorRun.task?.inputs?.[0]?.sha256 !== controlCase.product_input_sha256['orders.csv']
  || JSON.stringify(priorRun.task?.turn_prompt_sha256) !== JSON.stringify(controlCase.prompt_turn_sha256)) {
  throw new Error('Previous run does not map to the frozen control package/model conditions.');
}
const oldEventsPath = path.join(projectRoot, previousRunRef, 'events.jsonl');
const oldStderrPath = path.join(projectRoot, previousRunRef, 'stderr.log');
const eventsText = readFileSync(oldEventsPath, 'utf8');
const stderrText = readFileSync(oldStderrPath, 'utf8');
if (!eventsText.includes('bwrap: No permissions to create a new namespace')
  || !eventsText.includes('"type":"turn.completed"')
  || !stderrText.includes('Failed to write file /workspace/outputs/final_orders.csv')) {
  throw new Error('Previous run evidence does not establish the observed bwrap and missing-delivery anomaly.');
}
const priorConfig = structuredClone(controlCase.run_configuration_identity);
priorConfig.container.inner_sandbox_mode = 'codex-default-sandbox-on-resume';
const priorIdentity = identityFor(controlCase, priorConfig);
if (priorIdentity.status !== 'known') throw new Error('Prior run identity cannot be reconstructed.');
const currentControlIdentity = identityFor(controlCase);
const currentTargetIdentity = identityFor(targetCase);
if (currentControlIdentity.key !== identities.identities.control.key || currentTargetIdentity.key !== identities.identities['target-revision'].key) {
  throw new Error('Frozen dispatch identities differ from their case documents.');
}
const observation = {
  schema_version: 'dispatch-state-observation-v1',
  run_id: priorRun.run_id,
  observed_state: 'failed',
  observed_at: new Date().toISOString(),
  verified_by: 'Worker1 / W1-GOAL-REVISION-CODEX-RECOVERY-02',
  reason: 'The prior Codex process reached terminal exit, but the requested final deliverable was not submitted: resumed CLI shell commands consistently failed because bwrap could not create a user namespace, and run.json records final_orders.csv missing. This is an adapter/container delivery failure, not a mechanism score or product-content failure.',
  evidence_refs: [
    `${previousRunRef}/run.json`, `${previousRunRef}/events.jsonl`, `${previousRunRef}/stderr.log`,
    `${previousRunRef}/workspace/inputs/orders.csv`,
    'runs/isolated/common-agent-goal-revision-20261216-02/results/prior-container-state.txt'
  ].map(relative => {
    const full = path.join(projectRoot, relative);
    return { path: relative.replaceAll('\\', '/'), sha256: sha(readFileSync(full)) };
  })
};
const observationPath = path.join(attemptDir, 'results/prior-run-state-observation.json');
writeFileSync(observationPath, `${JSON.stringify(observation, null, 2)}\n`, 'utf8');
let priorState;
{
  const ledger = openEvaluationDispatchLedger(ledgerPath);
  try {
    if (!ledger.getClaim(priorRun.run_id)) ledger.claim({ runId: priorRun.run_id, identity: priorIdentity });
    priorState = ledger.getClaim(priorRun.run_id)?.executionState;
  } finally { ledger.close(); }
}
if (priorState !== 'failed') {
  const reconcile = spawnSync(process.execPath, [
    path.join(projectRoot, 'automation开发/workflow/reconcile-dispatch-state.mjs'),
    '--run-id', priorRun.run_id,
    '--evidence', path.relative(projectRoot, observationPath).replaceAll('\\', '/')
  ], { cwd: projectRoot, encoding: 'utf8', env: { ...process.env, HARNESS_EVAL_DISPATCH_LEDGER_PATH: ledgerPath } });
  if (reconcile.status !== 0) throw new Error(`Prior run state reconciliation failed: ${reconcile.stderr}${reconcile.stdout}`);
}

const ledger = openEvaluationDispatchLedger(ledgerPath);
try {
  const priorClaim = ledger.getClaim(priorRun.run_id);
  if (priorClaim?.executionState !== 'failed') throw new Error(`Prior claim is not reconciled: ${priorClaim?.executionState}`);
  const controlClaim = ledger.claim({
    runId: plan.arms.control.run_id,
    identity: currentControlIdentity
  });
  const targetClaim = ledger.claim({ runId: plan.arms['target-revision'].run_id, identity: currentTargetIdentity });
  const claims = { prior: priorClaim, control: controlClaim, target: targetClaim };
  writeFileSync(path.join(attemptDir, 'dispatch-reservations.json'), `${JSON.stringify({
    schema_version: 'dispatch-reservations-v1', task_id: plan.task_id,
    ledger_path: path.relative(projectRoot, ledgerPath).replaceAll('\\', '/'),
    previous_attempt: { run_id: priorRun.run_id, identity_key: priorIdentity.key, terminal_state: priorClaim.executionState, evidence_path: path.relative(projectRoot, observationPath).replaceAll('\\', '/') },
    current_attempts: {
      control: { run_id: plan.arms.control.run_id, identity_key: currentControlIdentity.key, claim: controlClaim.status, previous_run_id: priorRun.run_id, explicit_retry_authorization_ref: plan.task_id, distinct_run_config_reason: 'Codex resume sandbox invocation corrected; outer isolation and paired task/model conditions unchanged.' },
      'target-revision': { run_id: plan.arms['target-revision'].run_id, identity_key: currentTargetIdentity.key, claim: targetClaim.status }
    },
    retry_authorization_ref: plan.task_id,
    identity_note: 'The previous per-arm case ID is normalized to dataset_task_id CE-GOAL-REVISION-001; arm is condition_id, with same frozen input/prompt/scorer and repeat_index=1. The D13 identity has a different run-configuration fingerprint because the prior resume fell back to Codex internal bwrap while the corrected run uses the already verified L6 container-bypass mode; the corrected control is linked to the prior run through previous_run_id and the explicit task authorization.'
  }, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify({
    previous: { run_id: priorRun.run_id, state: priorClaim.executionState, prior_identity_key: priorIdentity.key },
    control: { run_id: plan.arms.control.run_id, status: controlClaim.status, previous_run_id: priorRun.run_id, identity_key: controlClaim.identityKey },
    target: { run_id: plan.arms['target-revision'].run_id, status: targetClaim.status, identity_key: targetClaim.identityKey }
  }, null, 2));
} finally { ledger.close(); }

