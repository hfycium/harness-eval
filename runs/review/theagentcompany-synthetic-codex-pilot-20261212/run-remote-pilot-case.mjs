import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential } from '../../../automation开发/runner/chatanywhere-credential.mjs';

const batch = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(batch, '..', '..', '..');
const allowlistPath = path.join(batch, 'pilot-allowlist-v2.json');
const allowlist = JSON.parse((await readFile(allowlistPath, 'utf8')).replace(/^\uFEFF/, ''));
const taskId = process.argv[2];
if (!taskId) throw new Error('Usage: node run-remote-pilot-case.mjs <task_id>');
if (!allowlist.execution_authorized) throw new Error('Pilot allowlist is not authorized.');
const entry = allowlist.execution_matrix.find(item => item.task_id === taskId);
if (!entry) throw new Error(`Task is not in the pilot allowlist: ${taskId}`);
const hash = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const wrapperPath = path.join(batch, entry.runner_case_path);
if (await hash(wrapperPath) !== entry.runner_case_sha256) throw new Error('Runner case wrapper hash changed after allowlist freeze.');
const promptPath = path.join(batch, entry.product_input_root, entry.prompt.path);
if (await hash(promptPath) !== entry.prompt.sha256) throw new Error('Prompt hash changed after allowlist freeze.');
for (const input of entry.inputs) {
  if (await hash(path.join(batch, entry.product_input_root, input.path)) !== input.sha256) throw new Error(`Input hash changed after allowlist freeze: ${input.path}`);
}

const ledgerPath = path.join(batch, 'pilot-execution-ledger.json');
let ledger = { schema_version: '1.0.0', allowlist_id: allowlist.allowlist_id, attempts: [] };
try { ledger = JSON.parse(await readFile(ledgerPath, 'utf8')); }
catch (error) { if (error.code !== 'ENOENT') throw error; }
if (ledger.allowlist_id !== allowlist.allowlist_id) throw new Error('Ledger belongs to a different allowlist.');
if (ledger.attempts.some(attempt => attempt.task_id === taskId)) throw new Error(`This allowlisted task already has an attempt: ${taskId}`);

const attempt = { task_id: taskId, started_at: new Date().toISOString(), status: 'started', runner_case_sha256: entry.runner_case_sha256 };
ledger.attempts.push(attempt);
await writeFile(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`, { flag: 'wx' }).catch(async error => {
  if (error.code !== 'EEXIST') throw error;
  const current = JSON.parse(await readFile(ledgerPath, 'utf8'));
  if (current.allowlist_id !== allowlist.allowlist_id || current.attempts.some(item => item.task_id === taskId)) throw new Error('Another pilot attempt has already started or ledger changed.');
  current.attempts.push(attempt);
  await writeFile(ledgerPath, `${JSON.stringify(current, null, 2)}\n`);
  ledger = current;
});

const credential = await loadChatAnywhereCredentialForRun([
  'run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json',
]);
if (!credential.loaded) {
  attempt.status = 'blocked_before_model_request';
  attempt.error = 'credential_unavailable';
  attempt.ended_at = new Date().toISOString();
  await writeFile(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
  console.error(JSON.stringify({ status: attempt.status, reason: attempt.error }));
  process.exit(3);
}
let secret = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(credential);
if (!secret) throw new Error('Credential loader returned an empty secret.');

const remoteRoot = '/tmp/harness-eval-codex-preflight-20261212';
const remoteCommand = [
  'IFS= read -r CHATANYWHERE_API_KEY || exit 3',
  'export CHATANYWHERE_API_KEY',
  'export HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE=ssh_stdin',
  `cd ${remoteRoot}`,
  `exec node automation开发/isolation/run-codex-container.mjs --case ${entry.runner_case_path} --timeout 900 --preflight-ref ${allowlist.isolation_preflight.run_id}`,
].join(' && ');
const child = spawn('ssh', ['-F', path.join(batch, 'ssh-config'), 'harness-eval-cvm204', remoteCommand], {
  stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true,
});
let stdout = '';
let stderr = '';
child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; process.stdout.write(chunk); });
child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; process.stderr.write(chunk); });
const exitCode = await new Promise((resolve, reject) => {
  child.once('error', reject);
  child.once('close', resolve);
  child.stdin.end(`${secret}\n`);
  secret = '';
});
const runId = stdout.match(/"run_id"\s*:\s*"([^"]+)"/)?.[1] ?? null;
attempt.ended_at = new Date().toISOString();
attempt.status = exitCode === 0 ? 'runner_completed' : 'runner_failed';
attempt.exit_code = exitCode;
attempt.run_id = runId;
attempt.stderr_sha256 = createHash('sha256').update(stderr).digest('hex');
await writeFile(ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
if (!runId) process.exit(exitCode || 4);
process.exit(exitCode ?? 4);
