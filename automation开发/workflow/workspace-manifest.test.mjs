import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createTransferManifest, verifyTransferManifest } from './workspace-manifest.mjs';

test('transfer manifest preserves Unicode, spaces, duplicate payloads, empty files, and CRLF bytes', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'harness transfer é-'));
  try {
    const nested = path.join(root, '题包 中文', '文件夹 with spaces');
    await mkdir(nested, { recursive: true });
    await writeFile(path.join(nested, '内容.txt'), Buffer.from('alpha\r\nbeta\r\n', 'utf8'));
    await writeFile(path.join(root, 'copy one.txt'), 'same payload');
    await writeFile(path.join(root, 'copy two.txt'), 'same payload');
    await writeFile(path.join(root, 'empty.txt'), Buffer.alloc(0));
    await createTransferManifest(root, { batchId: 'synthetic-transfer', transferId: 'w1-infra-test', direction: 'local-to-endpoint' });
    assert.deepEqual(await verifyTransferManifest(root), {
      status: 'verified', batch_id: 'synthetic-transfer', transfer_id: 'w1-infra-test', declared_file_count: 4, observed_file_count: 4, missing: [], unexpected: [], mismatched: []
    });
  } finally {
    if (path.dirname(root) !== os.tmpdir() || !path.basename(root).startsWith('harness transfer é-')) throw new Error('unsafe test cleanup');
    await rm(root, { recursive: true, force: true });
  }
});

test('verification reports missing and hash-mismatched payloads without rewriting them', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'harness-transfer-'));
  try {
    await writeFile(path.join(root, 'missing.txt'), 'original');
    await writeFile(path.join(root, 'tamper.txt'), 'original');
    await createTransferManifest(root, { transferId: 'negative-cases' });
    await rm(path.join(root, 'missing.txt'));
    await writeFile(path.join(root, 'tamper.txt'), 'changed');
    const report = await verifyTransferManifest(root);
    assert.equal(report.status, 'failed');
    assert.deepEqual(report.missing, ['missing.txt']);
    assert.deepEqual(report.mismatched, ['tamper.txt']);
    assert.deepEqual(report.unexpected, []);
  } finally {
    if (path.dirname(root) !== os.tmpdir() || !path.basename(root).startsWith('harness-transfer-')) throw new Error('unsafe test cleanup');
    await rm(root, { recursive: true, force: true });
  }
});
