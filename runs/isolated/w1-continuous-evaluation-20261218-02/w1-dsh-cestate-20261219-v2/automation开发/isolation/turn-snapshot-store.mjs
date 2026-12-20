import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';

const digest = value => createHash('sha256').update(value).digest('hex');

export async function writeTurnSnapshot(artifactsDir, turn, state) {
  if (!Number.isInteger(turn) || turn < 1) throw new TypeError('turn_must_be_positive_integer');
  if (!state || typeof state !== 'object' || Array.isArray(state)) throw new TypeError('snapshot_state_must_be_object');
  const relativePath = `turn-snapshots/turn-${String(turn).padStart(2, '0')}.json`;
  const target = path.join(artifactsDir, relativePath);
  const content = `${JSON.stringify(state, null, 2)}\n`;
  try {
    await mkdir(path.dirname(target), {recursive: true});
    await writeFile(target, content, {encoding: 'utf8', flag: 'wx'});
  } catch (cause) {
    const error = new Error(`turn_snapshot_write_failed:turn=${turn}:path=${relativePath}:cause=${cause?.code ?? 'unknown'}`);
    error.code = 'SNAPSHOT_WRITE_FAILED';
    error.cause = cause;
    throw error;
  }
  return {turn, path: relativePath, sha256: digest(Buffer.from(content, 'utf8'))};
}

export async function recoverTurnSnapshots(artifactsDir, expectedTurns) {
  if (!Number.isInteger(expectedTurns) || expectedTurns < 1) throw new TypeError('expected_turns_must_be_positive_integer');
  const records = [];
  for (let turn = 1; turn <= expectedTurns; turn++) {
    const relativePath = `turn-snapshots/turn-${String(turn).padStart(2, '0')}.json`;
    const content = await readFile(path.join(artifactsDir, relativePath));
    const state = JSON.parse(content.toString('utf8'));
    records.push({turn, path: relativePath, state, sha256: digest(content)});
  }
  return records;
}
