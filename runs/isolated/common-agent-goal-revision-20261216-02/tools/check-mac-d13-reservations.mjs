import { readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const base = new URL('../', import.meta.url);
const identities = JSON.parse(readFileSync(new URL('./results/mac-d13-identities.json', base), 'utf8'));
const ledgerPath = `${process.env.LOCALAPPDATA}\\HarnessEval\\evaluation-dispatch-ledger.sqlite`;
const db = new DatabaseSync(ledgerPath, { readOnly: true });
const terminal = new Set(['completed', 'failed', 'not_started']);
const rows = [];
try {
  for (const expected of identities.rows) {
    const claim = db.prepare('SELECT run_id,identity_key,identity_status,identity_json FROM evaluation_dispatch_claims WHERE run_id=?').get(expected.run_id);
    const sameIdentityClaims = db.prepare('SELECT run_id,identity_key,identity_status FROM evaluation_dispatch_claims WHERE identity_key=? ORDER BY created_at,run_id').all(expected.identity_key);
    const events = claim ? db.prepare('SELECT event,details_json FROM evaluation_dispatch_events WHERE run_id=? ORDER BY seq').all(expected.run_id) : [];
    let state = 'missing';
    const reconciliation = [...events].reverse().find(event => event.event === 'execution_state_reconciled');
    if (reconciliation) {
      const detail = JSON.parse(reconciliation.details_json);
      if (terminal.has(detail.state)) state = detail.state;
    }
    if (state === 'missing' && events.some(event => event.event === 'product_starting')) state = 'running';
    if (state === 'missing' && events.some(event => ['unique_run_reserved', 'authorized_rerun_reserved'].includes(event.event))) state = 'reserved';
    const exact = Boolean(claim && claim.run_id === expected.run_id && claim.identity_key === expected.identity_key && claim.identity_status === 'known' && sameIdentityClaims.length === 1 && sameIdentityClaims[0].run_id === expected.run_id);
    rows.push({
      product_id: expected.product_id,
      arm: expected.arm,
      run_id: expected.run_id,
      identity_key: expected.identity_key,
      exact_single_claim: exact,
      execution_state: state,
      events: events.map(event => event.event),
      can_start_without_reconciliation: exact && state === 'reserved' && events.filter(event => event.event === 'product_starting').length === 0,
    });
  }
} finally { db.close(); }

const report = {
  schema_version: 'mac-d13-reservation-readonly-check-v1',
  task_id: 'W1-MAC-GOAL-REVISION-AUTH-01',
  experiment_id: 'CE-GOAL-REVISION-001',
  ledger_path: ledgerPath,
  read_only: true,
  checked_at: new Date().toISOString(),
  rows,
  all_six_unique_reserved: rows.length === 6 && rows.every(row => row.exact_single_claim && row.execution_state === 'reserved' && row.can_start_without_reconciliation),
};
writeFileSync(new URL('./results/mac-d13-final-check.json', base), `${JSON.stringify(report, null, 2)}\n`);
process.stdout.write(`${JSON.stringify({ ledger_path: ledgerPath, all_six_unique_reserved: report.all_six_unique_reserved, rows: rows.map(({ product_id, arm, run_id, exact_single_claim, execution_state, events }) => ({ product_id, arm, run_id, exact_single_claim, execution_state, events })) }, null, 2)}\n`);
