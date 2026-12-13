import readline from 'node:readline';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNativeThreadHandoff, validateNativeThreadResult } from './native-thread-contract.mjs';
import { materializeTaskDocument } from './task-documents.mjs';

const primary = { role: 'primary', name: 'MCP 主对话' };
const LEGACY_PROTOCOLS = ['2024-11-05', '2025-03-26', '2025-06-18', '2025-11-25'];
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

async function taskHandoff(repository, taskId, taskDocumentRoot) {
  const task = repository.getTask(taskId);
  const continuation = repository.getContinuationDetails(taskId);
  const document = await materializeTaskDocument(continuation ? { ...task, continuation } : task, taskDocumentRoot);
  const built = buildNativeThreadHandoff({ task, taskFilePath: document.filePath, resultFilePath: document.resultFilePath });
  return { ...built, taskFilePath: document.filePath, resultFilePath: document.resultFilePath, taskDocumentSha256: document.sha256, taskDocumentBytes: document.byteLength };
}

async function blockTaskForDispatch(repository, taskId, reason, includeInProgress = false, forceInProgress = false) {
  const task = repository.getTask(taskId);
  if (includeInProgress && task.status === 'in_progress' && !forceInProgress && repository.listDispatches(taskId).some(dispatch => ['created', 'dispatching', 'running', 'interrupted', 'unknown', 'result_pending_review'].includes(dispatch.state))) return null;
  if (task.status === 'assigned' || (includeInProgress && task.status === 'in_progress')) {
    return repository.transition(taskId, 'blocked', primary, repository.getSnapshot().revision, reason);
  }
  return null;
}

