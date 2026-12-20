import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const readJson = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8').replace(String.fromCharCode(0xFEFF), ''));
const manifest = readJson('../../runs/review/work-items/execution-environment-baseline-20261215.json');
const schema = readJson('../../docs/schemas/execution-environment-baseline.schema.json');

test('execution baseline inventories endpoints, runner fingerprints, and credential safety', () => {
  assert.equal(manifest.schema_version, '1.0.0');
  assert.deepEqual(manifest.endpoints.map(x => x.id).sort(), ['mac', 'management', 'workstation']);
  const e7 = manifest.runners.find(x => x.product === 'codex' && x.version.startsWith('0.145.0'));
  const dsh = manifest.runners.find(x => x.product === 'dsh');
  assert.equal(e7.image_digest, 'sha256:1cce34924e3c33eff61f12a27f31b7f3a53f191b19b76974e65e4e52f426dfb9');
  assert.match(e7.sha256, /^[a-f0-9]{64}$/);
  assert.equal(dsh.image_digest, 'sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540');
  assert.match(dsh.sha256, /^[a-f0-9]{64}$/);
  assert.equal(dsh.profile_seed_status, 'verified_empty_mode_0700');
  assert.equal(manifest.credential_policy.value_exposed, false);
  assert.equal(manifest.credential_policy.transferred_this_task, false);
  assert.equal(manifest.model_policy.reasoning_effort, 'high');
  assert.match(manifest.fallback_warning_analysis.meaning, /local metadata/);
  assert.ok(manifest.fallback_warning_analysis.not_established.includes('Provider selected a different model'));
  assert.equal(schema.properties.runners.items.properties.profile_source.type, 'string');
});



