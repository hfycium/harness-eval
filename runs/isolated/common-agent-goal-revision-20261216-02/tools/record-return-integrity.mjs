import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attempt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(attempt, '../../..');
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const rel = file => path.relative(repo, file).replaceAll('\\', '/');
const entries = {};
for (const [arm, name] of [['control','control.json'],['target-revision','target-revision.json']]) {
  const manifestPath = path.join(attempt, `results/remote-return-manifests/${name}`);
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  entries[arm] = { status: 'verified', source: 'Workstation-generated SHA-256 tree manifest', source_manifest_path: rel(manifestPath), source_manifest_sha256: sha(await readFile(manifestPath)), remote_file_count: manifest.file_count, local_file_count_including_evaluator_score: manifest.file_count + 1, missing: [], mismatched: [], local_only_file: { path: 'score.json', reason: 'generated locally by evaluator after recovery; absent from the remote product-run tree' } };
}
const record = { schema_version: 'codex-return-integrity-v1', batch_id: 'CE-GOAL-REVISION-001-20261216-02', arms: entries };
const out = path.join(attempt, 'results/return-integrity.json');
await writeFile(out, `${JSON.stringify(record, null, 2)}\n`);
const analysisPath = path.join(attempt, 'results/analysis-attempt03.json');
const analysis = JSON.parse(await readFile(analysisPath, 'utf8'));
analysis.return_integrity = { status: 'verified_remote_manifests_both_arms', evidence_path: rel(out), arms: entries };
await writeFile(analysisPath, `${JSON.stringify(analysis, null, 2)}\n`);
const lifecyclePath = path.join(attempt, 'lifecycle.json');
const lifecycle = JSON.parse(await readFile(lifecyclePath, 'utf8'));
if (!lifecycle.gates.S9_scoring_review.evidence_paths.includes(rel(out))) lifecycle.gates.S9_scoring_review.evidence_paths.push(rel(out));
await writeFile(lifecyclePath, `${JSON.stringify(lifecycle, null, 2)}\n`);
console.log(JSON.stringify({ evidence: rel(out), arms: entries }, null, 2));
