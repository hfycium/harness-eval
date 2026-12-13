import { createReadStream } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const archive = resolve(process.argv[2] || '');
if (!process.argv[2]) throw new Error('usage: node send-mac-archive.mjs <prepared-tar.gz>');
const ssh = spawn('ssh', [
  '-F', 'runs/review/theagentcompany-mac-gui-candidate-pilot-20261213/ssh-config-mac',
  'harness-eval-mac',
  'tar -xzf - -C /Users/dlp--test/HarnessEval-Manual-Candidates-20261210'
], { stdio: ['pipe', 'inherit', 'inherit'] });
createReadStream(archive).pipe(ssh.stdin);
ssh.on('error', error => { console.error(error.message); process.exitCode = 1; });
ssh.on('close', code => { process.exitCode = code ?? 1; });
