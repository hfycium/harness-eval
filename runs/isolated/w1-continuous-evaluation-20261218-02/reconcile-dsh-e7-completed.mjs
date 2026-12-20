import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {openEvaluationDispatchLedger} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const root = resolve(import.meta.dirname, '../../../');
const runId = 'W1-20261218-DSH-E7-r1';
const evidenceRef = 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-E7/W1-20261218-DSH-E7-r1/run.json';
const evidenceBytes = await readFile(resolve(root, evidenceRef));
const evidenceSha256 = createHash('sha256').update(evidenceBytes).digest('hex');
const ledger = openEvaluationDispatchLedger();
try {
  const result = ledger.reconcileExecutionState({
    runId,
    state: 'completed',
    evidenceRef,
    evidenceSha256,
    verifiedBy: 'Worker1',
    reason: 'One DSH E7 task completed under the reserved identity; run.json records exit 0, not timed out, and both expected artifacts were collected. Product semantic scores are recorded separately from this execution state.',
  });
  console.log(JSON.stringify({...result, evidenceSha256}));
} finally {
  ledger.close();
}
