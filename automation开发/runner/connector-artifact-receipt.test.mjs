import assert from 'node:assert/strict';
import test from 'node:test';
import { verifyConnectorArtifactReceipt } from './connector-artifact-receipt.mjs';

const digest = 'a'.repeat(64);
const runId = 'synthetic-run-01';
const caseId = 'synthetic-case';
const expectedArtifacts = ['outputs/result.txt'];
const resultSummary = {
  run_id: runId,
  case_id: caseId,
  status: 'submitted',
  artifacts_observed_by_connector: [{ path: 'outputs/result.txt', size_bytes: 7, sha256: digest }],
};
const archivedArtifacts = [{ path: 'outputs/result.txt', collection_status: 'collected', size_bytes: 7, sha256: digest }];

test('matches connector receipt to the collected archive by run, path, size, and hash', () => {
  const result = verifyConnectorArtifactReceipt({ runId, caseId, expectedArtifacts, resultSummary, archivedArtifacts });
  assert.equal(result.status, 'passed');
  assert.deepEqual(result.reasons, []);
});

test('rejects a connector hash that differs from the archived artifact', () => {
  const mismatchedSummary = structuredClone(resultSummary);
  mismatchedSummary.artifacts_observed_by_connector[0].sha256 = 'b'.repeat(64);
  const result = verifyConnectorArtifactReceipt({ runId, caseId, expectedArtifacts, resultSummary: mismatchedSummary, archivedArtifacts });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.some(reason => reason.endsWith('artifact_sha256_mismatch')));
});

test('rejects missing collection, wrong run identity, and incomplete receipt', () => {
  const result = verifyConnectorArtifactReceipt({
    runId,
    caseId,
    expectedArtifacts,
    resultSummary: { ...resultSummary, run_id: 'another-run', artifacts_observed_by_connector: [] },
    archivedArtifacts: [{ ...archivedArtifacts[0], collection_status: 'missing' }],
  });
  assert.equal(result.status, 'mismatch');
  assert.ok(result.reasons.includes('run_id_mismatch'));
  assert.ok(result.reasons.some(reason => reason.endsWith('required_artifact_not_in_connector_receipt')));
});
