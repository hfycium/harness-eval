import { readFileSync, writeFileSync } from 'node:fs';
import { openEvaluationDispatchLedger } from '../../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const base = new URL('../', import.meta.url);
const identities = JSON.parse(readFileSync(new URL('./results/mac-d13-identities.json', base), 'utf8'));
const evidenceRef = 'runs/isolated/common-agent-goal-revision-20261216-02/results/mac-preflight-incoming/attempt01/status.md';
const evidenceSha256 = '209eee6524492b8fc200918ce3c1cb49e6cf814513ad9eda6d7e3da98de8ef5a';
const ledger = openEvaluationDispatchLedger();
const results = [];
try {
  for (const expected of identities.rows) {
    const claim = ledger.getClaim(expected.run_id);
    const same = ledger.getClaimsForIdentity({ status: 'known', key: expected.identity_key, legacyKey: expected.legacy_key });
    if (!claim || claim.identityStatus !== 'known' || claim.identityKey !== expected.identity_key || claim.executionState !== 'reserved'
      || same.length !== 1 || same[0].runId !== expected.run_id || claim.events.some(event => event.event === 'product_starting')) {
      results.push({ product_id: expected.product_id, arm: expected.arm, run_id: expected.run_id, status: 'blocked_unexpected_ledger_state', existing_state: claim?.executionState || 'missing', existing_identity_key: claim?.identityKey || null, events: claim?.events?.map(event => event.event) || [] });
      continue;
    }
    const reconciled = ledger.reconcileExecutionState({
      runId: expected.run_id,
      state: 'not_started',
      evidenceRef,
      evidenceSha256,
      verifiedBy: 'Worker1',
      reason: 'Mac operator SHA-verified status report confirms this arm stopped before product UI; no session, canary, input attachment, or prompt submission; no product_starting event in D13 ledger.',
    });
    const after = ledger.getClaim(expected.run_id);
    results.push({ product_id: expected.product_id, arm: expected.arm, run_id: expected.run_id, status: reconciled.state, execution_state_after: after.executionState, events_after: after.events.map(event => event.event) });
  }
} finally { ledger.close(); }

const record = {
  schema_version: 'mac-d13-not-started-reconciliation-v1',
  task_id: 'W1-MAC-GOAL-REVISION-AUTH-01',
  experiment_id: 'CE-GOAL-REVISION-001',
  ledger_path: ledger.databasePath,
  reconciled_at: new Date().toISOString(),
  evidence_ref: evidenceRef,
  evidence_sha256: evidenceSha256,
  reason: 'All six arms stopped before product UI because product-specific admission cards and exact canary instructions were absent. No task was submitted, no product failure inferred, no retry performed.',
  results,
  all_six_reconciled_not_started: results.length === 6 && results.every(row => row.status === 'not_started' && row.execution_state_after === 'not_started'),
};
writeFileSync(new URL('./results/mac-d13-not-started-reconciliation.json', base), `${JSON.stringify(record, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ ledger_path: record.ledger_path, all_six_reconciled_not_started: record.all_six_reconciled_not_started, results: results.map(({ product_id, arm, run_id, status, execution_state_after, events_after }) => ({ product_id, arm, run_id, status, execution_state_after, events_after })) }, null, 2)}\n`);
