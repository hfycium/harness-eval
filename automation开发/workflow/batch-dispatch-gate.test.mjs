import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync, readFileSync, existsSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRunIdentity, effectiveRunConfiguration, openEvaluationDispatchLedger } from './evaluation-dispatch-ledger.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const writeJson = (path, value) => writeFileSync(path, JSON.stringify(value, null, 2), 'utf8');

test('batch gate stops an exact cross-batch duplicate before runner spawn', t => {
  const fixtureRoot = mkdtempSync(join(root, 'runs', 'tmp-eval-dedup-'));
  const outputRoot = mkdtempSync(join(tmpdir(), 'eval-batch-gate-'));
  t.after(() => { rmSync(fixtureRoot, { recursive: true, force: true }); rmSync(outputRoot, { recursive: true, force: true }); });
  const casePath = join(fixtureRoot, 'case.json');
  const configPath = join(fixtureRoot, 'config.json');
  const planPath = join(fixtureRoot, 'plan.json');
  const runDir = join(root, 'runs', '自动化');
  const caseDocument = {
    case_id: 'gate-test-case', expected_artifacts: [], benchmark_source_version: '1', adaptation: { version: 'v1' },
    product_input_sha256: { 'input.bin': 'a'.repeat(64) }, prompt_sha256: 'b'.repeat(64),
    scorer: { revision: 'score-v1', sha256: 'c'.repeat(64), calibration_sha256: 'd'.repeat(64) }, output_contract: { points: ['p1'] }
  };
  writeJson(casePath, caseDocument);
  writeJson(configPath, { product_id: 'codex' });
  const configuration = { product_id: 'codex' };
  writeJson(planPath, { on_failure: 'stop', jobs: [{ case: relative(root, casePath).replaceAll('\\','/'), config: relative(root, configPath).replaceAll('\\','/'), harness: 'codex', timeout: 30, instance_id: 'candidate-01', condition_id: 'normal', repeat_index: 1 }] });
  const identity = buildRunIdentity({ caseDocument, productId: 'codex', instanceId: 'candidate-01', conditionId: 'normal', repeatIndex: 1, runConfiguration: effectiveRunConfiguration(configuration, { timeoutSeconds: 30 }) });
  const ledgerPath = join(outputRoot, 'ledger.sqlite');
  const ledger = openEvaluationDispatchLedger(ledgerPath);
  ledger.claim({ runId: 'prior-batch-run', identity });
  ledger.reconcileExecutionState({ runId: 'prior-batch-run', state: 'completed', evidenceRef: 'runs/automation/prior-batch-run/run.json', evidenceSha256: 'e'.repeat(64), verifiedBy: 'test', reason: 'terminal fixture' });
  ledger.close();

  const child = spawnSync(process.execPath, ['automation开发/runner/batch.mjs', 'run', '--plan', relative(root, planPath).replaceAll('\\','/')], {
    cwd: root, encoding: 'utf8', env: { ...process.env, HARNESS_EVAL_BATCH_ROOT: join(outputRoot, 'batches'), HARNESS_EVAL_DISPATCH_LEDGER_PATH: ledgerPath }
  });
  assert.equal(child.status, 1, child.stderr);
  assert.match(child.stderr, /DUPLICATE_RUN/);
  const dirs = readdirSync(join(outputRoot, 'batches'));
  const state = JSON.parse(readFileSync(join(outputRoot, 'batches', dirs[0], 'batch.json'), 'utf8'));
  assert.equal(state.status, 'blocked_duplicate');
  assert.equal(state.jobs[0].status, 'blocked_duplicate');
  assert.deepEqual(state.jobs[0].dedup_gate.priorRunIds, ['prior-batch-run']);
  assert.equal(state.jobs[0].started_at, undefined);
  assert.equal(existsSync(join(runDir, state.jobs[0].run_id)), false);
});

test('direct run-eval gate rejects a duplicate before invoking the product runner', t => {
  const fixtureRoot = mkdtempSync(join(root, 'runs', 'tmp-eval-direct-gate-'));
  const ledgerRoot = mkdtempSync(join(tmpdir(), 'eval-direct-gate-'));
  t.after(() => { rmSync(fixtureRoot, { recursive: true, force: true }); rmSync(ledgerRoot, { recursive: true, force: true }); });
  const casePath = join(fixtureRoot, 'case.json');
  const configPath = join(fixtureRoot, 'config.json');
  const caseDocument = {
    case_id: 'direct-gate-case', expected_artifacts: [], benchmark_source_version: '1', adaptation: { version: 'v1' },
    product_input_sha256: { 'input.bin': 'a'.repeat(64) }, prompt_sha256: 'b'.repeat(64),
    scorer: { revision: 'score-v1', sha256: 'c'.repeat(64), calibration_sha256: 'd'.repeat(64) }, output_contract: { points: ['p1'] }
  };
  writeJson(casePath, caseDocument); writeJson(configPath, { product_id: 'codex' });
  const configuration = { product_id: 'codex' };
  const identity = buildRunIdentity({ caseDocument, productId: 'codex', instanceId: 'candidate-01', conditionId: 'normal', repeatIndex: 1, runConfiguration: effectiveRunConfiguration(configuration, { timeoutSeconds: 1 }) });
  const ledgerPath = join(ledgerRoot, 'ledger.sqlite');
  const ledger = openEvaluationDispatchLedger(ledgerPath);
  ledger.claim({ runId: 'prior-direct-run', identity });
  ledger.reconcileExecutionState({ runId: 'prior-direct-run', state: 'completed', evidenceRef: 'runs/automation/prior-direct-run/run.json', evidenceSha256: 'e'.repeat(64), verifiedBy: 'test', reason: 'terminal fixture' });
  ledger.close();
  const runDir = join(root, 'runs', '自动化', 'direct-duplicate-must-not-exist');
  const child = spawnSync(process.execPath, ['automation开发/run-eval.mjs','run','--case',relative(root,casePath),'--harness','codex','--config',relative(root,configPath),'--instance-id','candidate-01','--condition-id','normal','--repeat-index','1','--run-id','direct-duplicate-must-not-exist','--timeout','1'], {
    cwd: root, encoding: 'utf8', env: { ...process.env, HARNESS_EVAL_DISPATCH_LEDGER_PATH: ledgerPath }
  });
  assert.equal(child.status, 1);
  assert.match(child.stderr, /DUPLICATE_RUN/);
  assert.equal(existsSync(runDir), false);
});
