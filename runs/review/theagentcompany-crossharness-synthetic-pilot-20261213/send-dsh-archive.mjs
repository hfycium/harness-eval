import { createReadStream } from 'node:fs';
import { spawn } from 'node:child_process';
import { resolve } from 'node:path';

const archive = resolve(process.argv[2] || '');
if (!process.argv[2]) throw new Error('usage: node send-dsh-archive.mjs <prepared-tar.gz>');
const ssh = spawn('ssh', [
  '-F','runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config',
  '-T','harness-eval-cvm204',
  'tar -xzf - -C /home/cvm-204/tac-ds-stock-run-20261210',
], {stdio:['pipe','inherit','inherit']});
createReadStream(archive).pipe(ssh.stdin);
ssh.on('error', error => { console.error(error.message); process.exitCode = 1; });
ssh.on('close', code => { process.exitCode = code ?? 1; });
