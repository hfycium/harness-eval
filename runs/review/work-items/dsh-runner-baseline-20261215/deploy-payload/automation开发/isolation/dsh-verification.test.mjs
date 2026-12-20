import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveDshVerification } from './dsh-verification.mjs';

test('preflight derives boundary and API smoke only from its own probe', () => {
  const result = deriveDshVerification({
    preflight: true,
    preflightRef: 'preflight-01',
    runStatus: 0,
    dshEvents: [{ type: 'tool_call' }, { type: 'tool_result', status: 'completed' }],
    probe: { verdict: 'boundary_holds', command_key_variable_present: 'no', dsh_process_key_variable_present: 'no' }
  });
  assert.equal(result.model_request_success, true);
  assert.equal(result.task_api_request_status, 'not_applicable');
  assert.equal(result.task_credential_absence_status, 'observed_absent');
});

test('task run never uses the preflight probe as task evidence and preserves unknown', () => {
  const result = deriveDshVerification({
    preflight: false,
    preflightRef: 'preflight-01',
    runStatus: 0,
    dshEvents: [{ type: 'tool_call', callId: 'c1' }, { type: 'tool_result', callId: 'c1', status: 'completed' }],
    probe: { verdict: 'boundary_holds', command_key_variable_present: 'no', dsh_process_key_variable_present: 'no' }
  });
  assert.equal(result.model_request_success, null);
  assert.equal(result.credential_environment_absent_in_dsh_process_and_command, null);
  assert.equal(result.task_api_request_status, 'unknown');
  assert.equal(result.task_execution_activity.status, 'observed');
  assert.equal(result.task_execution_activity.event_count, 2);
  assert.equal(result.isolation_preflight_ref, 'preflight-01');
});

test('task run without event activity remains unknown', () => {
  const result = deriveDshVerification({ preflight: false, runStatus: 1, dshEvents: [], probe: null });
  assert.equal(result.model_request_success, null);
  assert.equal(result.task_api_request_status, 'unknown');
  assert.equal(result.task_execution_activity.status, 'unknown');
});
