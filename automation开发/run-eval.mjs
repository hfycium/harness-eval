#!/usr/bin/env node
import { main } from './runner/main.mjs';
import { clearLoadedDeepSeekCredential, loadDeepSeekCredentialForRun, manageDeepSeekCredential } from './runner/deepseek-credential.mjs';
import { clearLoadedChatAnywhereCredential, loadChatAnywhereCredentialForRun, manageChatAnywhereCredential } from './runner/chatanywhere-credential.mjs';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { codexModelCommand } from './runner/codex-model-config.mjs';
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { buildRunIdentity, effectiveRunConfiguration, openEvaluationDispatchLedger } from './workflow/evaluation-dispatch-ledger.mjs';

const args = process.argv.slice(2);
const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
let credentialContext = { loaded: false, source: process.env.DEEPSEEK_API_KEY ? 'process_environment' : 'none' };
let chatAnywhereCredentialContext = { loaded: false, source: process.env.CHATANYWHERE_API_KEY ? 'process_environment' : 'none' };
let runGate = null;

function takeOption(name) {
  const index = args.indexOf(name);
  if (index < 0) return null;
  const value = args[index + 1];
  if (!value || value.startsWith('--')) throw new Error(`${name} requires a value`);
  return value;
}

function readCase(pathValue) {
  const resolved = path.resolve(repoRoot, pathValue);
  const relative = path.relative(repoRoot, resolved);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error('case must stay inside the repository');
  return JSON.parse(readFileSync(resolved, 'utf8').replace(/^\uFEFF/, ''));
}

function resolveConfigPath(productId, requestedPath) {
  const local = path.join('automation开发', 'configs', `${productId}.local.json`);
  const example = path.join('automation开发', 'configs', `${productId}.example.json`);
  const selected = requestedPath ?? (existsSync(path.resolve(repoRoot, local)) ? local : example);
  const resolved = path.resolve(repoRoot, selected);
  const relative = path.relative(repoRoot, resolved);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error('adapter config must stay inside the repository');
  return resolved;
}

function reconcileTerminalRunRecord(runGate) {
  if (!runGate) return;
  const current = runGate.ledger.getClaim(runGate.runId)?.executionState;
  if (['completed', 'failed', 'not_started'].includes(current)) return;
  const runPath = path.join(repoRoot, 'runs', '自动化', runGate.runId, 'run.json');
  try {
    const raw = readFileSync(runPath);
    const record = JSON.parse(raw.toString('utf8'));
    if (record.run_id !== runGate.runId) return;
    const execution = record.execution?.status;
    const submission = record.submission?.status;
    const state = execution === 'completed' && submission === 'submitted' ? 'completed'
      : execution === 'failed' && submission === 'failed' ? 'failed' : null;
    if (!state) return;
    runGate.ledger.reconcileExecutionState({
      runId: runGate.runId, state,
      evidenceRef: path.relative(repoRoot, runPath).replaceAll('\\', '/'),
      evidenceSha256: createHash('sha256').update(raw).digest('hex'),
      verifiedBy: 'run-eval.mjs',
      reason: `validated run.json terminal states: execution=${execution}, submission=${submission}`
    });
  } catch { /* unresolved status remains blocking */ }
}

