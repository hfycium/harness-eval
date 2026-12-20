import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openEvaluationDispatchLedger } from '../../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const attempt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(attempt, '../../..');
const ledgerPath = path.join(attempt, 'dispatch-ledger.sqlite');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const rel = file => path.relative(repo, file).replaceAll('\\', '/');
const runIds = [
  '2026-12-16T063830-238Z-CE-GOAL-REVISION-001-codex-control-codex-container-eaf3e920',
  '2026-12-16T094307-841Z-CE-GOAL-REVISION-001-codex-control-attempt02-cc220f90',
  '2026-12-16T094307-841Z-CE-GOAL-REVISION-001-codex-target-revision-attempt02-cc220f90',
  '2026-12-16T101618-463Z-CE-GOAL-REVISION-001-codex-control-attempt03-27322841',
  '2026-12-16T101618-463Z-CE-GOAL-REVISION-001-codex-target-revision-attempt03-27322841'
];
const ledger = openEvaluationDispatchLedger(ledgerPath);
let claims;
try { claims = runIds.map(run_id => { const claim = ledger.getClaim(run_id); return { run_id, state: claim?.executionState ?? 'missing', identity_key: claim?.identityKey ?? null, rerun_of: claim?.rerunOf ?? null }; }); }
finally { ledger.close(); }
const evidenceRefs = [];
for (const [runId, pathValue] of [
  [runIds[0], 'runs/isolated/common-agent-goal-revision-20261216-01/results/workstation-return/codex/control/run.json'],
  [runIds[1], 'runs/isolated/common-agent-goal-revision-20261216-02/results/control-attempt02-prelaunch-block-v2.json'],
  [runIds[2], 'runs/isolated/common-agent-goal-revision-20261216-02/results/target-attempt02-not-started.json'],
  [runIds[3], 'runs/isolated/common-agent-goal-revision-20261216-02/results/workstation-return/codex/control/2026-12-16T101618-463Z-CE-GOAL-REVISION-001-codex-control-attempt03-27322841/run.json'],
  [runIds[4], 'runs/isolated/common-agent-goal-revision-20261216-02/results/workstation-return/codex/target-revision/2026-12-16T101618-463Z-CE-GOAL-REVISION-001-codex-target-revision-attempt03-27322841/run.json'],
]) {
  const bytes = await readFile(path.join(repo, pathValue));
  evidenceRefs.push({ run_id: runId, path: pathValue, sha256: sha(bytes) });
}
const record = { schema_version: 'dispatch-final-states-v1', task_id: 'W1-GOAL-REVISION-CODEX-RECOVERY-02', ledger_path: rel(ledgerPath), ledger_sha256: sha(await readFile(ledgerPath)), claims, evidence_refs: evidenceRefs };
const output = path.join(attempt, 'results/dispatch-final-states.json');
await writeFile(output, `${JSON.stringify(record, null, 2)}\n`);
const analysisPath = path.join(attempt, 'results/analysis-attempt03.json');
const analysis = JSON.parse(await readFile(analysisPath, 'utf8'));
analysis.dispatch_state_evidence = rel(output);
await writeFile(analysisPath, `${JSON.stringify(analysis, null, 2)}\n`);
const lifecyclePath = path.join(attempt, 'lifecycle.json');
const lifecycle = JSON.parse(await readFile(lifecyclePath, 'utf8'));
if (!lifecycle.gates.S9_scoring_review.evidence_paths.includes(rel(output))) lifecycle.gates.S9_scoring_review.evidence_paths.push(rel(output));
await writeFile(lifecyclePath, `${JSON.stringify(lifecycle, null, 2)}\n`);
console.log(JSON.stringify({ evidence: rel(output), ledger_sha256: record.ledger_sha256, claims }, null, 2));
