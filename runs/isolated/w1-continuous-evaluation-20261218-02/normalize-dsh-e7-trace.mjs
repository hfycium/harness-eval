import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

export function normalizeDshEvents(rawEvents, {runId, executionStatus = 'completed', rawSourceSha256 = null} = {}) {
  if (!Array.isArray(rawEvents) || !runId) throw new Error('invalid_normalizer_input');
  const normalized = [];
  const push = value => normalized.push({...value, seq: normalized.length + 1});
  push({event_type: 'run_started', run_id: runId, source: 'dsh_cli_jsonl'});

  const called = new Map();
  const returned = new Map();
  for (const item of rawEvents) {
    if (item?.type === 'tool_call' && typeof item.callId === 'string') called.set(item.callId, item);
    if (item?.type === 'tool_result' && typeof item.callId === 'string') returned.set(item.callId, item);
  }

  const emitted = new Set();
  for (const item of rawEvents) {
    if (item?.type === 'run_created') continue;
    if (item?.type === 'tool_call') {
      const id = item.callId;
      if (typeof id !== 'string' || emitted.has(id)) continue;
      emitted.add(id);
      const result = returned.get(id) ?? null;
      const input = item.input && typeof item.input === 'object' ? item.input : {};
      const toolCall = {
        tool_name: item.tool ?? null,
        arguments: input,
        tool_call_id: id,
      };
      if (result) toolCall.provider_executed = true;
      push({
        event_type: 'tool',
        tool_call: toolCall,
        tool_result: result?.result ?? null,
        raw_event: {tool_call: item, tool_result: result},
        source_adapter: 'dsh-jsonl-to-tracetrial-e7-v1',
      });
      continue;
    }
    if (item?.type === 'tool_result') continue;

    const eventType = item?.type === 'final' || item?.type === 'text'
      ? 'assistant_message'
      : item?.type === 'session' ? 'session'
        : item?.type === 'thinking' ? 'thinking'
          : item?.type === 'status' ? 'status'
            : 'native_event';
    const event = {event_type: eventType, raw_event: item, source_type: item?.type ?? null};
    if (eventType === 'assistant_message') event.content = item.text ?? item.content ?? '';
    if (eventType === 'status') {
      event.phase = item.phase ?? null;
      event.turn = item.turn ?? null;
      event.step = item.step ?? null;
      if (item.usage && typeof item.usage === 'object') event.usage = item.usage;
    }
    if (eventType === 'thinking') event.text = item.text ?? '';
    push(event);
  }

  const finalPresent = rawEvents.some(item => item?.type === 'final');
  const allCallsReturned = [...called.keys()].every(id => returned.has(id));
  const traceComplete = executionStatus === 'completed' && finalPresent && allCallsReturned;
  push({event_type: 'run_finished', run_id: runId, status: executionStatus, trace_complete: traceComplete});
  const summary = {
    status: executionStatus === 'completed' ? 'finished' : executionStatus,
    trace_complete: traceComplete,
    last_event_seq: normalized.at(-1).seq,
    source: 'DSH CLI JSONL, mechanically normalized; raw events.jsonl retained as source evidence',
    source_raw_sha256: rawSourceSha256,
    source_event_count: rawEvents.length,
    normalized_tool_call_count: emitted.size,
    unmatched_tool_call_ids: [...called.keys()].filter(id => !returned.has(id)),
    note: 'No error flag or typed exit code is synthesized. DSH tool_result.status describes tool-call completion; command output remains in the exact raw result text.',
  };
  return {events: normalized, summary};
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const [inputPath, outputDir, runId, executionStatus = 'completed'] = process.argv.slice(2);
  if (!inputPath || !outputDir || !runId) {
    console.error('usage: node normalize-dsh-e7-trace.mjs <events.jsonl> <out-dir> <run-id> [execution-status]');
    process.exit(2);
  }
  const bytes = await readFile(inputPath);
  const rawEvents = bytes.toString('utf8').split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const result = normalizeDshEvents(rawEvents, {runId, executionStatus, rawSourceSha256: sha256(bytes)});
  await mkdir(outputDir, {recursive: true});
  await writeFile(path.join(outputDir, 'events.json'), `${JSON.stringify(result.events, null, 2)}\n`);
  await writeFile(path.join(outputDir, 'summary.json'), `${JSON.stringify(result.summary, null, 2)}\n`);
  console.log(JSON.stringify({status: result.summary.status, trace_complete: result.summary.trace_complete, tool_calls: result.summary.normalized_tool_call_count, raw_sha256: result.summary.source_raw_sha256}));
}
