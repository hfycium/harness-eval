import {mkdir} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const remoteBase = '/home/cvm-204/spreadsheetbench-eval/runs/自动化';
const runIds = [
  '2026-12-09T093919-551Z-spreadsheetbench-565-19-tc1-codex-container-870e191d',
  '2026-12-09T094125-354Z-spreadsheetbench-565-19-tc2-codex-container-cfdb1f5e',
  '2026-12-09T094421-200Z-spreadsheetbench-565-19-tc3-codex-container-67408fb8',
];
const relativeFiles = [
  'run.json', 'trace.json', 'events.jsonl', 'stdout.log', 'stderr.log', 'case.json', 'prompt.md',
];
for (const [index, runId] of runIds.entries()) {
  const output = path.join(root, 'results', runId);
  await mkdir(path.join(output, 'artifacts', 'outputs'), {recursive: true});
  const files = [...relativeFiles, `artifacts/outputs/565-19_${index + 1}_output.xlsx`];
  for (const rel of files) {
    const dest = path.join(output, rel);
    await mkdir(path.dirname(dest), {recursive: true});
    const remote = `cvm-204@10.108.2.65:${remoteBase}/${runId}/${rel}`;
    const copied = spawnSync('scp', ['-q', remote, dest], {encoding: 'utf8', windowsHide: true});
    if (copied.status !== 0) {
      console.error(JSON.stringify({status: 'failed', run_id: runId, path: rel, code: copied.status, stderr: copied.stderr}));
      process.exit(copied.status ?? 1);
    }
  }
  console.log(JSON.stringify({status: 'retrieved', run_id: runId, files: files.length, excluded: ['codexhome/']}));
}
