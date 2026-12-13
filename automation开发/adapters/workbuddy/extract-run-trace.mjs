import { createHash } from 'node:crypto';
import { lstat, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';

const sha256 = value => createHash('sha256').update(value).digest('hex');
const MAX_SOURCE_BYTES = 20_000_000;
const MAX_EVENT_TEXT_BYTES = 80_000;
const SENSITIVE_KEY = /(?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|authorization|credential)/i;

function parseJsonText(value) {
  if (typeof value !== 'string') return null;
  try { const parsed = JSON.parse(value); return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null; }
  catch { return null; }
}

function payloadFor(event) {
  return parseJsonText(event?.output?.text);
}

function parseArguments(event) {
  const value = event?.arguments;
  if (typeof value === 'string') return parseJsonText(value);
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

function redactText(value) {
  return value
    .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi, 'Bearer [REDACTED]')
    .replace(/\bsk-[A-Za-z0-9_-]{16,}\b/g, '[REDACTED_API_KEY]')
    .replace(/((?:api[_-]?key|access[_-]?token|refresh[_-]?token|password|passwd|secret|authorization|credential)\s*[:=]\s*)(?:"[^"]*"|'[^']*'|[^\s,;]+)/gi, '$1[REDACTED]');
}

function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [key, item] of Object.entries(value)) out[key] = SENSITIVE_KEY.test(key) ? '[REDACTED]' : redact(item);
    return out;
  }
  if (typeof value === 'string') return redactText(value);
  return value;
}

function compactTaskPayload(payload) {
  return {
    run_id: payload.run_id,
    case_id: payload.case_id ?? null,
    status: payload.status,
    task_sha256: payload.task_sha256 ?? null,
    prompt_sha256: payload.prompt_sha256 ?? null,
    artifact_count: Array.isArray(payload.artifacts) ? payload.artifacts.length : null,
    independent_task_verification: payload.independent_task_verification ?? null,
  };
}

function safeResult(event) {
  const payload = payloadFor(event);
  if (payload?.run_id && ['claimed', 'submitted', 'blocked'].includes(payload.status)) return { ...compactTaskPayload(payload), client_tool_status: event.status ?? null };
  const text = typeof event?.output?.text === 'string' ? redactText(event.output.text) : null;
  if (text === null) return { client_tool_status: event?.status ?? null, output_type: event?.output?.type ?? null, output_text: null };
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes <= MAX_EVENT_TEXT_BYTES) return { client_tool_status: event.status ?? null, output_type: event.output?.type ?? null, output_text: text };
  return { client_tool_status: event.status ?? null, output_type: event.output?.type ?? null, output_text_prefix: Buffer.from(text).subarray(0, MAX_EVENT_TEXT_BYTES).toString('utf8'), output_text_truncated: true, output_text_bytes: bytes };
}

function makeLines(bytes) {
  const rows = [];
  const lines = bytes.toString('utf8').split(/\r?\n/);
  for (let index = 0; index < lines.length; index++) {
    if (!lines[index].trim()) continue;
    let event;
    try { event = JSON.parse(lines[index]); }
    catch { throw new Error(`malformed session JSONL at line ${index + 1}`); }
    rows.push({ line: index + 1, event });
  }
  return rows;
}

function findClaimAndTerminal(rows, runId) {
  const claims = [];
  const terminals = [];
  for (let index = 0; index < rows.length; index++) {
    const { event } = rows[index];
    if (event.type !== 'function_call_result') continue;
    const payload = payloadFor(event);
    if (payload?.run_id !== runId) continue;
    if (payload.status === 'claimed') claims.push({ index, payload, event });
    if (payload.status === 'submitted' || payload.status === 'blocked') terminals.push({ index, payload, event });
  }
  if (claims.length !== 1) throw new Error(claims.length ? 'run claim is ambiguous in session' : 'run claim is missing from session');
  const claim = claims[0];
  const terminalMatches = terminals.filter(item => item.index > claim.index);
  if (terminalMatches.length > 1) throw new Error('run submission is ambiguous in session');
  const terminal = terminalMatches[0] ?? null;
  const nextClaim = rows.findIndex((row, index) => index > claim.index && row.event.type === 'function_call_result' && payloadFor(row.event)?.status === 'claimed');
  const nextUserMessage = rows.findIndex((row, index) => index > claim.index && row.event.type === 'message' && row.event.role === 'user');
  const boundaryCandidates = [terminal?.index ?? -1, nextClaim, nextUserMessage].filter(index => index >= 0);
  const endIndex = boundaryCandidates.length ? Math.min(...boundaryCandidates) : rows.length - 1;
  return { claim, terminal, startIndex: claim.index, endIndex, complete: Boolean(terminal && terminal.index === endIndex) };
}

function normalizeToolName(event, args) {
  if (event.name === 'DeferExecuteTool' && typeof args?.toolName === 'string') return args.toolName;
  return typeof event.name === 'string' ? event.name : null;
}

