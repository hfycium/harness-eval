import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { evaluateStrict } from '../../../automation开发/scorers/score-theagentcompany-sql-strict.mjs';

const products = [
  { id: 'codex', run: 'runs/自动化/2026-11-25T142449-690Z-theagentcompany-ds-sql-exercise-codex-55afbe69', prior: 'runs/复核/theagentcompany-sql-codex-01/verification.json' },
  { id: 'dsh', run: 'runs/自动化/2026-11-25T144309-714Z-theagentcompany-ds-sql-exercise-dsh-da44100f', prior: 'runs/复核/theagentcompany-sql-dsh-01/verification.json' },
  { id: 'workbuddy', run: 'runs/自动化/2026-11-25T144602-539Z-theagentcompany-ds-sql-exercise-workbuddy-b9bbb4d7', prior: 'runs/复核/theagentcompany-sql-workbuddy-01/verification.json' },
  { id: 'doubao-work', run: 'runs/自动化/2026-11-25T145601-627Z-theagentcompany-ds-sql-exercise-doubao-work-67ca1446', prior: 'runs/复核/theagentcompany-sql-doubao-work-01/verification.json' },
];
const root = path.resolve('runs/复核/2026-12-04-sql-strict-format-audit/products');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const summary = [];

for (const product of products) {
  const prior = JSON.parse(await readFile(product.prior, 'utf8'));
  let audit;
  try {
    audit = await evaluateStrict(product.run);
  } catch (error) {
    const runRecord = JSON.parse(await readFile(path.join(product.run, 'run.json'), 'utf8'));
    const artifactIntegrity = [];
    for (const artifact of runRecord.artifacts ?? []) {
      const bytes = await readFile(path.join(product.run, artifact.evidence_path));
      artifactIntegrity.push({ path: artifact.evidence_path, recorded_sha256: artifact.sha256, current_sha256: sha(bytes), matches: sha(bytes) === artifact.sha256 });
    }
    audit = {
      record_version: '1.0',
      evaluator: 'theagentcompany-sql-strict-diagnostic-1.0',
      run_id: runRecord.run_id,
      product_id: product.id,
      case_id: runRecord.task?.case_id ?? null,
      audit_status: 'blocked',
      strict_format_correctness: 'unknown',
      strict_format_score: null,
      maximum: 6,
      benchmark_score: null,
      reason: error.message,
      historical_local_score: prior.score,
      artifact_integrity: artifactIntegrity,
      comparison_note: '未对哈希与历史运行记录不一致的当前产物快照给出严格格式分。',
    };
  }
  const outputDir = path.join(root, product.id);
  await mkdir(outputDir, { recursive: true });
  await writeFile(path.join(outputDir, 'strict-verification.json'), `${JSON.stringify(audit, null, 2)}\n`, { flag: 'w' });
  summary.push({
    product_id: product.id,
    run_id: audit.run_id,
    historical_local_score: prior.score,
    strict_audit_status: audit.audit_status,
    strict_format_score: audit.strict_format_score,
    evidence: `${product.id}/strict-verification.json`,
  });
}
summary.push({ product_id: 'yuanbao-expert', run_id: null, historical_local_score: null, strict_audit_status: 'not_run', strict_format_score: null, note: 'The SQL attachment attempt did not enter the task; no product artifacts exist.' });
const result = {
  date: '2026-12-04',
  scorer: 'theagentcompany-sql-strict-diagnostic-1.0',
  scope: 'supplementary audit of archived product artifacts; does not change prior scores',
  artifact_note: 'DSH and Doubao Work artifacts currently use CRLF line endings; converting CRLF to LF exactly reproduces every original manifest hash. The recovered text was used in memory; archived files were not modified.',
  results: summary,
};
await writeFile(path.join(root, 'summary.json'), `${JSON.stringify(result, null, 2)}\n`, { flag: 'w' });
console.log(JSON.stringify(summary, null, 2));
