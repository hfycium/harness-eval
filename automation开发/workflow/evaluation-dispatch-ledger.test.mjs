import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildRunIdentity, buildRunConfigurationIdentity, effectiveRunConfiguration, openEvaluationDispatchLedger, DispatchGateError } from './evaluation-dispatch-ledger.mjs';

const h = char => char.repeat(64);
function sample(overrides = {}) {
  return {
    case_id: 'case-a', benchmark_source_version: 'benchmark-1', case_version: 'adapt-1',
    product_input_sha256: { 'inputs/a.csv': h('a'), 'inputs/b.xlsx': h('b') },
    prompt_sha256: h('c'),
    scorer: { revision: 'scorer-1', sha256: h('d'), calibration_sha256: h('e') },
    output_contract: { files: ['result.xlsx'], points: [{ id: 'p1', max: 1 }] },
    ...overrides
  };
}
const config = overrides => ({ product_id: 'dsh', entry_id: 'dsh-cli', model: 'model-a', reasoning_effort: 'high', ...overrides });
function identity(overrides = {}) {
  return buildRunIdentity({ caseDocument: sample(), productId: 'dsh', instanceId: 'tc1', conditionId: 'normal', repeatIndex: 1, runConfiguration: config(), ...overrides });
}
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'evaluation-dispatch-ledger-'));
  const path = join(dir, 'ledger.sqlite');
  const ledger = openEvaluationDispatchLedger(path);
  t.after(() => { try { ledger.close(); } catch {} rmSync(dir, { recursive: true, force: true }); });
  return { ledger, path };
}
function reconcile(ledger, runId, state = 'completed') {
  return ledger.reconcileExecutionState({ runId, state, evidenceRef: `runs/automation/${runId}/run.json`, evidenceSha256: h('f'), verifiedBy: 'test-verifier', reason: 'fixture terminal evidence' });
}

test('canonical identity ignores wrapper paths but includes benchmark/case, product, input, prompt, condition, repeat and config', () => {
  const first = identity();
  const rewrapped = identity({ caseDocument: sample({ wrapper_root: 'runs/batch-2/wrapper', product_input_sha256: { 'runs/wrapper-v2/inputs/a.csv': h('a'), 'runs/wrapper-v2/inputs/b.xlsx': h('b') } }) });
  assert.equal(first.status, 'known');
  assert.equal(first.key, rewrapped.key);
  assert.notEqual(first.key, identity({ productId: 'codex' }).key);
  assert.notEqual(first.key, identity({ conditionId: 'fault' }).key);
  assert.notEqual(first.key, identity({ repeatIndex: 2 }).key);
  assert.notEqual(first.key, identity({ runConfiguration: config({ model: 'model-b' }) }).key);
  assert.notEqual(first.key, identity({ runConfiguration: effectiveRunConfiguration(config(), { profile: 'reasoning-high', timeoutSeconds: 300 }) }).key);
  assert.notEqual(first.key, identity({ caseDocument: sample({ case_version: 'adapt-2' }) }).key);
  assert.notEqual(first.key, identity({ caseDocument: sample({ benchmark_source_version: 'benchmark-2' }) }).key);
  assert.notEqual(first.key, identity({ caseDocument: sample({ prompt_sha256: h('f') }) }).key);
  assert.equal(buildRunConfigurationIdentity(config({ api_key: 'secret-a' })), buildRunConfigurationIdentity(config({ api_key: 'secret-b' })));
});

test('cross-product same case is legal; same product/case under different condition or repeat is a distinct claim', t => {
  const { ledger } = fixture(t);
  ledger.claim({ runId: 'normal-1', identity: identity() });
  assert.equal(ledger.claim({ runId: 'fault-1', identity: identity({ conditionId: 'fault' }) }).status, 'unique_reserved');
  assert.equal(ledger.claim({ runId: 'normal-2', identity: identity({ repeatIndex: 2 }) }).status, 'unique_reserved');
  assert.equal(ledger.claim({ runId: 'codex-normal-1', identity: identity({ productId: 'codex', runConfiguration: config({ product_id: 'codex' }) }) }).status, 'unique_reserved');
});

test('a rerun authorization cannot override a reserved or running prior claim', t => {
  const { ledger } = fixture(t);
  const id = identity();
  ledger.claim({ runId: 'run-1', identity: id });
  const auth = { rerun_of: 'run-1', reason: 'verified retry', authorized_by: 'Primary reviewer' };
  assert.throws(() => ledger.claim({ runId: 'run-2', identity: id, repeatAuthorization: auth }), error => error.code === 'RUN_STATE_RECONCILIATION_REQUIRED' && error.details.unresolved[0].state === 'reserved');
  ledger.appendEvent('run-1', 'product_starting');
  assert.throws(() => ledger.claim({ runId: 'run-2', identity: id, repeatAuthorization: auth }), error => error.code === 'RUN_STATE_RECONCILIATION_REQUIRED' && error.details.unresolved[0].state === 'running');
  reconcile(ledger, 'run-1', 'completed');
  assert.equal(ledger.claim({ runId: 'run-2', identity: id, repeatAuthorization: auth }).status, 'authorized_rerun');
});

