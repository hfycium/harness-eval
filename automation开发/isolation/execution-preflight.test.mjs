import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildExecutionPreflightCommand,
  executionContractSha256,
  normalizeExecutionContract,
  parseExecutionPreflight,
} from './execution-preflight.mjs';

const contract = () => normalizeExecutionContract({
  version: 'execution-contract-v1',
  working_directory: '/workspace',
  directories: [{path: 'output', writable: true, create_if_missing: true}],
  files: [{path: 'bin/transfer', readable: true, executable: true}],
  interpreters: [{command: 'python3', version_args: ['--version']}],
  tools: [{name: 'transferctl'}],
  mounts: [{target: '/workspace', read_only: false}],
  probes: [{id: 'synthetic-cli-check', argv: ['/workspace/bin/transfer', '--self-test'], expected_exit_codes: [0]}],
  not_applicable: [{id: 'server_model_identity', reason: 'The server does not expose model identity to the runner.'}],
}, {productCommand: 'codex', productHome: '/codexhome'});

test('accepts a narrow contract with explicitly declared executable and output directory', () => {
  const normalized = contract();
  assert.equal(normalized.files.length, 1);
  assert.deepEqual(normalized.files[0], {path: 'bin/transfer', readable: true, writable: false, executable: true});
  assert.deepEqual(normalized.directories[0], {path: 'output', readable: false, writable: true, create_if_missing: true});
  assert.equal(normalized.probes[0].id, 'synthetic-cli-check');
  assert.deepEqual(normalized.not_applicable, [{id: 'server_model_identity', status: 'not_applicable', reason: 'The server does not expose model identity to the runner.'}]);
});

test('rejects traversal paths and malformed permission declarations', () => {
  assert.throws(() => normalizeExecutionContract({files: [{path: '../answer.txt', executable: true}]}), /invalid_path/);
  assert.throws(() => normalizeExecutionContract({files: [{path: 'bin\\tool', executable: true}]}), /invalid_path/);
  assert.throws(() => normalizeExecutionContract({files: [{path: 'bin/tool', executable: 'yes'}]}), /must_be_boolean/);
  assert.throws(() => normalizeExecutionContract({mounts: [{target: '/workspace'}]}), /read_only_required/);
  assert.throws(() => normalizeExecutionContract({probes: [{id: 'bad', argv: 'tool --help'}]}), /argv_required/);
  assert.throws(() => normalizeExecutionContract({not_applicable: [{id: 'internal', reason: ''}]}), /reason_required/);
});

test('builds runtime checks without changing permissions or widening them recursively', () => {
  const script = buildExecutionPreflightCommand(contract());
  assert.match(script, /file_not_executable:bin\/transfer/);
  assert.match(script, /file_path_escapes_workspace:bin\/transfer/);
  assert.match(script, /stat -c '%a'/);
  assert.match(script, /directory_write_probe:output/);
  assert.match(script, /directory:output:mode=/);
  assert.match(script, /directory_created_for_contract:output/);
  assert.match(script, /mount_contract_mismatch:\/workspace/);
  assert.match(script, /actual=\$__hb_mount_actual/);
  assert.match(script, /interpreter_missing:python3/);
  assert.match(script, /tool_missing:transferctl/);
  assert.match(script, /probe_failed:synthetic-cli-check/);
  assert.doesNotMatch(script, /\bchmod\b/);
  assert.doesNotMatch(script, /chmod\s+-R|find .* -exec chmod/);
});

test('preflight contract hashes are stable and change when requirements change', () => {
  const first = contract();
  assert.equal(executionContractSha256(first), executionContractSha256(contract()));
  const changed = normalizeExecutionContract({files: [{path: 'bin/transfer', executable: false}]});
  assert.notEqual(executionContractSha256(first), executionContractSha256(changed));
});

test('distinguishes passed, failed, not executed and not applicable without inferring success', () => {
  assert.deepEqual(parseExecutionPreflight('log\n__HARNESS_EXEC_PREFLIGHT__PASS:cwd=/workspace'), {status: 'passed', diagnostics: 'cwd=/workspace'});
  assert.deepEqual(parseExecutionPreflight('__HARNESS_EXEC_PREFLIGHT__FAIL:errors=file_not_executable:bin/transfer;checks=runtime_uid=1000:gid=1000;file:bin/transfer:mode=644'), {status: 'failed', diagnostics: 'errors=file_not_executable:bin/transfer;checks=runtime_uid=1000:gid=1000;file:bin/transfer:mode=644'});
  assert.deepEqual(parseExecutionPreflight('ordinary stderr'), {status: 'not_executed', diagnostics: null});
  assert.deepEqual(parseExecutionPreflight('__HARNESS_EXEC_PREFLIGHT__MAYBE:pass?'), {status: 'failed', diagnostics: 'invalid_preflight_evidence:__HARNESS_EXEC_PREFLIGHT__MAYBE:pass?'});
  assert.equal(contract().not_applicable[0].status, 'not_applicable');
});
