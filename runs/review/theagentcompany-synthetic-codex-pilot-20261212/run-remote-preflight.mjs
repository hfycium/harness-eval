import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential } from '../../../automation开发/runner/chatanywhere-credential.mjs';

const batchDir = path.dirname(fileURLToPath(import.meta.url));
const sshConfig = path.join(batchDir, 'ssh-config');
const remoteRoot = '/tmp/harness-eval-codex-preflight-20261212';
const remoteCommand = [
  'IFS= read -r CHATANYWHERE_API_KEY || exit 3',
  'export CHATANYWHERE_API_KEY',
  'export HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE=ssh_stdin',
  `cd ${remoteRoot}`,
  'exec node automation开发/isolation/run-codex-container.mjs --preflight --timeout 300',
].join(' && ');

const credential = await loadChatAnywhereCredentialForRun([
  'run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json',
]);
if (!credential.loaded) {
  console.error(JSON.stringify({ status: 'blocked', reason: 'credential_unavailable', source: credential.source ?? 'none' }));
  process.exit(3);
}

let secret = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(credential);
if (!secret) {
  console.error(JSON.stringify({ status: 'blocked', reason: 'credential_empty' }));
  process.exit(3);
}

const child = spawn('ssh', ['-F', sshConfig, 'harness-eval-cvm204', remoteCommand], {
  stdio: ['pipe', 'pipe', 'pipe'],
  windowsHide: true,
});
let stdout = '';
let stderr = '';
child.stdout.setEncoding('utf8').on('data', chunk => { stdout += chunk; process.stdout.write(chunk); });
child.stderr.setEncoding('utf8').on('data', chunk => { stderr += chunk; process.stderr.write(chunk); });
child.once('error', error => {
  secret = '';
  console.error(JSON.stringify({ status: 'failed', reason: error.code ?? 'ssh_spawn_error' }));
  process.exit(4);
});
child.once('close', code => {
  secret = '';
  if (code !== 0 && !stdout && !stderr) console.error(JSON.stringify({ status: 'failed', reason: 'ssh_nonzero', exit_code: code }));
  process.exit(code ?? 4);
});
child.stdin.end(`${secret}\n`);
secret = '';
