import test from 'node:test';
import assert from 'node:assert/strict';
import {cp, mkdtemp, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {recoverTurnSnapshots, writeTurnSnapshot} from './turn-snapshot-store.mjs';

test('creates and recovers four sequential snapshots under a missing directory', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'dsh-turn-snapshots-'));
  const artifacts = path.join(root, 'artifacts');
  const states = [1, 2, 3, 4].map(turn => ({turn, items: [{id: 'SYN-001', status: `state-${turn}`}]}));
  try {
    const writes = [];
    for (let i = 0; i < states.length; i++) writes.push(await writeTurnSnapshot(artifacts, i + 1, states[i]));
    const returnedArtifacts = path.join(root, 'returned', 'artifacts');
    await cp(artifacts, returnedArtifacts, {recursive: true, errorOnExist: true});
    const recovered = await recoverTurnSnapshots(returnedArtifacts, 4);
    assert.deepEqual(recovered.map(x => x.state), states);
    assert.deepEqual(recovered.map(x => x.sha256), writes.map(x => x.sha256));
    assert.deepEqual(recovered.map(x => x.path), [1, 2, 3, 4].map(n => `turn-snapshots/turn-${String(n).padStart(2, '0')}.json`));
    await assert.rejects(writeTurnSnapshot(artifacts, 1, states[0]), error => {
      assert.equal(error.code, 'SNAPSHOT_WRITE_FAILED');
      assert.match(error.message, /turn=1:path=turn-snapshots\/turn-01\.json:cause=EEXIST/);
      return true;
    });
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});

test('rejects malformed turn identities and snapshot states', async () => {
  await assert.rejects(writeTurnSnapshot(os.tmpdir(), 0, {turn: 1}), /turn_must_be_positive_integer/);
  await assert.rejects(writeTurnSnapshot(os.tmpdir(), 1, null), /snapshot_state_must_be_object/);
});

test('reports a contextual error when the artifact root cannot host a snapshot directory', async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), 'dsh-turn-snapshot-error-'));
  const artifactFile = path.join(root, 'artifacts');
  try {
    await writeFile(artifactFile, 'synthetic blocker');
    await assert.rejects(writeTurnSnapshot(artifactFile, 1, {turn: 1}), error => {
      assert.equal(error.code, 'SNAPSHOT_WRITE_FAILED');
      assert.match(error.message, /turn=1:path=turn-snapshots\/turn-01\.json:cause=ENOTDIR/);
      return true;
    });
  } finally {
    await rm(root, {recursive: true, force: true});
  }
});
