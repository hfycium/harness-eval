import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential} from '../../../automation开发/runner/chatanywhere-credential.mjs';

const config = resolve('automation开发/configs/codex-chatanywhere.example.json');
const loaded = await loadChatAnywhereCredentialForRun(['run', '--harness', 'codex', '--config', config]);
if (!loaded.loaded) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_unavailable', source: loaded.source, platform: process.platform, localappdata: Boolean(process.env.LOCALAPPDATA), config}));
  process.exit(3);
}
let key = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(loaded);
if (!key) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_empty'}));
  process.exit(3);
}

const remoteCommand = 'read -r CHATANYWHERE_API_KEY || exit 3; export CHATANYWHERE_API_KEY; cd /home/cvm-204/spreadsheetbench-eval; exec node automation开发/isolation/run-codex-container.mjs --preflight --timeout 600';
const child = spawn('ssh', ['-T', '-o', 'BatchMode=yes', 'cvm-204@10.108.2.65', remoteCommand], {
  stdio: ['pipe', 'inherit', 'inherit'],
  windowsHide: true,
});
child.once('error', error => {
  console.error(JSON.stringify({status: 'blocked', reason: 'ssh_start_failed', code: error.code ?? 'unknown'}));
  process.exitCode = 4;
});
child.once('close', code => { process.exitCode = code ?? 4; });
child.stdin.end(`${key}\n`);
key = '';
