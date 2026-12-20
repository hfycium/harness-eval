import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRunIdentity, openEvaluationDispatchLedger } from '../../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const attemptDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(attemptDir, '../../..');
const arm = process.argv[2];
if (!['control', 'target-revision'].includes(arm)) throw new Error('Choose control or target-revision.');
const plan = JSON.parse(await readFile(path.join(attemptDir, 'run-plan.json'), 'utf8'));
const caseDocument = JSON.parse(await readFile(path.join(attemptDir, `tools/workstation-cases/${arm}.case.json`), 'utf8'));
const identity = buildRunIdentity({
  caseDocument, productId: 'codex', instanceId: caseDocument.instance_id,
  conditionId: caseDocument.condition_id, repeatIndex: caseDocument.repeat_index,
  runConfiguration: caseDocument.run_configuration_identity
});
if (identity.status !== 'known' || identity.key !== plan.arms[arm].dispatch_identity_key) throw new Error('Run identity differs from the frozen plan.');
const ledger = openEvaluationDispatchLedger(path.join(attemptDir, 'dispatch-ledger.sqlite'));
try {
  const result = ledger.startClaim({ runId: plan.arms[arm].run_id, identity });
  const receipt = { schema_version: 'dispatch-start-receipt-v1', arm, run_id: result.runId, identity_key: identity.key, status: result.status, started_at: new Date().toISOString(), authorization_ref: plan.task_id };
  await writeFile(path.join(attemptDir, `results/dispatch-start-${arm}.json`), `${JSON.stringify(receipt, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(receipt, null, 2));
} finally { ledger.close(); }
