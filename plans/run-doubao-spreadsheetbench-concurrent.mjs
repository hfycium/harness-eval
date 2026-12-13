import { spawn } from 'node:child_process';

const root = process.cwd();
const revision = 'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2';
const jobs = [];
for (const taskId of ['52292', '99-24']) {
  for (const index of [1, 2, 3]) {
    const caseId = `spreadsheetbench-${taskId}-tc${index}`;
    const casePath = `cases/derived/doubao-${caseId}/case.json`;
    const answer = `.cache/spreadsheetbench/${revision}/sample_data_200/spreadsheet/${taskId}/${index}_${taskId}_answer.xlsx`;
    const scoreDir = `runs/review/doubao-work-${taskId}-tc${index}-official-score`;
    jobs.push({ caseId, args: [
      'automation开发/run-eval.mjs', 'run', '--case', casePath,
      '--harness', 'doubao-work', '--config', 'automation开发/configs/doubao-work-connector.example.json',
      '--timeout', '3600', '--score-spreadsheetbench-answer', answer,
      '--score-spreadsheetbench-evaluator', 'public/spreadsheetbench/evaluation/evaluation.py',
      '--score-spreadsheetbench-revision', revision, '--score-spreadsheetbench-output', scoreDir,
    ] });
  }
}
const results = await Promise.all(jobs.map(job => new Promise(resolve => {
  const child = spawn(process.execPath, job.args, { cwd: root, stdio: 'inherit', windowsHide: true, shell: false });
  child.once('error', error => resolve({ caseId: job.caseId, code: null, error: error.code ?? 'spawn_error' }));
  child.once('close', code => resolve({ caseId: job.caseId, code, error: null }));
})));
console.log(JSON.stringify({ jobs: results }, null, 2));
if (results.some(result => result.code !== 0)) process.exitCode = 1;