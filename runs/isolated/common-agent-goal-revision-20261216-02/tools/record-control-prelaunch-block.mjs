import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attempt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(attempt, '../../..');
const runId = '2026-12-16T094307-841Z-CE-GOAL-REVISION-001-codex-control-attempt02-cc220f90';
const refs = [];
for (const relative of [
  'results/dispatch-start-control.json',
  'results/s4-preflight.json',
]) {
  const bytes = await readFile(path.join(attempt, relative));
  refs.push({ path: path.relative(repo, path.join(attempt, relative)).replaceAll('\\', '/'), sha256: createHash('sha256').update(bytes).digest('hex') });
}
const observation = {
  schema_version: 'dispatch-state-observation-v1',
  run_id: runId,
  observed_state: 'failed',
  observed_at: new Date().toISOString(),
  verified_by: 'Worker1 / W1-GOAL-REVISION-CODEX-RECOVERY-02',
  reason: 'Runner stopped before run directory, container, or model request because the staged Windows-only credential loader could not load the existing protected workstation credential. The SSH command returned credential_unavailable; a read-only remote check confirmed the protected credential file is present with mode 0600, the planned run directory is absent, and no matching Codex container exists. This is a prelaunch infrastructure failure, not a product result.',
  checked_sources: ['dispatch_ledger', 'product_session_or_queue'],
  evidence_refs: refs,
};
await writeFile(path.join(attempt, 'results/control-attempt02-prelaunch-block.json'), `${JSON.stringify(observation, null, 2)}\n`);
console.log(JSON.stringify(observation, null, 2));