const toolDefinitions = [
  { name: 'collab_list_tasks', description: '列出协作任务，可按状态/负责人筛选。', inputSchema: { type: 'object', properties: { status: { type: 'string' }, owner: { type: 'string' } }, additionalProperties: false } },
  { name: 'collab_get_task', description: '读取单个任务及其当前 revision。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' } }, required: ['taskId'], additionalProperties: false } },
  { name: 'collab_create_task', description: '创建协作任务并记录事件。', inputSchema: { type: 'object', properties: { task: { type: 'object' } }, required: ['task'], additionalProperties: false } },
  { name: 'collab_update_task', description: '更新协作任务，必须提供当前 revision。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, patch: { type: 'object' }, revision: { type: 'integer' } }, required: ['taskId','patch','revision'], additionalProperties: false } },
  { name: 'collab_transition_task', description: '推进/阻塞/取消协作任务，主对话保持最终验收权。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, status: { type: 'string' }, revision: { type: 'integer' }, reason: { type: 'string' } }, required: ['taskId','status','revision'], additionalProperties: false } },
  { name: 'collab_build_handoff', description: '从任务字段生成可复制的交接提示词。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' } }, required: ['taskId'], additionalProperties: false } },
  { name: 'collab_bind_existing_thread', description: '仅绑定用户明确指定并确认的已有 Thread ID；不会枚举会话或创建 Thread。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' }, profileLabel: { type: 'string' }, confirmation: { type: 'string' }, revision: { type: 'integer' } }, required: ['taskId','threadId','confirmation','revision'], additionalProperties: false } },
  { name: 'collab_verify_existing_thread', description: '仅对任务中已绑定且用户再次确认的 Thread 执行 thread/read（不读取 turns）和 thread/resume。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' } }, required: ['taskId','threadId'], additionalProperties: false } },
  { name: 'collab_dispatch_existing_thread', description: '向显式绑定的已有 Thread 派发单次任务；未通过协议与隔离门禁时拒绝。不会创建新 Thread。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' }, idempotencyKey: { type: 'string' } }, required: ['taskId','threadId','idempotencyKey'], additionalProperties: false } },
  { name: 'collab_get_dispatches', description: '查看一个任务的派发 attempt、thread ID、turn ID 和异常状态。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' } }, required: ['taskId'], additionalProperties: false } },
  { name: 'collab_build_native_handoff', description: 'Write/read the full task from shared SQLite and return a short task-file pointer under the Host message limit.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' } }, required: ['taskId'], additionalProperties: false } },
  { name: 'collab_prepare_native_dispatch', description: 'Atomically claim one dispatch to an explicitly bound idle existing Thread. A Thread with another active, unknown, submitted, or returned task is reserved; a resumed returned task receives a new dispatch linked to its prior attempt. Only the successful claim returns a sendable prompt.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' }, idempotencyKey: { type: 'string' }, observedState: { type: 'string', enum: ['idle','active','unknown'] }, observedAt: { type: 'string' } }, required: ['taskId','threadId','idempotencyKey','observedState','observedAt'], additionalProperties: false } },
  { name: 'collab_complete_native_dispatch', description: 'Persist one completed native Thread response as submitted for primary review; never accepts it automatically.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' }, dispatchId: { type: 'string' }, turnId: { type: 'string' }, responseMessageId: { type: 'string' }, result: { type: 'object' } }, required: ['taskId','threadId','dispatchId','turnId','responseMessageId','result'], additionalProperties: false } },
  { name: 'collab_mark_native_dispatch_unknown', description: 'Mark an uncertain native send/wait as unknown so it cannot be resent automatically.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, dispatchId: { type: 'string' }, reason: { type: 'string' } }, required: ['taskId','dispatchId','reason'], additionalProperties: false } },
  { name: 'collab_cancel_unknown_native_dispatch', description: 'Resolve an unknown dispatch only after verifying its exact bound Thread is idle and explicitly authorizing cancellation; records the reason and never sends a message.', inputSchema: { type: 'object', properties: { dispatchId: { type: 'string' }, threadId: { type: 'string' }, observedState: { type: 'string', enum: ['idle'] }, observedAt: { type: 'string' }, confirmation: { type: 'string', enum: ['CONFIRM_THREAD_IDLE_AND_CANCEL'] }, reason: { type: 'string' } }, required: ['dispatchId','threadId','observedState','observedAt','confirmation','reason'], additionalProperties: false } },
  { name: 'collab_validate_native_result', description: 'Validate the required structured result envelope before submission.', inputSchema: { type: 'object', properties: { expectedTaskId: { type: 'string' }, result: { type: 'object' } }, required: ['expectedTaskId','result'], additionalProperties: false } },
  { name: 'collab_submit_result', description: '为正在执行的任务提交结构化结果；不自动验收。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, submission: { type: 'object' }, revision: { type: 'integer' } }, required: ['taskId','submission','revision'], additionalProperties: false } },
  { name: 'collab_accept_result', description: '由主对话人工验收已提交任务。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, note: { type: 'string' }, revision: { type: 'integer' } }, required: ['taskId','revision'], additionalProperties: false } },
  { name: 'collab_request_changes', description: '由主对话将已提交结果退回并记录原因。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, reason: { type: 'string' }, revision: { type: 'integer' } }, required: ['taskId','reason','revision'], additionalProperties: false } },
  { name: 'collab_reconcile_returned_dispatch', description: 'Audit-close a legacy result-pending dispatch only when its exact task submission identifiers match a primary return event; preserves the task and all historical events.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, dispatchId: { type: 'string' }, returnedEventId: { type: 'string' } }, required: ['taskId','dispatchId','returnedEventId'], additionalProperties: false } },
  { name: 'collab_list_events', description: '读取任务追加式事件历史。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' } }, required: ['taskId'], additionalProperties: false } }
];

async function prepareNativeDispatch(repository, args, taskDocumentRoot) {
  const binding = repository.getThreadBinding(args.taskId);
  if (!binding || binding.threadId !== args.threadId) throw Object.assign(new Error('Thread ID does not match the task binding'), { code: 'THREAD_BINDING_MISMATCH' });
  const prior = repository.getDispatchByIdempotencyKey(args.idempotencyKey);
  if (prior) {
    if (prior.taskId !== args.taskId || prior.threadId !== args.threadId) throw Object.assign(new Error('Idempotency key already belongs to a different task or Thread'), { code: 'IDEMPOTENCY_CONFLICT' });
    return { sendAllowed: false, reason: 'IDEMPOTENCY_KEY_ALREADY_CLAIMED', taskId: args.taskId, threadId: args.threadId, dispatchId: prior.dispatchId, state: prior.state };
  }
  const observedAt = Date.parse(args.observedAt);
  if (!Number.isFinite(observedAt) || observedAt > Date.now() + 5000 || Date.now() - observedAt > 120000) throw Object.assign(new Error('idle observation is stale or invalid'), { code: 'THREAD_OBSERVATION_STALE' });
  if (args.observedState !== 'idle') {
    await blockTaskForDispatch(repository, args.taskId, `Thread preflight state is ${args.observedState}; no message was sent.`, true);
    throw Object.assign(new Error('Thread is not confirmed idle; task moved to blocked for manual review'), { code: 'THREAD_BUSY_OR_UNKNOWN' });
  }
  const built = await taskHandoff(repository, args.taskId, taskDocumentRoot);
  let dispatch;
  try {
    dispatch = await repository.createDispatch(args.taskId, { idempotencyKey: args.idempotencyKey, promptHash: createHash('sha256').update(built.prompt, 'utf8').digest('hex'), taskFilePath: built.taskFilePath, taskDocumentSha256: built.taskDocumentSha256 });
  } catch (error) {
    if (['THREAD_BUSY_OR_UNKNOWN', 'THREAD_TASK_PENDING'].includes(error.code)) await blockTaskForDispatch(repository, args.taskId, error.message, true);
    throw error;
  }
  if (dispatch.state !== 'created') return { sendAllowed: false, reason: 'IDEMPOTENCY_KEY_ALREADY_CLAIMED', taskId: args.taskId, threadId: args.threadId, dispatchId: dispatch.dispatchId, state: dispatch.state };
  if (!(await repository.claimDispatch(dispatch.dispatchId))) return { sendAllowed: false, reason: 'DISPATCH_CLAIM_LOST', taskId: args.taskId, threadId: args.threadId, dispatchId: dispatch.dispatchId, state: repository.getDispatch(dispatch.dispatchId)?.state || 'unknown' };
  try {
    const task = repository.getTask(args.taskId);
    if (task.status === 'assigned') await repository.transition(args.taskId, 'in_progress', primary, repository.getSnapshot().revision);
    repository.setThreadVerification(args.taskId, args.threadId, true, new Date(observedAt).toISOString());
  } catch (error) {
    await repository.updateDispatch(dispatch.dispatchId, { state: 'blocked', lastError: `task board state could not be advanced before send: ${error.message}` });
    await blockTaskForDispatch(repository, args.taskId, `Dispatch claim exists but task pre-send state update failed: ${error.message}`, true);
    throw error;
  }
  return { sendAllowed: true, taskId: args.taskId, threadId: args.threadId, dispatchId: dispatch.dispatchId, state: 'dispatching', prompt: built.prompt, promptBytes: built.byteLength, hostLimitBytes: built.maxBytes, taskFilePath: built.taskFilePath, resultFilePath: built.resultFilePath, taskDocumentSha256: built.taskDocumentSha256 };
}

async function completeNativeDispatch(repository, args) {
  const dispatch = repository.getDispatch(args.dispatchId);
  if (!dispatch) throw Object.assign(new Error('dispatch does not exist'), { code: 'DISPATCH_NOT_FOUND' });
  const anomaly = async (code, message, details = {}) => {
    await repository.recordDispatchAnomaly(dispatch.dispatchId, 'completion_rejected', { code, message, suppliedTaskId: args.taskId, suppliedThreadId: args.threadId, suppliedTurnId: args.turnId || null, ...details });
    throw Object.assign(new Error(message), { code });
  };
  if (dispatch.taskId !== args.taskId || dispatch.threadId !== args.threadId) return anomaly('DISPATCH_ASSOCIATION_MISMATCH', 'task/thread/dispatch association mismatch');
  if (typeof args.turnId !== 'string' || !args.turnId || typeof args.responseMessageId !== 'string' || !args.responseMessageId) return anomaly('RESULT_ASSOCIATION_REQUIRED', 'continuation result requires a non-empty turn ID and response message ID');
  let result;
  try { result = validateNativeThreadResult(args.result, args.taskId); }
  catch (error) { return anomaly('INVALID_NATIVE_RESULT', error.message); }
  if (dispatch.turnId && dispatch.turnId !== args.turnId) return anomaly('TURN_ID_CONFLICT', 'host turn id conflicts with the existing dispatch');
  const submission = {
    task_id: args.taskId,
    thread_id: args.threadId,
    turn_id: args.turnId,
    dispatch_id: args.dispatchId,
    response_message_id: args.responseMessageId,
    native_result: result,
    host_usage: 'not provided'
  };
  const task = repository.getTask(args.taskId);
  if (task.status === 'submitted') {
    let existing = null;
    try { existing = JSON.parse(task.submission?.notes || '{}'); } catch {}
    const same = existing?.dispatch_id === args.dispatchId && existing?.thread_id === args.threadId && existing?.turn_id === args.turnId && existing?.response_message_id === args.responseMessageId && JSON.stringify(dispatch.result?.native_result) === JSON.stringify(result);
    if (same && dispatch.state === 'result_pending_review') return { task, dispatch, requiresPrimaryAcceptance: true, idempotent: true };
    return anomaly('TASK_RESULT_CONFLICT', 'task already contains a different submitted result; refusing to overwrite it', { existingDispatchId: existing?.dispatch_id || null });
  }
  if (task.status !== 'in_progress') return anomaly('TASK_NOT_SUBMITTABLE', `task cannot receive result in status ${task.status}`, { taskStatus: task.status });
  if (!['dispatching', 'running', 'result_pending_review'].includes(dispatch.state)) return anomaly('DISPATCH_NOT_COMPLETABLE', `dispatch cannot receive a result in state ${dispatch.state}`, { dispatchState: dispatch.state });
  if (dispatch.state === 'result_pending_review') {
    const same = dispatch.result?.response_message_id === args.responseMessageId && JSON.stringify(dispatch.result?.native_result) === JSON.stringify(result);
    if (same && dispatch.turnId === args.turnId && task.status === 'in_progress') {
      const recovered = await repository.submitResult(args.taskId, {
        summary: result.completed || `Execution status: ${result.execution_status}`,
        outputs: result.evidence_paths.map(path => ({ path, label: 'Evidence' })),
        changedFiles: result.modified_files,
        blockers: result.remaining_blockers,
        notes: JSON.stringify({ task_id: result.task_id, execution_status: result.execution_status, validation_results: result.validation_results, suggested_next_step: result.suggested_next_step, dispatch_id: args.dispatchId, thread_id: args.threadId, turn_id: args.turnId, response_message_id: args.responseMessageId })
      }, { role: 'executor', name: 'Host-native Thread' }, repository.getSnapshot().revision);
      return { task: recovered.result, dispatch, requiresPrimaryAcceptance: true, recoveredSubmission: true };
    }
    if (same && dispatch.turnId === args.turnId) return anomaly('RESULT_SUBMISSION_MISSING', 'dispatch has a pending result but task is not in a safe state for automatic result recovery; manual reconciliation is required', { taskStatus: task.status });
    return anomaly('RESULT_PENDING_CONFLICT', 'dispatch already has a different result pending review');
  }
  if (dispatch.state === 'dispatching') await repository.updateDispatch(args.dispatchId, { state: 'running', turnId: args.turnId });
  const pending = await repository.updateDispatch(args.dispatchId, { state: 'result_pending_review', turnId: args.turnId, result: submission });
  const submitted = await repository.submitResult(args.taskId, {
    summary: result.completed || `Execution status: ${result.execution_status}`,
    outputs: result.evidence_paths.map(path => ({ path, label: 'Evidence' })),
    changedFiles: result.modified_files,
    blockers: result.remaining_blockers,
    notes: JSON.stringify({ task_id: result.task_id, execution_status: result.execution_status, validation_results: result.validation_results, suggested_next_step: result.suggested_next_step, dispatch_id: args.dispatchId, thread_id: args.threadId, turn_id: args.turnId, response_message_id: args.responseMessageId })
  }, { role: 'executor', name: 'Host-native Thread' }, repository.getSnapshot().revision);
  return { task: submitted.result, dispatch: pending, requiresPrimaryAcceptance: true, continuationOfDispatchId: dispatch.continuationOfDispatchId };
}

async function markNativeDispatchUnknown(repository, args) {
  const dispatch = repository.getDispatch(args.dispatchId);
  if (!dispatch || dispatch.taskId !== args.taskId) throw Object.assign(new Error('task/dispatch association mismatch'), { code: 'DISPATCH_ASSOCIATION_MISMATCH' });
  if (!['dispatching', 'running', 'interrupted'].includes(dispatch.state)) throw Object.assign(new Error(`cannot mark ${dispatch.state} dispatch unknown`), { code: 'INVALID_DISPATCH_STATE' });
  const updated = await repository.updateDispatch(args.dispatchId, { state: 'unknown', lastError: String(args.reason).slice(0, 2000) });
  await blockTaskForDispatch(repository, args.taskId, `Native dispatch ${args.dispatchId} is unknown: ${String(args.reason).slice(0, 1000)}`, true, true);
  return updated;
}

async function cancelUnknownNativeDispatch(repository, args) {
  return repository.cancelUnknownDispatch(args.dispatchId, {
    threadId: args.threadId,
    observedState: args.observedState,
    observedAt: args.observedAt,
    confirmation: args.confirmation,
    reason: args.reason
  });
}

export function createMcpProtocolHandler({ repository, dispatcher = null, taskDocumentRoot = repositoryRoot }) {
  return async message => {
    if (message?.jsonrpc !== '2.0' || typeof message.method !== 'string') return null;
    if (message.method === 'notifications/initialized' || message.method === 'notifications/cancelled') return null;
    if (message.method === 'initialize') {
      const requested = message.params?.protocolVersion;
      const protocolVersion = LEGACY_PROTOCOLS.includes(requested) ? requested : LEGACY_PROTOCOLS.at(-1);
      return { jsonrpc: '2.0', id: message.id, result: { protocolVersion, capabilities: { tools: { listChanged: false } }, serverInfo: { name: 'harness-collaboration', version: '0.1.0' } } };
    }
    if (message.method === 'ping') return { jsonrpc: '2.0', id: message.id, result: {} };
    if (message.method === 'tools/list') return { jsonrpc: '2.0', id: message.id, result: { tools: toolDefinitions } };
    if (message.method !== 'tools/call') return { jsonrpc: '2.0', id: message.id, error: { code: -32601, message: 'Method not found' } };
    const name = message.params?.name;
    const args = message.params?.arguments || {};
    const revision = args.revision;
    try {
      let value;
      switch (name) {
        case 'collab_list_tasks': value = repository.listTasks(args); break;
        case 'collab_get_task': value = { task: repository.getTask(args.taskId), revision: repository.getSnapshot().revision, binding: repository.getThreadBinding(args.taskId), dispatches: repository.listDispatches(args.taskId) }; break;
        case 'collab_create_task': value = await repository.createTask(args.task, primary, repository.getSnapshot().revision); break;
        case 'collab_update_task': value = await repository.updateTask(args.taskId, args.patch, primary, revision); break;
        case 'collab_transition_task': value = await repository.transition(args.taskId, args.status, primary, revision, args.reason); break;
        case 'collab_build_handoff': value = repository.buildHandoffPrompt(args.taskId); break;
        case 'collab_bind_existing_thread':
          if (args.confirmation !== 'CONFIRM_EXISTING_THREAD') throw Object.assign(new Error('必须由用户明确确认目标 Thread ID'), { code: 'THREAD_CONFIRMATION_REQUIRED' });
          value = await repository.bindExistingThread(args.taskId, args.threadId, args.profileLabel, primary, revision); break;
        case 'collab_verify_existing_thread':
          if (!dispatcher) throw Object.assign(new Error('App Server Dispatcher 未配置'), { code: 'DISPATCHER_UNAVAILABLE' });
          value = await dispatcher.verifyExistingThread(args.taskId, args.threadId); break;
        case 'collab_dispatch_existing_thread':
          if (!dispatcher) throw Object.assign(new Error('App Server Dispatcher 未配置'), { code: 'DISPATCHER_UNAVAILABLE' });
          value = await dispatcher.dispatch(args.taskId, { idempotencyKey: args.idempotencyKey, userConfirmedThreadId: args.threadId }); break;
        case 'collab_get_dispatches': value = repository.listDispatches(args.taskId); break;
        case 'collab_build_native_handoff': value = await taskHandoff(repository, args.taskId, taskDocumentRoot); break;
        case 'collab_prepare_native_dispatch': value = await prepareNativeDispatch(repository, args, taskDocumentRoot); break;
        case 'collab_complete_native_dispatch': value = await completeNativeDispatch(repository, args); break;
        case 'collab_mark_native_dispatch_unknown': value = await markNativeDispatchUnknown(repository, args); break;
        case 'collab_cancel_unknown_native_dispatch': value = await cancelUnknownNativeDispatch(repository, args); break;
        case 'collab_validate_native_result': value = validateNativeThreadResult(args.result, args.expectedTaskId); break;
        case 'collab_submit_result': value = await repository.submitResult(args.taskId, args.submission, { role: 'executor', name: 'MCP 提交' }, revision); break;
        case 'collab_accept_result': value = await repository.acceptResult(args.taskId, args.note || '', primary, revision); break;
        case 'collab_request_changes': value = await repository.requestChanges(args.taskId, args.reason, primary, revision); break;
        case 'collab_reconcile_returned_dispatch': value = await repository.reconcileReturnedDispatch(args.taskId, args.dispatchId, args.returnedEventId, primary); break;
        case 'collab_list_events': value = { taskEvents: repository.listEvents(args.taskId), dispatchEvents: repository.listDispatchEvents(args.taskId) }; break;
        default: throw Object.assign(new Error(`Unknown collaboration tool: ${String(name)}`), { code: 'TOOL_NOT_FOUND', status: 404 });
      }
      return { jsonrpc: '2.0', id: message.id, result: { content: [{ type: 'text', text: JSON.stringify(value) }], isError: false } };
    } catch (error) {
      return { jsonrpc: '2.0', id: message.id, result: { content: [{ type: 'text', text: JSON.stringify({ code: error.code || 'INTERNAL_ERROR', message: error.message, details: error.details || undefined }) }], isError: true } };
    }
  };
}

export async function runMcpStdio(options) {
  const handle = createMcpProtocolHandler(options);
  const lines = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  for await (const line of lines) {
    let message;
    try { message = JSON.parse(line); } catch { continue; }
    const response = await handle(message);
    if (response) process.stdout.write(`${JSON.stringify(response)}\n`);
  }
}
