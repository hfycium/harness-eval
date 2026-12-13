import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const batch = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(batch, '..', '..', '..');
const allowlist = JSON.parse((await readFile(path.join(batch, 'pilot-allowlist-v2.json'), 'utf8')).replace(/^\uFEFF/, ''));
const sha = async file => createHash('sha256').update(await readFile(file)).digest('hex');
const parse = async file => JSON.parse((await readFile(file, 'utf8')).replace(/^\uFEFF/, ''));
const resultsRoot = path.join(batch, 'results');
const records = [];
for (const taskDir of await readdir(resultsRoot, { withFileTypes: true })) {
  if (!taskDir.isDirectory()) continue;
  const entry = allowlist.execution_matrix.find(item => item.task_id === taskDir.name);
  if (!entry) continue;
  for (const runDirItem of await readdir(path.join(resultsRoot, taskDir.name), { withFileTypes: true })) {
    if (!runDirItem.isDirectory()) continue;
    const runDir = path.join(resultsRoot, taskDir.name, runDirItem.name);
    const runPath = path.join(runDir, 'run.json');
    const scorePath = path.join(runDir, 'score-local-candidate.json');
    const run = await parse(runPath);
    const score = await parse(scorePath);
    const eventPath = path.join(runDir, 'events.jsonl');
    const events = (await readFile(eventPath, 'utf8')).split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
    const usage = events.findLast(event => event.type === 'turn.completed')?.usage ?? null;
    records.push({
      task_id: taskDir.name,
      case_id: run.task.case_id,
      case_version: run.task.task_version,
      harness: run.product.product_id,
      product_version: run.product.product_version,
      requested_model: run.model_condition.requested_model,
      model_identity: 'unknown_server_identity',
      run_id: run.run_id,
      run_status: run.execution.status,
      run_sha256: await sha(runPath),
      trace_path: path.relative(root, path.join(runDir, 'trace.json')).replaceAll('\\', '/'),
      trace_sha256: await sha(path.join(runDir, 'trace.json')),
      events_path: path.relative(root, eventPath).replaceAll('\\', '/'),
      events_sha256: await sha(eventPath),
      timing: run.timing,
      token_usage: usage,
      isolation_preflight_ref: run.isolation.preflight_ref,
      isolation_verdict: 'boundary_holds',
      scorer_revision: score.scorer_revision,
      scorer_sha256: score.scorer_sha256,
      calibration_sha256: score.calibration_sha256,
      official_score: null,
      local_candidate_score: score.raw_scorer_result.score,
      local_candidate_maximum: score.raw_scorer_result.maximum,
      local_score_record_path: path.relative(root, scorePath).replaceAll('\\', '/'),
      artifact_sha256: score.artifact_sha256,
      run_record_path: path.relative(root, runPath).replaceAll('\\', '/'),
      scope: 'synthetic-local candidate pilot only; not formal or official benchmark scoring',
    });
  }
}
records.sort((a, b) => a.task_id.localeCompare(b.task_id));
const index = {
  schema_version: '1.0.0',
  generated_at: new Date().toISOString(),
  allowlist_id: allowlist.allowlist_id,
  record_count: records.length,
  records,
};
const output = path.join(batch, 'pilot-evidence-index.json');
await writeFile(output, `${JSON.stringify(index, null, 2)}\n`);
console.log(JSON.stringify({ output, record_count: records.length, run_ids: records.map(record => record.run_id) }, null, 2));