test('a rerun authorization cannot override an unknown prior execution state', t => {
  const { ledger } = fixture(t);
  const id = identity();
  ledger.claim({ runId: 'unknown-run', identity: id });
  const db = new DatabaseSync(ledger.databasePath);
  db.prepare('DELETE FROM evaluation_dispatch_events WHERE run_id=?').run('unknown-run');
  db.close();
  assert.equal(ledger.getClaim('unknown-run').executionState, 'unknown');
  assert.throws(() => ledger.claim({
    runId: 'run-after-unknown', identity: id,
    repeatAuthorization: { rerun_of: 'unknown-run', reason: 'retry', authorized_by: 'reviewer' }
  }), error => error.code === 'RUN_STATE_RECONCILIATION_REQUIRED' && error.details.unresolved[0].state === 'unknown');
});

test('terminal prior identity is still duplicate without explicit rerun authorization', t => {
  const { ledger } = fixture(t);
  const id = identity();
  ledger.claim({ runId: 'run-1', identity: id });
  reconcile(ledger, 'run-1', 'failed');
  assert.throws(() => ledger.claim({ runId: 'run-2', identity: id }), error => error.code === 'DUPLICATE_RUN');
  const rerun = ledger.claim({ runId: 'run-2', identity: id, repeatAuthorization: { rerun_of: 'run-1', reason: 'adapter defect fix', authorized_by: 'Primary reviewer' } });
  assert.equal(rerun.status, 'authorized_rerun');
  assert.equal(rerun.rerunOf, 'run-1');
});

test('missing condition, repeat or config cannot be overridden for product execution', t => {
  const { ledger } = fixture(t);
  let index = 0;
  for (const candidate of [
    identity({ conditionId: null }),
    identity({ repeatIndex: null }),
    identity({ runConfiguration: null })
  ]) {
    assert.equal(candidate.status, 'identity_unknown');
    assert.throws(() => ledger.claim({ runId: `unknown-${++index}`, identity: candidate, unknownAuthorization: { reason: 'diagnostic', authorized_by: 'reviewer' } }), error => error.code === 'IDENTITY_UNKNOWN');
  }
});

test('an old v1 ledger match is preserved and blocks until identity scope is reconciled', t => {
  const dir = mkdtempSync(join(tmpdir(), 'evaluation-dispatch-v1-'));
  const path = join(dir, 'ledger.sqlite');
  const first = openEvaluationDispatchLedger(path);
  const id = identity();
  const legacyFields = Object.fromEntries(Object.entries(id.fields).filter(([key]) => !['identity_version', 'condition_id', 'repeat_index', 'run_configuration_sha256'].includes(key)));
  const db = new DatabaseSync(path);
  db.prepare('INSERT INTO evaluation_dispatch_claims(run_id,identity_key,identity_status,identity_json,rerun_of,authorization_json,created_at) VALUES(?,?,?,?,?,?,?)')
    .run('legacy-run', id.legacyKey, 'known', JSON.stringify(legacyFields), null, null, new Date().toISOString());
  db.prepare('INSERT INTO evaluation_dispatch_events(run_id,event,details_json,created_at) VALUES(?,?,?,?)')
    .run('legacy-run', 'unique_run_reserved', '{}', new Date().toISOString());
  db.close(); first.close();
  const ledger = openEvaluationDispatchLedger(path);
  try {
    assert.throws(() => ledger.claim({ runId: 'new-run', identity: id }), error => error.code === 'LEGACY_IDENTITY_RECONCILIATION_REQUIRED');
    assert.ok(ledger.getClaim('legacy-run'));
  } finally { ledger.close(); rmSync(dir, { recursive: true, force: true }); }
});

test('two ledger connections serialize the condition/repeat scoped check and reservation', t => {
  const dir = mkdtempSync(join(tmpdir(), 'evaluation-dispatch-concurrency-'));
  const path = join(dir, 'ledger.sqlite');
  const first = openEvaluationDispatchLedger(path);
  const second = openEvaluationDispatchLedger(path);
  const id = identity();
  try {
    first.claim({ runId: 'parallel-1', identity: id });
    assert.throws(() => second.claim({ runId: 'parallel-2', identity: id }), error => error.code === 'RUN_STATE_RECONCILIATION_REQUIRED');
    assert.equal(second.claim({ runId: 'parallel-condition', identity: identity({ conditionId: 'alternate' }) }).status, 'unique_reserved');
  } finally { first.close(); second.close(); rmSync(dir, { recursive: true, force: true }); }
});