function buildTraceEvents(rows, runId, caseId, sourcePath, sourceHash, startIndex, endIndex) {
  const inRange = rows.slice(startIndex, endIndex + 1);
  const calls = new Map();
  const results = new Map();
  for (const row of inRange) {
    const { event } = row;
    if (event.type === 'function_call' && typeof event.callId === 'string') {
      if (calls.has(event.callId)) throw new Error(`duplicate call ID in run segment: ${event.callId}`);
      calls.set(event.callId, row);
    } else if (event.type === 'function_call_result' && typeof event.callId === 'string') {
      if (results.has(event.callId)) throw new Error(`duplicate result ID in run segment: ${event.callId}`);
      results.set(event.callId, row);
    }
  }

  const normalized = [];
  const add = (kind, row, callId, toolName, data) => normalized.push({
    schema_version: '0.1', run_id: runId, case_id: caseId ?? null, product_id: 'workbuddy', event_type: kind,
    tool_name: toolName, call_id: callId, timestamp: row.event.timestamp ?? null, data,
    source: { file: sourcePath, sha256: sourceHash, line: row.line },
  });

  for (const [callId, row] of calls) {
    const event = row.event;
    const args = parseArguments(event);
    if (!args) throw new Error(`unsupported tool arguments at line ${row.line}`);
    const toolName = normalizeToolName(event, args);
    const payloadArgs = event.name === 'DeferExecuteTool' ? (args.params ?? {}) : args;
    add('tool_call', row, callId, toolName, redact(payloadArgs));
    const resultRow = results.get(callId);
    if (resultRow) add('tool_result', resultRow, callId, toolName, safeResult(resultRow.event));
  }
  for (const [callId, row] of results) if (!calls.has(callId)) throw new Error(`orphan tool result at line ${row.line}`);
  normalized.sort((left, right) => left.source.line - right.source.line);
  return { events: normalized, calls: calls.size, paired: [...calls.keys()].filter(id => results.has(id)).length, unpaired: [...calls.keys()].filter(id => !results.has(id)) };
}

export async function locateSession(projectsDir, runId) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,159}$/.test(runId)) throw new Error('invalid run ID');
  const root = await realpath(projectsDir);
  const found = [];
  let visited = 0;
  async function scan(dir, depth) {
    if (depth > 8) throw new Error('projects path exceeds depth limit');
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (++visited > 20000) throw new Error('projects path exceeds scan limit');
      if (entry.isSymbolicLink()) continue;
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) await scan(file, depth + 1);
      else if (entry.isFile() && entry.name.endsWith('.jsonl')) {
        const info = await lstat(file);
        if (info.size > MAX_SOURCE_BYTES) continue;
        let rows;
        try { rows = makeLines(await readFile(file)); } catch { continue; }
        try { findClaimAndTerminal(rows, runId); found.push(file); } catch { /* not the session for this run */ }
      }
    }
  }
  await scan(root, 0);
  if (found.length !== 1) throw new Error(found.length ? 'multiple sessions contain the run claim' : 'run claim session not found');
  return found[0];
}

export async function extractRunTrace({ source, runId, outputDir, runDir, outputRoot }) {
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{0,159}$/.test(runId)) throw new Error('invalid run ID');
  const reviewRoot = await realpath(outputRoot);
  const runRoot = await realpath(runDir);
  const target = path.resolve(outputDir);
  const targetParent = await realpath(path.dirname(target));
  const resolvedTarget = path.join(targetParent, path.basename(target));
  const inside = (base, value) => value === base || value.startsWith(base + path.sep);
  if (!inside(runRoot, resolvedTarget) || !inside(reviewRoot, runRoot) || resolvedTarget === runRoot) throw new Error('trace output must be inside this run directory and output root');
  const info = await lstat(source);
  if (!info.isFile() || info.isSymbolicLink() || info.size > MAX_SOURCE_BYTES) throw new Error('invalid WorkBuddy session source');
  const sourcePath = await realpath(source);
  const sourceBytes = await readFile(sourcePath);
  const sourceHash = sha256(sourceBytes);
  const rows = makeLines(sourceBytes);
  const segment = findClaimAndTerminal(rows, runId);
  const callRow = rows.find((row, index) => index < segment.claim.index && row.event.type === 'function_call' && row.event.callId === segment.claim.event.callId);
  const terminalCallRow = segment.terminal
    ? rows.find((row, index) => index < segment.terminal.index && row.event.type === 'function_call' && row.event.callId === segment.terminal.event.callId)
    : null;
  const startIndex = callRow ? rows.indexOf(callRow) : segment.startIndex;
  const trace = buildTraceEvents(rows, runId, segment.claim.payload.case_id ?? null, sourcePath, sourceHash, startIndex, segment.endIndex);
  const status = segment.complete && trace.unpaired === 0 ? 'run_segment_extracted' : 'partial_run_segment';
  const manifest = {
    schema_version: '0.1', converter: 'workbuddy-run-trace-0.1.0', run_id: runId,
    case_id: segment.claim.payload.case_id ?? null, product_id: 'workbuddy',
    source_file: sourcePath, source_sha256: sourceHash,
    source_session_id: callRow?.event.sessionId ?? segment.claim.event.sessionId ?? null,
    claim_call_line: callRow?.line ?? null,
    claim_result_line: rows[segment.claim.index].line,
    terminal_call_line: terminalCallRow?.line ?? null,
    terminal_result_line: segment.terminal ? rows[segment.terminal.index].line : null,
    capture_status: status, operation_scope: 'all client-visible tool call/result events between this run claim and its submit/blocked result',
    tool_calls: trace.calls, paired_tool_results: trace.paired, unpaired_tool_calls: trace.unpaired,
    reasoning_events_included: false, raw_session_copied: false,
    source_capture_completeness: 'unknown',
    missing: [
      ...(!segment.terminal ? ['run_terminal_result_missing'] : []),
      ...(trace.unpaired ? ['one_or_more_tool_results_missing'] : []),
      'hidden_model_reasoning_not_collected', 'client_log_completeness_not_independently_verified',
    ],
    events_sha256: null,
  };
  const eventBytes = Buffer.from(trace.events.map(event => JSON.stringify(event)).join('\n') + (trace.events.length ? '\n' : ''), 'utf8');
  manifest.events_sha256 = sha256(eventBytes);
  await mkdir(resolvedTarget, { recursive: false });
  await writeFile(path.join(resolvedTarget, 'tool-events.jsonl'), eventBytes, { flag: 'wx' });
  await writeFile(path.join(resolvedTarget, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', { flag: 'wx' });
  return manifest;
}
