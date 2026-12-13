import { spawn } from 'node:child_process';
import { resolve } from 'node:path';
import { loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential } from '../../../automation开发/runner/chatanywhere-credential.mjs';

const config = 'cases/public/theagentcompany-ds-stock-analysis-slides-local/dsh-chatanywhere-deepseek-v4.1-flash-1017-high.example.json';
const loaded = await loadChatAnywhereCredentialForRun(['run', '--harness', 'dsh', '--config', config]);
if (!loaded.loaded) {
  console.error(JSON.stringify({ status: 'blocked', reason: 'credential_unavailable', source: loaded.source }));
  process.exit(3);
}

let key = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(loaded);
if (!key) {
  console.error(JSON.stringify({ status: 'blocked', reason: 'credential_empty' }));
  process.exit(3);
}

const remoteCommand = [
  'read -r CHATANYWHERE_API_KEY || exit 3',
  'export CHATANYWHERE_API_KEY',
  'export USERPROFILE=/home/cvm-204/tac-ds-stock-run-20261210/userprofile',
  'cd /home/cvm-204/tac-ds-stock-run-20261210',
  'exec node automation开发/isolation/run-dsh-task-with-preflight.mjs --case cases/public/theagentcompany-admin-remove-pages-pdf/case.json --model-patch cases/public/theagentcompany-ds-stock-analysis-slides-local/dsh.chatanywhere-v4.1-flash-1017-high.patch.yml --timeout 1200',
].join('; ');

const child = spawn('ssh', ['-T', '-o', 'BatchMode=yes', 'cvm-204@10.108.2.65', remoteCommand], {
  stdio: ['pipe', 'inherit', 'inherit'],
  windowsHide: true,
});
child.once('error', error => {
  console.error(JSON.stringify({ status: 'blocked', reason: 'ssh_start_failed', code: error.code ?? 'unknown' }));
  process.exitCode = 4;
});
child.once('close', code => { process.exitCode = code ?? 4; });
child.stdin.end(`${key}\n`);
key = '';
