import { readFileSync, writeFileSync } from 'node:fs';
import { buildRunIdentity, openEvaluationDispatchLedger } from '../../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const base = new URL('../', import.meta.url);
const identityRecordPath = new URL('./results/mac-d13-identities.json', base);
const identityRecord = JSON.parse(readFileSync(identityRecordPath, 'utf8'));
const caseRoot = new URL('./tools/workstation-cases/', base);
const ledger = openEvaluationDispatchLedger();
const results = [];
try {
  for (const row of identityRecord.rows) {
    const caseDocument = JSON.parse(readFileSync(new URL(`${row.arm}.case.json`, caseRoot), 'utf8'));
    const identity = buildRunIdentity({
      caseDocument,
      productId: row.product_id,
      instanceId: row.instance_id,
      conditionId: row.condition_id,
      repeatIndex: row.repeat_index,
      runConfiguration: row.run_configuration,
    });
    if (identity.status !== 'known' || identity.key !== row.identity_key) {
      results.push({ product_id: row.product_id, arm: row.arm, run_id: row.run_id, status: 'blocked_identity_mismatch', identity_status: identity.status, expected_identity_key: row.identity_key, actual_identity_key: identity.key || null, missing: identity.missing || [] });
      continue;
    }
    try {
      const claim = ledger.claim({ runId: row.run_id, identity });
      results.push({ product_id: row.product_id, arm: row.arm, run_id: row.run_id, identity_key: identity.key, status: claim.status, execution_state: ledger.getClaim(row.run_id)?.executionState });
    } catch (error) {
      results.push({ product_id: row.product_id, arm: row.arm, run_id: row.run_id, identity_key: identity.key, status: 'blocked', error_code: error.code || 'ERROR', message: error.message, details: error.details || {} });
    }
  }
} finally {
  ledger.close();
}

const report = {
  schema_version: 'mac-d13-dispatch-check-v1',
  task_id: 'W1-MAC-GOAL-REVISION-AUTH-01',
  experiment_id: 'CE-GOAL-REVISION-001',
  authorization_ref: 'runs/isolated/common-agent-goal-revision-20261216-02/mac-run-authorization-W1-MAC-GOAL-REVISION-AUTH-01.json',
  ledger_path: ledger.databasePath,
  checked_at: new Date().toISOString(),
  policy: 'No rerun authorization was supplied. Existing reserved/running/unknown and terminal claims are not overridden.',
  results,
};
writeFileSync(new URL('./results/mac-d13-dispatch-check.json', base), `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ ledger_path: report.ledger_path, results: results.map(({ product_id, arm, run_id, status, execution_state, error_code }) => ({ product_id, arm, run_id, status, execution_state, error_code })) }, null, 2)}\n`);
