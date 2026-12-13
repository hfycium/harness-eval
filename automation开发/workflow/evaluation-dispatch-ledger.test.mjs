import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { buildRunIdentity, openEvaluationDispatchLedger, DispatchGateError } from './evaluation-dispatch-ledger.mjs';

const h = char => char.repeat(64);
function sample(overrides = {}) {
  return {
    case_id: 'case-a', benchmark_source_version: 'benchmark-1', adaptation: { version: 'adapt-1' },
    product_input_sha256: { 'inputs/a.csv': h('a'), 'inputs/b.xlsx': h('b') },
    prompt_sha256: h('c'),
    scorer: { revision: 'scorer-1', sha256: h('d'), calibration_sha256: h('e') },
    output_contract: { files: ['result.xlsx'], points: [{ id: 'p1', max: 1 }] },
    ...overrides
  };
}
function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'evaluation-dispatch-ledger-'));
  const ledger = openEvaluationDispatchLedger(join(dir, 'ledger.sqlite'));
  t.after(() => { ledger.close(); rmSync(dir, { recursive: true, force: true }); });
  return ledger;
}

test('canonical identity ignores wrapper paths but includes case, product, instance and score inputs', () => {
  const first = buildRunIdentity({ caseDocument: sample(), productId: 'dsh', instanceId: 'candidate-01' });
  const second = buildRunIdentity({ caseDocument: { ...sample(), wrapper_root: 'runs/batch-2/wrapper' }, productId: 'dsh', instanceId: 'candidate-01' });
  const rewrapped = buildRunIdentity({ caseDocument: sample({ product_input_sha256: { 'runs/wrapper-v2/inputs/a.csv': h('a'), 'runs/wrapper-v2/inputs/b.xlsx': h('b') } }), productId: 'dsh', instanceId: 'candidate-01' });
  assert.equal(first.status, 'known');
  assert.equal(first.key, second.key);
  assert.equal(first.key, rewrapped.key);
  assert.notEqual(first.key, buildRunIdentity({ caseDocument: sample(), productId: 'codex', instanceId: 'candidate-01' }).key);
  assert.notEqual(first.key, buildRunIdentity({ caseDocument: sample({ prompt_sha256: h('f') }), productId: 'dsh', instanceId: 'candidate-01' }).key);
});

test('exact identity is blocked across claims unless prior run is explicitly authorized', t => {
  const ledger = fixture(t);
  const identity = buildRunIdentity({ caseDocument: sample(), productId: 'dsh', instanceId: 'candidate-01' });
  assert.equal(ledger.claim({ runId: 'run-1', identity }).status, 'unique_reserved');
  assert.throws(() => ledger.claim({ runId: 'run-2', identity }), error => error instanceof DispatchGateError && error.code === 'DUPLICATE_RUN' && error.details.priorRunIds[0] === 'run-1');
  const rerun = ledger.claim({ runId: 'run-2', identity, repeatAuthorization: { rerun_of: 'run-1', reason: 'Scorer defect correction', authorized_by: 'Primary reviewer' } });
  assert.equal(rerun.status, 'authorized_rerun');
  assert.equal(rerun.rerunOf, 'run-1');
});

test('missing identity fields block by default and require explicit unknown authorization', t => {
  const ledger = fixture(t);
  const identity = buildRunIdentity({ caseDocument: sample({ prompt_sha256: null }), productId: 'dsh', instanceId: null });
  assert.equal(identity.status, 'identity_unknown');
  assert.throws(() => ledger.claim({ runId: 'unknown-1', identity }), error => error.code === 'IDENTITY_UNKNOWN');
  assert.equal(ledger.claim({ runId: 'unknown-1', identity, unknownAuthorization: { reason: 'Approved diagnostic', authorized_by: 'Primary reviewer' } }).status, 'identity_unknown_authorized');
});

test('two ledger connections serialize the duplicate check and reservation', t => {
  const dir = mkdtempSync(join(tmpdir(), 'evaluation-dispatch-concurrency-'));
  const path = join(dir, 'ledger.sqlite');
  const first = openEvaluationDispatchLedger(path);
  const second = openEvaluationDispatchLedger(path);
  const identity = buildRunIdentity({ caseDocument: sample(), productId: 'dsh', instanceId: 'candidate-01' });
  try {
    first.claim({ runId: 'parallel-1', identity });
    assert.throws(() => second.claim({ runId: 'parallel-2', identity }), error => error.code === 'DUPLICATE_RUN');
  } finally { first.close(); second.close(); rmSync(dir, { recursive: true, force: true }); }
});
