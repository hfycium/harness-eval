import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {openEvaluationDispatchLedger} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const root = resolve(import.meta.dirname, '../../../');
const runId = 'W1-20261218-DSH-E7-r1';
const evidenceRef = 'runs/review/work-items/dsh-e7-dispatch-attempt-20261218.md';
const evidencePath = resolve(root, evidenceRef);
const evidenceSha256 = createHash('sha256').update(await readFile(evidencePath)).digest('hex');
const ledger = openEvaluationDispatchLedger();
try {
  const current = ledger.getClaim(runId);
  if (!current || current.executionState !== 'running') throw new Error('claim_missing_or_not_running');
  ledger.appendEvent(runId, 'runner_blocked_before_product_request', {
    evidence_ref: evidenceRef,
    evidence_sha256: evidenceSha256,
    reason: 'Runner rejected BOM in generated case.json before Docker/container or model request; continuing the same D13 identity after metadata normalization.',
    product_request_sent: false,
    run_id_reused_for_same_authorized_arm: true,
  });
  console.log(JSON.stringify({runId, state: current.executionState, evidenceRef, evidenceSha256, productRequestSent: false}));
} finally {
  ledger.close();
}
