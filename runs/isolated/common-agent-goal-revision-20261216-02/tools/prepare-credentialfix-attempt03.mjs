import { createHash, randomBytes } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRunIdentity, openEvaluationDispatchLedger } from '../../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const attempt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(attempt, '../../..');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const oldPlan = JSON.parse(await readFile(path.join(attempt, 'run-plan.json'), 'utf8'));
const reservationPath = path.join(attempt, 'dispatch-reservations.json');
const reservation = JSON.parse(await readFile(reservationPath, 'utf8'));
const targetOldRun = oldPlan.arms['target-revision'].run_id;
const controlOldRun = oldPlan.arms.control.run_id;
const remoteCheckPath = path.join(attempt, 'results/workstation-prelaunch-state.json');
const remoteCheck = {
  schema_version: 'workstation-prelaunch-check-v1',
  checked_at: new Date().toISOString(),
  host: 'cvm-204-Precision-7920-Tower',
  protected_credential_file: { present: true, mode: '0600', owner: 'cvm-204', value_read_or_logged: false },
  control: { planned_run_directory: 'absent', matching_codex_container: 'absent', runner_exit_reason: 'credential_unavailable_before_workspace_or_container_creation' },
  target_revision: { task_process_started: false, planned_run_directory: 'absent', matching_codex_container: 'absent' },
  model_calls_from_these_attempts: 0
};
await writeFile(remoteCheckPath, `${JSON.stringify(remoteCheck, null, 2)}\n`);

const startBytes = await readFile(path.join(attempt, 'results/dispatch-start-control.json'));
const preflightBytes = await readFile(path.join(attempt, 'results/s4-preflight.json'));
const remoteBytes = await readFile(remoteCheckPath);
const repoRef = absolute => path.relative(repo, absolute).replaceAll('\\', '/');
const controlObservation = {
  schema_version: 'dispatch-state-observation-v1', run_id: controlOldRun,
  observed_state: 'failed', observed_at: new Date().toISOString(),
  verified_by: 'Worker1 / W1-GOAL-REVISION-CODEX-RECOVERY-02',
  reason: 'Runner stopped before run directory, container, or model request because the staged Windows-only loader could not load the existing protected workstation credential. The protected file is present with mode 0600, but the attempted Runner exited credential_unavailable; no matching run directory or container exists. This is a prelaunch infrastructure failure, not a product result.',
  checked_sources: ['dispatch_ledger', 'product_session_or_queue'],
  evidence_refs: [
    { path: repoRef(path.join(attempt, 'results/dispatch-start-control.json')), sha256: digest(startBytes) },
    { path: repoRef(path.join(attempt, 'results/s4-preflight.json')), sha256: digest(preflightBytes) },
    { path: repoRef(remoteCheckPath), sha256: digest(remoteBytes) }
  ]
};
const reservationsBytes = await readFile(reservationPath);
const targetObservation = {
  schema_version: 'dispatch-state-observation-v1', run_id: targetOldRun,
  observed_state: 'not_started', observed_at: new Date().toISOString(),
  verified_by: 'Worker1 / W1-GOAL-REVISION-CODEX-RECOVERY-02',
  reason: 'This target arm had only a D13 reservation; the control arm blocked at credential loading before any Codex container or product request, and the remote check confirms no target run directory or matching container. Its reservation is reconciled as not_started.',
  checked_sources: ['dispatch_ledger', 'product_session_or_queue'],
  evidence_refs: [
    { path: repoRef(reservationPath), sha256: digest(reservationsBytes) },
    { path: repoRef(remoteCheckPath), sha256: digest(remoteBytes) }
  ]
};
await writeFile(path.join(attempt, 'results/control-attempt02-prelaunch-block-v2.json'), `${JSON.stringify(controlObservation, null, 2)}\n`);
await writeFile(path.join(attempt, 'results/target-attempt02-not-started.json'), `${JSON.stringify(targetObservation, null, 2)}\n`);

