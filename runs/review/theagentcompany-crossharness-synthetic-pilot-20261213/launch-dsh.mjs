import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential } from '../../../automation开发/runner/chatanywhere-credential.mjs';

const repo = process.cwd();
const batchRel = 'runs/review/theagentcompany-crossharness-synthetic-pilot-20261213';
const batch = path.join(repo, batchRel);
const task = process.argv[2];
const allowlist = JSON.parse(await readFile(path.join(batch, 'dsh-run-allowlist-v2.json'), 'utf8'));
const item = allowlist.execution_matrix.find(x => x.task_id === task);
if (!item || item.harness !== 'dsh-container' || allowlist.execution_policy.retry_without_new_allowlist !== false) {
  throw new Error('Task is not in this frozen DSH allowlist.');
}
const stateDir = path.join(batch, 'launch-state');
await mkdir(stateDir, {recursive:true});
const lockPath = path.join(stateDir, `${task}.started`);
await writeFile(lockPath, `${new Date().toISOString()}\n`, {flag:'wx'});
const hash = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const caseFile = path.join(repo, item.runner_case_path);
if (await hash(caseFile) !== item.runner_case_sha256) throw new Error('Runner case hash mismatch.');
if (await hash(path.join(repo, item.prompt.path)) !== item.prompt.sha256) throw new Error('Prompt hash mismatch.');
for (const input of item.inputs) {
  const rel = input.path.replace(/^inputs\//, 'inputs/');
  if (await hash(path.join(batch, 'product-inputs', task, rel)) !== input.sha256) throw new Error(`Input hash mismatch: ${input.path}`);
}

const credential = await loadChatAnywhereCredentialForRun(['run','--harness','codex','--config','automation开发/configs/codex-chatanywhere.example.json']);
if (!credential.loaded) throw new Error(`ChatAnywhere credential unavailable (${credential.source ?? 'unknown'}).`);
let secret = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(credential);
if (!secret) throw new Error('Credential loader returned no secret.');

const remoteRoot = '/home/cvm-204/tac-ds-stock-run-20261210';
const patchPath = 'cases/public/theagentcompany-ds-stock-analysis-slides-local/dsh.chatanywhere-v4.1-flash-1017-high.patch.yml';
const remoteCommand = [
  'set -e',
  `cd ${remoteRoot}`,
  `test "$(docker image inspect harness-eval-dsh:bookworm --format '{{.Id}}')" = '${allowlist.image.expected_image_id}'`,
  `sha256sum -c ${batchRel}/STAGING-SHA256SUMS.txt`,
  'IFS= read -r CHATANYWHERE_API_KEY || exit 3',
  'export CHATANYWHERE_API_KEY',
  'export USERPROFILE=/home/cvm-204/tac-ds-stock-run-20261210/userprofile',
  `exec node automation开发/isolation/run-dsh-task-with-preflight.mjs --case ${item.runner_case_path} --model-patch ${patchPath} --timeout 900`,
].join('; ');
const child = spawn('ssh', [
  '-F', `${batchRel}/../theagentcompany-synthetic-codex-pilot-20261212/ssh-config`,
  '-T','harness-eval-cvm204',remoteCommand,
], {stdio:['pipe','pipe','pipe'],windowsHide:true,cwd:repo});
const stdout = [];
const stderr = [];
child.stdout.on('data', data => stdout.push(data));
child.stderr.on('data', data => stderr.push(data));
const close = new Promise((resolve, reject) => {
  child.once('error', reject);
  child.once('close', (code, signal) => resolve({code,signal}));
});
child.stdin.end(`${secret}\n`);
secret = '';
const ended = await close;
const outText = Buffer.concat(stdout).toString('utf8');
const errText = Buffer.concat(stderr).toString('utf8');
const logPath = path.join(batch, `launch-state/${task}.log`);
await writeFile(logPath, `STDOUT\n${outText}\nSTDERR\n${errText}`, {flag:'wx'});
const ids = [...outText.matchAll(/"run_id"\s*:\s*"([^"]+)"/g)].map(match => match[1]);
const record = {
  task_id:task,
  exit_code:ended.code,
  signal:ended.signal,
  preflight_id:ids[0] ?? null,
  run_id:ids.at(-1) ?? null,
  log_path:path.relative(repo,logPath).replaceAll('\\','/'),
  status:ended.code === 0 && ids.length >= 2 ? 'run_returned' : 'blocked_or_failed',
  actual_task_api_status:'unknown_until_run_evidence_review',
};
await writeFile(path.join(batch, `launch-state/${task}.json`), `${JSON.stringify(record,null,2)}\n`, {flag:'wx'});
console.log(JSON.stringify(record,null,2));
if (record.status !== 'run_returned') process.exitCode = ended.code || 1;
