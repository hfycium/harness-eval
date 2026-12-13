import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { YuanbaoWebAdapter, normalizeYuanbaoObservations, yuanbaoArtifactFormat, yuanbaoCapabilityAdmission, yuanbaoDownloadMode } from './yuanbao-web.mjs';

const hash = async path => createHash('sha256').update(await readFile(new URL(path, import.meta.url))).digest('hex');
test('only the reviewed frozen file case is admitted by capability mapping', async () => {
  const evidence = { caseSha256: await hash('../../cases/smoke/yuanbao-web-text/case.json'), promptSha256: await hash('../../cases/smoke/yuanbao-web-text/prompt.md'), inputSha256: await hash('../../cases/smoke/yuanbao-web-text/input.txt') };
  assert.equal(yuanbaoCapabilityAdmission(evidence).status, 'ready');
  for (const field of Object.keys(evidence)) assert.equal(yuanbaoCapabilityAdmission({ ...evidence, [field]: 'changed' }).status, 'not_admitted');
  assert.equal(yuanbaoCapabilityAdmission(undefined).status, 'not_admitted');
});
test('unknown TXT cases and declared command capabilities remain blocked', () => {
  const adapter = new YuanbaoWebAdapter();
  const task = { case_id: 'other', capabilities: ['native_command'], input_destination: 'input.txt', expected_artifacts: ['result.txt'] };
  const result = adapter.preflight({ entry_id: 'yuanbao-web-playwright' }, { task, interactive: true, timeoutSeconds: 900, taskEvidence: {} });
  assert.equal(result.status, 'not_admitted');
  assert.ok(result.missing.includes('task_capability_not_reviewed'));
});
test('reviewed XLSX case is bound to all three exact hashes and matching artifact format', async () => {
  const evidence = { caseSha256: await hash('../../cases/smoke/yuanbao-web-xlsx/case.json'), promptSha256: await hash('../../cases/smoke/yuanbao-web-xlsx/prompt.md'), inputSha256: await hash('../../cases/public/spreadsheetbench-59196/inputs/sample_data_200/spreadsheet/59196/1_59196_input.xlsx') };
  const admission = yuanbaoCapabilityAdmission(evidence);
  assert.equal(admission.capability, 'xlsx_file_roundtrip');
  for (const field of Object.keys(evidence)) assert.equal(yuanbaoCapabilityAdmission({ ...evidence, [field]: 'changed' }).status, 'not_admitted');
  assert.equal(yuanbaoArtifactFormat(['outputs/result.xlsx'], admission.capability), 'xlsx');
  assert.equal(yuanbaoArtifactFormat(['outputs/result.txt'], admission.capability), null);
  assert.equal(yuanbaoArtifactFormat(['outputs/result.xlsx'], 'unknown'), null);
  assert.equal(yuanbaoArtifactFormat(['a.xlsx', 'b.xlsx'], admission.capability), null);
});
test('Yuanbao artifact export distinguishes workspace menu from format-menu download', () => {
  assert.equal(yuanbaoDownloadMode(1, 0), 'workspace_menu');
  assert.equal(yuanbaoDownloadMode(0, 1), 'format_menu');
  assert.equal(yuanbaoDownloadMode(0, 0), null);
  assert.equal(yuanbaoDownloadMode(1, 1), null);
});
test('reviewed 59196 editing case is bound to the frozen case, prompt and input', async () => {
  const evidence = { caseSha256: await hash('../../cases/public/spreadsheetbench-59196/case.json'), promptSha256: await hash('../../cases/public/spreadsheetbench-59196/prompt.md'), inputSha256: await hash('../../cases/public/spreadsheetbench-59196/inputs/sample_data_200/spreadsheet/59196/1_59196_input.xlsx') };
  const admission = yuanbaoCapabilityAdmission(evidence);
  assert.equal(admission.capability, 'xlsx_file_edit');
  assert.equal(yuanbaoArtifactFormat(['outputs/59196_output.xlsx'], admission.capability), 'xlsx');
  for (const field of Object.keys(evidence)) assert.equal(yuanbaoCapabilityAdmission({ ...evidence, [field]: 'changed' }).status, 'not_admitted');
});
test('reviewed XLSX style probe is bound to its frozen inputs', async () => {
  const evidence = { caseSha256: await hash('../../cases/smoke/yuanbao-xlsx-style/case.json'), promptSha256: await hash('../../cases/smoke/yuanbao-xlsx-style/prompt.md'), inputSha256: await hash('../../cases/public/spreadsheetbench-59196/inputs/sample_data_200/spreadsheet/59196/1_59196_input.xlsx') };
  assert.equal(yuanbaoCapabilityAdmission(evidence).capability, 'xlsx_file_edit');
  for (const field of Object.keys(evidence)) assert.equal(yuanbaoCapabilityAdmission({ ...evidence, [field]: 'changed' }).status, 'not_admitted');
});

test('Yuanbao observations drop adapter-only fields before returning to Runner', () => {
  const detailed = [{ source: 'adapter_session', event: 'attachment_ready', status: 'ready', timestamp: '2026-11-29T08:40:50.000Z', filename_candidate_count: 2, uploading: false }];
  assert.deepEqual(normalizeYuanbaoObservations(detailed), [{ source: 'adapter_session', event: 'attachment_ready', status: 'ready', timestamp: '2026-11-29T08:40:50.000Z' }]);
  assert.equal(detailed[0].filename_candidate_count, 2);
  assert.throws(() => normalizeYuanbaoObservations(null), /must be an array/);
});
