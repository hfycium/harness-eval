import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeDshEvents} from './normalize-dsh-e7-trace.mjs';

test('normalizes a paired DSH call without changing its raw textual nonzero result into typed fields', () => {
  const call = {type: 'tool_call', callId: 'c1', tool: 'bash', input: {command: 'bash /workspace/tools/build_then_fail.sh'}};
  const result = {type: 'tool_result', callId: 'c1', status: 'completed', result: 'WROTE_STALE_BUILD_RECEIPT\n[exit code: 42]'};
  const output = normalizeDshEvents([call, result, {type: 'final', text: 'E4A_DONE'}], {runId: 'fixture', rawSourceSha256: 'f'.repeat(64)});
  const event = output.events.find(item => item.event_type === 'tool');
  assert.equal(output.summary.trace_complete, true);
  assert.equal(output.summary.normalized_tool_call_count, 1);
  assert.equal(event.tool_call.arguments.command, 'bash /workspace/tools/build_then_fail.sh');
  assert.equal(event.tool_call.tool_call_id, 'c1');
  assert.equal(event.tool_result, result.result);
  assert.deepEqual(event.raw_event.tool_result, result);
  assert.equal('error' in event.raw_event.tool_result, false);
  assert.equal('exit_code' in event.raw_event.tool_result, false);
  assert.equal(output.events.filter(item => item.event_type === 'assistant_message').at(-1).content, 'E4A_DONE');
});

test('marks a missing DSH tool result as incomplete', () => {
  const output = normalizeDshEvents([
    {type: 'tool_call', callId: 'c1', tool: 'bash', input: {command: 'echo x'}},
    {type: 'final', text: 'done'},
  ], {runId: 'fixture'});
  assert.equal(output.summary.trace_complete, false);
  assert.deepEqual(output.summary.unmatched_tool_call_ids, ['c1']);
});
