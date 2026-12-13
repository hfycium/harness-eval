import { spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential } from '../../../automation开发/runner/chatanywhere-credential.mjs';

const repo = process.cwd();
const batch = 'runs/review/theagentcompany-dsh-candidate-pilot-20261213';
const allowlist = JSON.parse(await readFile(`${repo}/${batch}/dsh-pilot-allowlist-v1.json`, 'utf8'));
const task = process.argv[2];
if (!allowlist.execution_policy.serial || !allowlist.execution_policy.one_run_per_task
    || !allowlist.authorization_basis.includes('User explicitly authorized candidate pilots')
    || !allowlist.execution_matrix.some(item => item.task_id === task)) {
  console.error('blocked: task is not authorized by the frozen DSH pilot allowlist');
  process.exit(2);
}

const credential = await loadChatAnywhereCredentialForRun([
  'run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json',
]);
if (!credential.loaded) {
  console.error(`blocked: ChatAnywhere credential unavailable (${credential.source ?? 'unknown'})`);
  process.exit(3);
}
let secret = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(credential);
if (!secret) {
  console.error('blocked: credential loader returned an empty value');
  process.exit(3);
}

const host = 'harness-eval-cvm204';
const remoteRoot = '/home/cvm-204/tac-ds-stock-run-20261210';
const remoteCommand = [
  'IFS= read -r CHATANYWHERE_API_KEY || exit 3',
  'export CHATANYWHERE_API_KEY',
  'export USERPROFILE=/home/cvm-204/tac-ds-stock-run-20261210/userprofile',
  `cd ${remoteRoot} || exit 4`,
  `exec node automation开发/isolation/run-dsh-task-with-preflight.mjs --case ${batch}/pilot-cases/${task}.json --model-patch cases/public/theagentcompany-ds-stock-analysis-slides-local/dsh.chatanywhere-v4.1-flash-1017-high.patch.yml --timeout 900`,
].join('; ');
const child = spawn('ssh', [
  '-F', `${batch}/../theagentcompany-synthetic-codex-pilot-20261212/ssh-config`,
  '-T', host, remoteCommand,
], { stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true, cwd: repo });
child.once('error', error => {
  secret = '';
  console.error(`blocked: ssh could not start (${error.code ?? 'spawn_error'})`);
  process.exitCode = 4;
});
child.once('close', code => {
  secret = '';
  process.exitCode = code ?? 4;
});
child.stdin.end(`${secret}\n`);
secret = '';
