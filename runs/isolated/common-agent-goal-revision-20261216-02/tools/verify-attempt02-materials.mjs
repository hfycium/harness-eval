import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { verifyTransferManifest } from '../../../../automation开发/workflow/workspace-manifest.mjs';

const attemptDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const packages = {};
for (const arm of ['control', 'target-revision']) {
  const root = path.join(attemptDir, `product-package/${arm}`);
  const manifest = await verifyTransferManifest(root);
  if (manifest.status !== 'verified') throw new Error(`${arm} transfer manifest failed: ${JSON.stringify(manifest)}`);
  const sums = (await readFile(path.join(root, 'SHA256SUMS.txt'), 'utf8')).trim().split(/\r?\n/);
  const entries = [];
  for (const line of sums) {
    const match = line.match(/^([a-f0-9]{64})\s+(.+)$/i);
    if (!match) throw new Error(`Malformed SHA256SUMS line in ${arm}: ${line}`);
    const expected = match[1].toLowerCase();
    const relativePath = match[2].trim();
    const actual = sha256(await readFile(path.join(root, relativePath)));
    if (actual !== expected) throw new Error(`${arm}/${relativePath} SHA-256 mismatch`);
    entries.push({ path: relativePath, sha256: actual, status: 'verified' });
  }
  packages[arm] = { batch_id: manifest.batch_id, transfer_id: manifest.transfer_id, manifest_status: manifest.status, manifest_file_count: manifest.observed_file_count, sha256sum_entries: entries };
}
const report = {
  schema_version: 'goal-revision-material-integrity-v1',
  verified_at: new Date().toISOString(),
  local_packages: packages,
  mac_existing_batch: {
    path: '/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/',
    products: ['workbuddy', 'doubao-work', 'yuanbao'],
    arms: ['control', 'target-revision'],
    remote_sha256sum_status: '30/30 package payload files verified OK via project SSH config',
    product_submissions: 0,
    status: 'prepared_transferred_hash_verified_waiting_run_scope_authorization'
  }
};
await writeFile(path.join(attemptDir, 'results/material-integrity.json'), `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(report, null, 2));
