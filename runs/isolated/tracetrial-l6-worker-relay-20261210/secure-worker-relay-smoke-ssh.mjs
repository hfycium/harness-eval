import {spawn} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';

const scriptPath = resolve('runs/review/tracetrial-l6-calibration-20261210/worker-relay-smoke.sh');
const script = await readFile(scriptPath, 'utf8');
const child = spawn('ssh', [
  '-T', '-o', 'BatchMode=yes', '-o', 'ConnectTimeout=15',
  'cvm-204@10.108.2.65', 'bash -s',
], {stdio: ['pipe', 'inherit', 'inherit'], windowsHide: true});
child.once('error', error => {
  console.error(JSON.stringify({status: 'blocked', reason: 'ssh_start_failed', code: error.code ?? 'unknown'}));
  process.exitCode = 4;
});
child.once('close', code => { process.exitCode = code ?? 4; });
child.stdin.end(script);