function reserveProductRun() {
  if (args[0] !== 'run') return null;
  const casePath = takeOption('--case');
  const productId = takeOption('--harness');
  const instanceId = takeOption('--instance-id');
  let runId = takeOption('--run-id');
  const rerunOf = takeOption('--rerun-of');
  const repeatReason = takeOption('--repeat-reason');
  const authorizedBy = takeOption('--authorized-by');
  const unknownReason = takeOption('--unknown-identity-reason');
  if (!casePath || !productId) throw new Error('Evaluation dispatch gate requires --case and --harness.');
  const configArg = takeOption('--config') ?? takeOption('--adapter');
  const configPath = resolveConfigPath(productId, configArg);
  const runConfiguration = JSON.parse(readFileSync(configPath, 'utf8').replace(/^\uFEFF/, ''));
  const conditionId = takeOption('--condition-id');
  const repeatIndexRaw = takeOption('--repeat-index');
  const runConfigIdentity = effectiveRunConfiguration(runConfiguration, {
    profile: takeOption('--profile'),
    timeoutSeconds: takeOption('--timeout'),
    tempWorkspace: args.includes('--temp-workspace') || runConfiguration.temp_workspace === true
  });
  const identity = buildRunIdentity({ caseDocument: readCase(casePath), productId, instanceId, conditionId, repeatIndex: repeatIndexRaw === null ? null : Number(repeatIndexRaw), runConfiguration: runConfigIdentity });
  const ledger = openEvaluationDispatchLedger();
  runId ||= `eval-${new Date().toISOString().replaceAll(':','').replaceAll('.','-')}-${randomUUID().slice(0,8)}`;
  try {
    if (ledger.getClaim(runId)) {
      ledger.startClaim({ runId, identity });
    } else {
      const repeatAuthorization = rerunOf || repeatReason || authorizedBy ? { rerun_of: rerunOf, reason: repeatReason, authorized_by: authorizedBy } : undefined;
      const unknownAuthorization = unknownReason ? { reason: unknownReason, authorized_by: authorizedBy } : undefined;
      ledger.claim({ runId, identity, repeatAuthorization, unknownAuthorization });
      ledger.startClaim({ runId, identity });
    }
  } catch (error) { ledger.close(); throw error; }
  if (!args.includes('--run-id')) args.push('--run-id', runId);
  return { ledger, runId, identity };
}

try {
  if (args[0] === 'run') runGate = reserveProductRun();
  if (runGate) process.env.HARNESS_EVAL_DISPATCH_IDENTITY_KEY = runGate.identity.key;
  if (args[0] === 'batch') {
    chatAnywhereCredentialContext = await loadChatAnywhereCredentialForRun(args);
    process.on('SIGINT', () => {});
    const child = spawn(process.execPath, [fileURLToPath(new URL('./runner/batch.mjs', import.meta.url)), ...args.slice(1)], { stdio: 'inherit', shell: false });
    const code = await new Promise((resolve, reject) => { child.once('error', reject); child.once('close', (status, signal) => resolve(signal ? 1 : status)); });
    process.exitCode = code ?? 1;
  } else if (args[0] === 'credential' && args[1] === 'deepseek') {
    await manageDeepSeekCredential(args[2] ?? 'status');
  } else if (args[0] === 'credential' && args[1] === 'chatanywhere') {
    await manageChatAnywhereCredential(args[2] ?? 'status');
  } else if (args[0] === 'codex-model') {
    console.log(JSON.stringify(await codexModelCommand(args[1] ?? 'show', args[2] ?? null)));
  } else {
    chatAnywhereCredentialContext = await loadChatAnywhereCredentialForRun(args);
    credentialContext = await loadDeepSeekCredentialForRun(args);
    if (credentialContext.source !== 'none') {
      process.env.HARNESS_EVAL_DEEPSEEK_CREDENTIAL_SOURCE = credentialContext.source;
    }
    await main(args);
  }
  reconcileTerminalRunRecord(runGate);
  if (runGate) runGate.ledger.appendEvent(runGate.runId, process.exitCode === 0 ? 'product_command_finished' : 'product_command_failed', { exitCode: process.exitCode ?? 0 });
} catch (error) {
  if (runGate) runGate.ledger.appendEvent(runGate.runId, 'product_command_error', { code: error.code || 'ERROR', message: error.message });
  console.error(error.code ? `${error.code}: ${error.message}` : error.message);
  process.exitCode = 1;
} finally {
  reconcileTerminalRunRecord(runGate);
  runGate?.ledger.close();
  clearLoadedDeepSeekCredential(credentialContext);
  clearLoadedChatAnywhereCredential(chatAnywhereCredentialContext);
  delete process.env.HARNESS_EVAL_DEEPSEEK_CREDENTIAL_SOURCE;
  delete process.env.HARNESS_EVAL_DISPATCH_IDENTITY_KEY;
}
