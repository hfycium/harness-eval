import {spawn} from 'node:child_process';
import {resolve} from 'node:path';
import {loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential} from '../../../automation开发/runner/chatanywhere-credential.mjs';

const config = resolve('automation开发/configs/codex-chatanywhere.example.json');
const remoteCommand = 'bash /home/cvm-204/spreadsheetbench-eval/eval-private/tracetrial-l6-calibration-20261210/judge-relay-calibration-v4.sh --calibrate-v4';
const loaded = await loadChatAnywhereCredentialForRun(['run', '--harness', 'codex', '--config', config]);
if (!loaded.loaded) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_unavailable', source: loaded.source}));
  process.exit(3);
}
let key = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(loaded);
if (!key) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_empty'}));
  process.exit(3);
}

const child = spawn('ssh', ['-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15', 'cvm-204@10.108.2.65', remoteCommand], {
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
