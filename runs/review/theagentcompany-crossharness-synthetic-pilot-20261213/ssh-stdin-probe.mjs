import {spawn} from 'node:child_process';
const remote = "set -e; cd /home/cvm-204/tac-ds-stock-run-20261210; test \"$(docker image inspect harness-eval-dsh:bookworm --format '{{.Id}}')\" = 'sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540'; (cd /home/cvm-204/tac-ds-stock-run-20261210/runs/review/theagentcompany-crossharness-synthetic-pilot-20261213 && sha256sum -c STAGING-SHA256SUMS.txt >/dev/null); IFS= read -r X || exit 3; test \"$X\" = SYNTHETIC-PROBE; printf received";
const child = spawn('ssh', ['-F','runs/review/theagentcompany-synthetic-codex-pilot-20261212/ssh-config','-T','harness-eval-cvm204',remote], {stdio:['pipe','pipe','pipe'],windowsHide:true});
let stdout = '', stderr = '';
child.stdout.on('data', chunk => stdout += chunk);
child.stderr.on('data', chunk => stderr += chunk);
child.once('close', code => console.log(JSON.stringify({code,stdout,stderr})));
child.stdin.end('SYNTHETIC-PROBE\n');