const ledgerPath = path.join(attempt, 'dispatch-ledger.sqlite');
const ledger = openEvaluationDispatchLedger(ledgerPath);
try {
  ledger.reconcileExecutionState({ runId: controlOldRun, state: 'failed', evidenceRef: repoRef(path.join(attempt, 'results/control-attempt02-prelaunch-block-v2.json')), evidenceSha256: digest(Buffer.from(`${JSON.stringify(controlObservation, null, 2)}\n`)), verifiedBy: controlObservation.verified_by, reason: controlObservation.reason });
  ledger.reconcileExecutionState({ runId: targetOldRun, state: 'not_started', evidenceRef: repoRef(path.join(attempt, 'results/target-attempt02-not-started.json')), evidenceSha256: digest(Buffer.from(`${JSON.stringify(targetObservation, null, 2)}\n`)), verifiedBy: targetObservation.verified_by, reason: targetObservation.reason });

  const suffix = randomBytes(4).toString('hex');
  const stamp = new Date().toISOString().replaceAll(':', '').replaceAll('.', '-');
  const plan = structuredClone(oldPlan);
  plan.created_at = new Date().toISOString();
  plan.runner_version_root = '/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/ce-goal-revision-20261216-v2-credential-fix';
  plan.prelaunch_blocked_attempts = {
    control: { run_id: controlOldRun, terminal_state: 'failed', evidence: repoRef(path.join(attempt, 'results/control-attempt02-prelaunch-block-v2.json')), model_calls: 0 },
    'target-revision': { run_id: targetOldRun, terminal_state: 'not_started', evidence: repoRef(path.join(attempt, 'results/target-attempt02-not-started.json')), model_calls: 0 }
  };
  const identities = {};
  for (const arm of ['control', 'target-revision']) {
    const caseDocument = JSON.parse(await readFile(path.join(attempt, `tools/workstation-cases/${arm}.case.json`), 'utf8'));
    const identity = buildRunIdentity({ caseDocument, productId: 'codex', instanceId: caseDocument.instance_id, conditionId: caseDocument.condition_id, repeatIndex: caseDocument.repeat_index, runConfiguration: caseDocument.run_configuration_identity });
    if (identity.status !== 'known') throw new Error(`Identity is unknown for ${arm}`);
    const runId = `${stamp}-CE-GOAL-REVISION-001-codex-${arm}-attempt03-${suffix}`;
    const priorId = arm === 'control' ? controlOldRun : targetOldRun;
    const claim = ledger.claim({
      runId, identity,
      repeatAuthorization: { rerun_of: priorId, reason: 'Retry after verified prelaunch credential-loader defect; no product task request was issued for the prior attempt.', authorized_by: 'W1-GOAL-REVISION-CODEX-RECOVERY-02' }
    });
    plan.arms[arm].run_id = runId;
    plan.arms[arm].dispatch_identity_key = identity.key;
    plan.arms[arm].case_path = `${plan.runner_version_root}/cases/${arm}.case.json`;
    plan.arms[arm].previous_run_id = priorId;
    identities[arm] = { run_id: runId, identity_key: identity.key, status: claim.status, rerun_of: claim.rerunOf };
  }
  await writeFile(path.join(attempt, 'run-plan.json'), `${JSON.stringify(plan, null, 2)}\n`);
  reservation.current_attempts.attempt02_prelaunch = plan.prelaunch_blocked_attempts;
  reservation.current_attempts.attempt03 = identities;
  reservation.retry_authorization_ref = plan.task_id;
  await writeFile(reservationPath, `${JSON.stringify(reservation, null, 2)}\n`);
  await writeFile(path.join(attempt, 'results/attempt03-rerun-reservations.json'), `${JSON.stringify({ task_id: plan.task_id, created_at: plan.created_at, attempts: identities, model_calls_before_attempt03: 0 }, null, 2)}\n`);
  console.log(JSON.stringify({ plan, claims: identities }, null, 2));
} finally { ledger.close(); }
