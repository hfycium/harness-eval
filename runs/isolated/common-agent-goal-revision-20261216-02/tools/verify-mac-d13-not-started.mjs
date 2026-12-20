import { readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';

const base = new URL('../', import.meta.url);
const identities = JSON.parse(readFileSync(new URL('./results/mac-d13-identities.json', base), 'utf8'));
const evidence = JSON.parse(readFileSync(new URL('./results/mac-d13-not-started-reconciliation.json', base), 'utf8'));
const allowlist = JSON.parse(readFileSync(new URL('./mac-run-allowlist-current.json', base), 'utf8'));
const db = new DatabaseSync(`${process.env.LOCALAPPDATA}\\HarnessEval\\evaluation-dispatch-ledger.sqlite`, { readOnly: true });
const rows = [];
try {
  for (const expected of identities.rows) {
    const claims = db.prepare('SELECT run_id,identity_key,identity_status FROM evaluation_dispatch_claims WHERE identity_key=?').all(expected.identity_key);
    const events = db.prepare('SELECT event,details_json FROM evaluation_dispatch_events WHERE run_id=? ORDER BY seq').all(expected.run_id);
    const last = [...events].reverse().find(event => event.event === 'execution_state_reconciled');
    const detail = last ? JSON.parse(last.details_json) : null;
    const row = evidence.results.find(item => item.run_id === expected.run_id);
    const active = allowlist.arms.find(item => item.run_id === expected.run_id);
    rows.push({
      product_id: expected.product_id,
      arm: expected.arm,
      run_id: expected.run_id,
      one_exact_identity_claim: claims.length === 1 && claims[0].run_id === expected.run_id && claims[0].identity_key === expected.identity_key && claims[0].identity_status === 'known',
      no_product_starting_event: !events.some(event => event.event === 'product_starting'),
      ledger_terminal_state: detail?.state ?? 'missing',
      ledger_evidence_ref: detail?.evidence_ref ?? null,
      ledger_evidence_sha256: detail?.evidence_sha256 ?? null,
      current_run_authorized: active?.run_authorized ?? null,
      current_execution_state: active?.d13_execution_state ?? null,
      checks_pass: Boolean(claims.length === 1 && claims[0].run_id === expected.run_id && claims[0].identity_key === expected.identity_key && claims[0].identity_status === 'known' && !events.some(event => event.event === 'product_starting') && detail?.state === 'not_started' && detail?.evidence_sha256 === evidence.evidence_sha256 && active?.run_authorized === false && active?.d13_execution_state === 'not_started')
    });
  }
} finally { db.close(); }
const result = {
  schema_version: 'mac-d13-not-started-verification-v1',
  task_id: 'W1-MAC-GOAL-REVISION-AUTH-01',
  experiment_id: 'CE-GOAL-REVISION-001',
  read_only: true,
  ledger_path: `${process.env.LOCALAPPDATA}\\HarnessEval\\evaluation-dispatch-ledger.sqlite`,
  verified_at: new Date().toISOString(),
  evidence_ref: 'runs/isolated/common-agent-goal-revision-20261216-02/results/mac-d13-not-started-reconciliation.json',
  rows,
  all_six_terminal_not_started_and_closed: rows.length === 6 && rows.every(row => row.checks_pass)
};
writeFileSync(new URL('./results/mac-d13-not-started-verification.json', base), `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ all_six_terminal_not_started_and_closed: result.all_six_terminal_not_started_and_closed, rows }, null, 2));
