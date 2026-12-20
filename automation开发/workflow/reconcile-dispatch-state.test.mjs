import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { tmpdir } from 'node:os';
import { buildRunIdentity, openEvaluationDispatchLedger } from './evaluation-dispatch-ledger.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const script = path.join(root, 'automation开发/workflow/reconcile-dispatch-state.mjs');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const sha = c => c.repeat(64);

function setup(t) {
  const scratch = mkdtempSync(path.join(tmpdir(), 'dispatch-reconcile-'));
  const evidenceDir = path.join(root, 'runs/tmp-dispatch-reconcile-tests', path.basename(scratch));
  mkdirSync(evidenceDir, { recursive: true });
  const ledgerPath = path.join(scratch, 'ledger.sqlite');
  const ledger = openEvaluationDispatchLedger(ledgerPath);
  const identity = buildRunIdentity({
    caseDocument: {
      case_id: 'state-test', benchmark_source_version: 'test-v1', case_version: 'case-v1',
      product_input_sha256: { 'input.csv': sha('a') }, prompt_sha256: sha('b'),
      scorer: { revision: 'test', sha256: sha('c'), calibration_sha256: sha('d') }, output_contract: { files: ['out.csv'] }
    },
    productId: 'codex', instanceId: 'tc1', conditionId: 'normal', repeatIndex: 1,
    runConfiguration: { model: 'fixture', reasoning_effort: 'high' }
  });
  ledger.claim({ runId: 'reconcile-test-run', identity });
  ledger.close();
  t.after(() => { rmSync(evidenceDir, { recursive: true, force: true }); rmSync(scratch, { recursive: true, force: true }); });
  return { scratch, evidenceDir, ledgerPath };
}

function invoke(fixture, evidenceName, evidence) {
  const evidencePath = path.join(fixture.evidenceDir, evidenceName);
  writeFileSync(evidencePath, JSON.stringify(evidence, null, 2));
  const relative = path.relative(root, evidencePath).replaceAll('\\', '/');
  const result = spawnSync(process.execPath, [script, '--run-id', 'reconcile-test-run', '--evidence', relative], {
    cwd: root, encoding: 'utf8', env: { ...process.env, HARNESS_EVAL_DISPATCH_LEDGER_PATH: fixture.ledgerPath }
  });
  return { ...result, evidencePath };
}

function getClaim(pathname) {
  const ledger = openEvaluationDispatchLedger(pathname);
  try { return ledger.getClaim('reconcile-test-run'); } finally { ledger.close(); }
}

test('reconciliation CLI accepts matching terminal run.json and stores evidence hash', t => {
  const fixture = setup(t);
  const evidence = { run_id: 'reconcile-test-run', execution: { status: 'completed' }, submission: { status: 'submitted' } };
  const result = invoke(fixture, 'run.json', evidence);
  assert.equal(result.status, 0, result.stderr);
  const claim = getClaim(fixture.ledgerPath);
  assert.equal(claim.executionState, 'completed');
  const reconciliation = claim.events.find(event => event.event === 'execution_state_reconciled');
  assert.equal(reconciliation.details.evidence_sha256, hash(readFileSync(result.evidencePath)));
});

test('reconciliation CLI rejects a mismatched run id and leaves claim unresolved', t => {
  const fixture = setup(t);
  const result = invoke(fixture, 'wrong-run.json', { run_id: 'another-run', execution: { status: 'completed' }, submission: { status: 'submitted' } });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /does not match/);
  assert.equal(getClaim(fixture.ledgerPath).executionState, 'reserved');
});

test('manual not_started reconciliation requires ledger and product-session/queue checks with hashed evidence', t => {
  const fixture = setup(t);
  const observation = path.join(fixture.evidenceDir, 'queue-observation.txt');
  writeFileSync(observation, 'Synthetic fixture: no product session or queue entry.');
  const observationRel = path.relative(root, observation).replaceAll('\\', '/');
  const good = {
    run_id: 'reconcile-test-run',
    schema_version: 'dispatch-state-observation-v1', observed_state: 'not_started',
    observed_at: '2026-12-16T00:00:00Z', verified_by: 'test operator', reason: 'fixture checks',
    checked_sources: ['dispatch_ledger', 'product_session_or_queue'],
    evidence_refs: [{ path: observationRel, sha256: hash(readFileSync(observation)) }]
  };
  const rejected = invoke(fixture, 'incomplete-observation.json', { ...good, checked_sources: ['dispatch_ledger'] });
  assert.equal(rejected.status, 1);
  assert.match(rejected.stderr, /must document both/);
  assert.equal(getClaim(fixture.ledgerPath).executionState, 'reserved');
  const accepted = invoke(fixture, 'complete-observation.json', good);
  assert.equal(accepted.status, 0, accepted.stderr);
  assert.equal(getClaim(fixture.ledgerPath).executionState, 'not_started');
});

