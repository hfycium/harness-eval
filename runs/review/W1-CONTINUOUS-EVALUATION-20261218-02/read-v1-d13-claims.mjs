import { openEvaluationDispatchLedger } from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const ledger = openEvaluationDispatchLedger();
try {
  for (const runId of [
    'W1-20261219-CODEX-V1-refund-batch-r1',
    'W1-20261219-DSH-V1-refund-batch-r1'
  ]) console.log(JSON.stringify(ledger.getClaim(runId), null, 2));
} finally {
  ledger.close();
}
