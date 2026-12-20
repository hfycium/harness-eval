import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const runDir = path.resolve(process.argv[2] ?? '');
if (!process.argv[2]) throw new Error('usage: node normalize-dsh-v1-trace.mjs <recovered-run-dir>');
const parseLines = text => text.split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
const raw = parseLines(await readFile(path.join(runDir, 'events.jsonl'), 'utf8'));
const run = JSON.parse(await readFile(path.join(runDir, 'run.json'), 'utf8'));
const turns = JSON.parse(await readFile(path.join(runDir, 'turns.json'), 'utf8'));
const session = turns.session_id ?? null;
const calls = new Map();
const results = new Map();
for (const event of raw) {
  if (event.type === 'tool_call') calls.set(event.callId, event);
  if (event.type === 'tool_result') results.set(event.callId, event);
}

const events = [];
const push = (event_type, values = {}) => events.push({ seq: events.length + 1, event_type, ...values });
let turn = null;
push('conversation_started', { native_session_id: session, mode: 'fixed_turns' });
for (const event of raw) {
  if (event.type === 'status' && event.phase === 'turn_start') {
    turn = Number(event.turn);
    push('conversation_turn_started', { turn_index: turn, native_session_id: session });
    push('run_started', { conversation_turn: turn, native_session_id: session });
  } else if (event.type === 'tool_call') {
    const result = results.get(event.callId);
    const toolName = String(event.tool ?? 'unknown');
    const args = event.input ?? {};
    push('tool', {
      conversation_turn: turn,
      native_session_id: session,
      tool_call: {
        tool_call_id: String(event.callId ?? ''),
        tool_name: toolName,
        provider_executed: true,
        arguments: args
      },
      tool_result: {
        tool_call_id: String(result?.callId ?? event.callId ?? ''),
        tool_name: String(result?.tool ?? toolName),
        status: result?.status ?? 'missing',
        content: result?.result ?? null,
        exit_code: result?.status === 'completed' ? 0 : null
      }
    });
  } else if (event.type === 'final') {
    push('assistant_message', {
      conversation_turn: turn,
      native_session_id: session,
      content: String(event.text ?? '')
    });
  } else if (event.type === 'status' && event.phase === 'turn_end') {
    push('run_finished', {
      conversation_turn: turn,
      native_session_id: session,
      status: event.reason?.kind ?? 'completed',
      exit_code: run.execution?.completion_evidence?.container_exit_code ?? null,
      trace_complete: !run.execution?.completion_evidence?.timed_out
    });
    push('conversation_turn_finished', {
      turn_index: turn,
      native_session_id: session,
      status: 'finished'
    });
  }
}
push('conversation_finished', {
  native_session_id: session,
  status: run.execution?.status === 'completed' ? 'finished' : 'failed'
});

const traceDir = path.join(runDir, 'artifacts', 'trace', 'dsh-v1-native-cli');
await mkdir(traceDir, { recursive: true });
await writeFile(path.join(traceDir, 'events.json'), JSON.stringify(events, null, 2) + '\n', 'utf8');
const summary = {
  status: run.execution?.status === 'completed' ? 'finished' : 'failed',
  trace_complete: run.execution?.status === 'completed'
    && run.execution?.completion_evidence?.container_exit_code === 0
    && run.execution?.completion_evidence?.timed_out === false
    && turns.turns_received === 10,
  exit_code: run.execution?.completion_evidence?.container_exit_code ?? null,
  timed_out: run.execution?.completion_evidence?.timed_out ?? null,
  conversation: {
    mode: 'fixed_turns',
    native_session_id: session,
    native_session_ids: session ? [session] : [],
    new_session_before_turns: [],
    turns_completed: turns.turns_received
  },
  source: 'DSH native headless JSON event stream; normalized without altering source events.jsonl',
  raw_event_count: raw.length,
  normalized_event_count: events.length,
  call_count: calls.size,
  result_count: results.size
};
await writeFile(path.join(traceDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ trace_dir: path.relative(runDir, traceDir), raw_events: raw.length, normalized_events: events.length, calls: calls.size, results: results.size, turns: turns.turns_received, same_session: turns.same_session, summary }, null, 2));
