import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const runDir = path.resolve(process.argv[2] ?? '');
if (!process.argv[2]) throw new Error('usage: node normalize-codex-v1-trace.mjs <recovered-run-dir>');
const rawLines = (await readFile(path.join(runDir, 'stdout.log'), 'utf8')).split(/\r?\n/).filter(Boolean);
const raw = rawLines.map((line, index) => {
  try { return JSON.parse(line); } catch { throw new Error(`invalid CLI JSON at line ${index + 1}`); }
});
const run = JSON.parse(await readFile(path.join(runDir, 'run.json'), 'utf8'));
const turns = JSON.parse(await readFile(path.join(runDir, 'turns.json'), 'utf8'));
const sessionIds = [...new Set(raw.filter(e => e.type === 'thread.started' && e.thread_id).map(e => e.thread_id))];
const events = [];
const push = (event_type, values = {}) => events.push({ seq: events.length + 1, event_type, ...values });
let turn = 0;
let calls = 0;
push('conversation_started', { native_session_id: turns.session_id ?? null, mode: 'fixed_turns' });
for (const item of raw) {
  if (item.type === 'turn.started') {
    turn += 1;
    push('conversation_turn_started', { turn_index: turn, native_session_id: turns.session_id ?? null });
    push('run_started', { conversation_turn: turn, native_session_id: turns.session_id ?? null });
  } else if (item.type === 'item.completed' && item.item?.type === 'command_execution') {
    const command = item.item;
    const callId = `turn-${turn}-${command.id ?? `command-${calls + 1}`}`;
    calls += 1;
    push('tool', {
      conversation_turn: turn,
      native_session_id: turns.session_id ?? null,
      tool_call: { tool_call_id: callId, tool_name: 'command_execution', provider_executed: true, arguments: { command: command.command ?? '' } },
      tool_result: { tool_call_id: callId, tool_name: 'command_execution', status: command.status ?? (command.exit_code === 0 ? 'completed' : 'failed'), content: command.aggregated_output ?? null, exit_code: Number.isSafeInteger(command.exit_code) ? command.exit_code : null }
    });
  } else if (item.type === 'item.completed' && item.item?.type === 'agent_message') {
    push('assistant_message', { conversation_turn: turn, native_session_id: turns.session_id ?? null, content: String(item.item.text ?? '') });
  } else if (item.type === 'turn.completed') {
    push('run_finished', { conversation_turn: turn, native_session_id: turns.session_id ?? null, status: 'completed', exit_code: run.execution?.completion_evidence?.container_exit_code ?? null, trace_complete: !run.execution?.completion_evidence?.timed_out });
    push('conversation_turn_finished', { turn_index: turn, native_session_id: turns.session_id ?? null, status: 'finished' });
  }
}
push('conversation_finished', { native_session_id: turns.session_id ?? null, status: run.execution?.status === 'completed' ? 'finished' : 'failed' });
const traceDir = path.join(runDir, 'artifacts', 'trace', 'codex-v1-native-cli');
await mkdir(traceDir, { recursive: true });
await writeFile(path.join(traceDir, 'events.json'), JSON.stringify(events, null, 2) + '\n', 'utf8');
const summary = {
  status: run.execution?.status === 'completed' ? 'finished' : 'failed',
  trace_complete: run.execution?.status === 'completed' && run.execution?.completion_evidence?.container_exit_code === 0 && run.execution?.completion_evidence?.timed_out === false && turns.turns_received === 10,
  exit_code: run.execution?.completion_evidence?.container_exit_code ?? null,
  timed_out: run.execution?.completion_evidence?.timed_out ?? null,
  conversation: { mode: 'fixed_turns', native_session_id: turns.session_id ?? null, native_session_ids: sessionIds, new_session_before_turns: [], turns_completed: turns.turns_received },
  source: 'Codex native CLI JSONL stdout; normalized without altering the original stdout.log/raw-turn-events.jsonl',
  raw_event_count: raw.length,
  normalized_event_count: events.length,
  call_count: calls,
  thread_id_count: sessionIds.length
};
await writeFile(path.join(traceDir, 'summary.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({ trace_dir: path.relative(runDir, traceDir), raw_events: raw.length, normalized_events: events.length, calls, turns: turns.turns_received, thread_ids: sessionIds, same_session: turns.same_session, summary }, null, 2));
