import readline from 'node:readline';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildNativeThreadHandoff, validateNativeThreadResult } from './native-thread-contract.mjs';
import { materializeTaskDocument } from './task-documents.mjs';
import {
  MANUAL_HANDOFF_CONFIRMATION,
  MANUAL_REPLY_CONFIRMATION,
  MANUAL_TRANSPORT,
  buildManualHandoffPackage,
  buildManualReplyTemplate,
  manualRelayPaths,
  parseManualResultText,
  readManualRelayResult,
  writeManualRelayOutbox
} from './manual-relay.mjs';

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
  { name: 'collab_get_dispatches', description: '查看一个任务的派发 attempt、thread ID、turn ID 和异常状态。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' } }, required: ['taskId'], additionalProperties: false } },
  { name: 'collab_enqueue_thread_task', description: 'Persist an assigned, explicitly bound task in the per-Thread FIFO queue. Enqueue never sends or interrupts a message.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' } }, required: ['taskId','threadId'], additionalProperties: false } },
  { name: 'collab_list_thread_queue', description: 'List durable queued/claimed/completed task items for an explicitly identified Thread.', inputSchema: { type: 'object', properties: { threadId: { type: 'string' } }, required: ['threadId'], additionalProperties: false } },
  { name: 'collab_prepare_next_queued_native_dispatch', description: 'Prepare the FIFO head only after the primary caller freshly confirms this exact Thread is idle. Returns no sendable prompt while busy/unknown or while another result is awaiting primary review.', inputSchema: { type: 'object', properties: { threadId: { type: 'string' }, observedState: { type: 'string', enum: ['idle','notLoaded','active','unknown'] }, observedAt: { type: 'string' } }, required: ['threadId','observedState','observedAt'], additionalProperties: false } },
  { name: 'collab_build_native_handoff', description: 'Write/read the full task from shared SQLite and return a short task-file pointer under the Host message limit.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' } }, required: ['taskId'], additionalProperties: false } },
  { name: 'collab_prepare_native_dispatch', description: 'Atomically claim one dispatch to an explicitly bound idle existing Thread. A Thread with another active, unknown, submitted, or returned task is reserved; a resumed returned task receives a new dispatch linked to its prior attempt. Only the successful claim returns a sendable prompt.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' }, idempotencyKey: { type: 'string' }, observedState: { type: 'string', enum: ['idle','notLoaded','active','unknown'] }, observedAt: { type: 'string' } }, required: ['taskId','threadId','idempotencyKey','observedState','observedAt'], additionalProperties: false } },
  { name: 'collab_complete_native_dispatch', description: 'Persist one completed native Thread response as submitted for primary review; never accepts it automatically.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' }, dispatchId: { type: 'string' }, turnId: { type: 'string' }, responseMessageId: { type: 'string' }, result: { type: 'object' } }, required: ['taskId','threadId','dispatchId','turnId','responseMessageId','result'], additionalProperties: false } },
  { name: 'collab_prepare_manual_handoff', description: 'Manual-transport dispatch: atomically claim one task for a human-relayed Worker, write a copy-ready handoff package, and send nothing. Requires explicit confirmation and an idle observation; never fabricates Host verification.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, threadId: { type: 'string' }, workerLabel: { type: 'string' }, confirmation: { type: 'string', enum: ['CONFIRM_MANUAL_HANDOFF'] }, idempotencyKey: { type: 'string' }, observedState: { type: 'string', enum: ['idle','notLoaded','active','unknown'] }, observedAt: { type: 'string' } }, required: ['taskId','threadId','workerLabel','confirmation','observedState','observedAt'], additionalProperties: false } },
  { name: 'collab_read_manual_handoff', description: 'Re-read the immutable handoff package pointer for an existing manual dispatch so it can be copied again after a restart.', inputSchema: { type: 'object', properties: { dispatchId: { type: 'string' } }, required: ['dispatchId'], additionalProperties: false } },
  { name: 'collab_submit_manual_result', description: 'Fill back a manual Worker reply (RESULT block or JSON envelope) as submitted for primary review. Records transport=manual and host_verification=none; never accepts automatically.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, dispatchId: { type: 'string' }, threadId: { type: 'string' }, workerLabel: { type: 'string' }, confirmation: { type: 'string', enum: ['CONFIRM_MANUAL_REPLY'] }, replyText: { type: 'string' } }, required: ['taskId','workerLabel','confirmation'], additionalProperties: false } },
  { name: 'collab_scan_manual_relay', description: 'Read-only status of manual dispatches and their relay result files; reports parse status but never submits or resends.', inputSchema: { type: 'object', properties: { threadId: { type: 'string' }, includeSettled: { type: 'boolean' }, includePreview: { type: 'boolean' } }, additionalProperties: false } },
  { name: 'collab_mark_native_dispatch_unknown', description: 'Mark an uncertain native send/wait as unknown so it cannot be resent automatically.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, dispatchId: { type: 'string' }, reason: { type: 'string' } }, required: ['taskId','dispatchId','reason'], additionalProperties: false } },
  { name: 'collab_cancel_unknown_native_dispatch', description: 'Resolve an unknown dispatch only after verifying its exact bound Thread is idle and explicitly authorizing cancellation; records the reason and never sends a message.', inputSchema: { type: 'object', properties: { dispatchId: { type: 'string' }, threadId: { type: 'string' }, observedState: { type: 'string', enum: ['idle','notLoaded'] }, observedAt: { type: 'string' }, confirmation: { type: 'string', enum: ['CONFIRM_THREAD_IDLE_AND_CANCEL'] }, reason: { type: 'string' } }, required: ['dispatchId','threadId','observedState','observedAt','confirmation','reason'], additionalProperties: false } },
  { name: 'collab_validate_native_result', description: 'Validate the required structured result envelope before submission.', inputSchema: { type: 'object', properties: { expectedTaskId: { type: 'string' }, result: { type: 'object' } }, required: ['expectedTaskId','result'], additionalProperties: false } },
  { name: 'collab_submit_result', description: '为正在执行的任务提交结构化结果；不自动验收。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, submission: { type: 'object' }, revision: { type: 'integer' } }, required: ['taskId','submission','revision'], additionalProperties: false } },
  { name: 'collab_accept_result', description: '由主对话人工验收已提交任务。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, note: { type: 'string' }, revision: { type: 'integer' } }, required: ['taskId','revision'], additionalProperties: false } },
  { name: 'collab_request_changes', description: '由主对话将已提交结果退回并记录原因。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, reason: { type: 'string' }, revision: { type: 'integer' } }, required: ['taskId','reason','revision'], additionalProperties: false } },
  { name: 'collab_reconcile_returned_dispatch', description: 'Audit-close a legacy result-pending dispatch only when its exact task submission identifiers match a primary return event; preserves the task and all historical events.', inputSchema: { type: 'object', properties: { taskId: { type: 'string' }, dispatchId: { type: 'string' }, returnedEventId: { type: 'string' } }, required: ['taskId','dispatchId','returnedEventId'], additionalProperties: false } },
  { name: 'collab_list_events', description: '读取任务追加式事件历史。', inputSchema: { type: 'object', properties: { taskId: { type: 'string' } }, required: ['taskId'], additionalProperties: false } }
];

async function prepareNativeDispatch(repository, args, taskDocumentRoot, { transport = 'native' } = {}) {
  const binding = repository.getThreadBinding(args.taskId);
  if (!binding || binding.threadId !== args.threadId) throw Object.assign(new Error('Thread ID does not match the task binding'), { code: 'THREAD_BINDING_MISMATCH' });
  const prior = repository.getDispatchByIdempotencyKey(args.idempotencyKey);
  if (prior) {
    if (prior.taskId !== args.taskId || prior.threadId !== args.threadId) throw Object.assign(new Error('Idempotency key already belongs to a different task or Thread'), { code: 'IDEMPOTENCY_CONFLICT' });
    if ((prior.transport || 'native') !== transport) throw Object.assign(new Error('Idempotency key was used by another transport'), { code: 'IDEMPOTENCY_TRANSPORT_CONFLICT' });
    return { sendAllowed: false, reason: 'IDEMPOTENCY_KEY_ALREADY_CLAIMED', taskId: args.taskId, threadId: args.threadId, dispatchId: prior.dispatchId, state: prior.state, transport: prior.transport || 'native' };
  }
  repository.assertThreadQueueHead(args.taskId, args.threadId, args.queueId || null);
  const observedAt = Date.parse(args.observedAt);
  if (!Number.isFinite(observedAt) || observedAt > Date.now() + 5000 || Date.now() - observedAt > 120000) throw Object.assign(new Error('idle observation is stale or invalid'), { code: 'THREAD_OBSERVATION_STALE' });
  if (!isIdleEquivalent(args.observedState)) {
    await blockTaskForDispatch(repository, args.taskId, `Thread preflight state is ${args.observedState}; no message was sent.`, true);
    throw Object.assign(new Error('Thread is not confirmed idle; task moved to blocked for manual review'), { code: 'THREAD_BUSY_OR_UNKNOWN' });
  }
  const built = await taskHandoff(repository, args.taskId, taskDocumentRoot);
  let dispatch;
  try {
    dispatch = await repository.createDispatch(args.taskId, { idempotencyKey: args.idempotencyKey, promptHash: createHash('sha256').update(built.prompt, 'utf8').digest('hex'), taskFilePath: built.taskFilePath, taskDocumentSha256: built.taskDocumentSha256, transport });
  } catch (error) {
    if (['THREAD_BUSY_OR_UNKNOWN', 'THREAD_TASK_PENDING'].includes(error.code)) await blockTaskForDispatch(repository, args.taskId, error.message, true);
    throw error;
  }
  if (dispatch.state !== 'created') return { sendAllowed: false, reason: 'IDEMPOTENCY_KEY_ALREADY_CLAIMED', taskId: args.taskId, threadId: args.threadId, dispatchId: dispatch.dispatchId, state: dispatch.state, transport };
  if (!(await repository.claimDispatch(dispatch.dispatchId))) return { sendAllowed: false, reason: 'DISPATCH_CLAIM_LOST', taskId: args.taskId, threadId: args.threadId, dispatchId: dispatch.dispatchId, state: repository.getDispatch(dispatch.dispatchId)?.state || 'unknown', transport };
  await repository.recordDispatchEvent(dispatch.dispatchId, 'thread_observation', { observedState: args.observedState, observedAt: args.observedAt, idleEquivalent: args.observedState !== 'idle' });
  try {
    const task = repository.getTask(args.taskId);
    if (task.status === 'assigned') await repository.transition(args.taskId, 'in_progress', primary, repository.getSnapshot().revision);
    if (transport === 'native') repository.setThreadVerification(args.taskId, args.threadId, true, new Date(observedAt).toISOString());
  } catch (error) {
    await repository.updateDispatch(dispatch.dispatchId, { state: 'blocked', lastError: `task board state could not be advanced before send: ${error.message}` });
    await blockTaskForDispatch(repository, args.taskId, `Dispatch claim exists but task pre-send state update failed: ${error.message}`, true);
    throw error;
  }
  return { sendAllowed: true, transport, taskId: args.taskId, threadId: args.threadId, dispatchId: dispatch.dispatchId, state: 'dispatching', prompt: built.prompt, promptBytes: built.byteLength, hostLimitBytes: built.maxBytes, taskFilePath: built.taskFilePath, resultFilePath: built.resultFilePath, taskDocumentSha256: built.taskDocumentSha256 };
}

async function prepareNextQueuedDispatch(repository, args, taskDocumentRoot) {
  const observedAt = Date.parse(args.observedAt);
  if (!Number.isFinite(observedAt) || observedAt > Date.now() + 5000 || Date.now() - observedAt > 120000) throw Object.assign(new Error('idle observation is stale or invalid'), { code: 'THREAD_OBSERVATION_STALE' });
  let queue = repository.listThreadQueue(args.threadId);
  if (!isIdleEquivalent(args.observedState)) return { sendAllowed: false, reason: 'THREAD_NOT_IDLE', threadId: args.threadId, queue, observedState: args.observedState };
  const unresolvedClaim = queue.find(item => item.state === 'claimed');
  if (unresolvedClaim) {
    const reconciled = await repository.reconcileThreadQueueAfterPrimaryAction(unresolvedClaim.taskId, unresolvedClaim.activeDispatchId);
    if (!reconciled) return { sendAllowed: false, reason: 'QUEUE_ITEM_REQUIRES_RECONCILIATION', threadId: args.threadId, queueItem: unresolvedClaim, queue };
    queue = repository.listThreadQueue(args.threadId);
    if (reconciled.state === 'queued') return { sendAllowed: false, reason: 'TASK_REQUIRES_PRIMARY_RESUME', threadId: args.threadId, queueItem: reconciled, queue };
  }
  const next = repository.nextQueuedThreadTask(args.threadId);
  if (!next) return { sendAllowed: false, reason: 'QUEUE_EMPTY', threadId: args.threadId, queue };
  const task = repository.getTask(next.taskId);
  if (['changes_requested', 'blocked', 'submitted'].includes(task.status)) return { sendAllowed: false, reason: 'TASK_REQUIRES_PRIMARY_ACTION', threadId: args.threadId, taskId: task.id, taskStatus: task.status, queue };
  const prepared = await prepareNativeDispatch(repository, { taskId: next.taskId, threadId: args.threadId, queueId: next.queueId, idempotencyKey: next.idempotencyKey, observedState: args.observedState, observedAt: args.observedAt }, taskDocumentRoot);
  if (prepared.sendAllowed) await repository.markThreadQueueClaimed(next.taskId, prepared.dispatchId);
  else if (prepared.dispatchId) await repository.recoverThreadQueueClaim(next.taskId, prepared.dispatchId);
  return { ...prepared, queueId: next.queueId, queueSequence: next.sequence, queue: repository.listThreadQueue(args.threadId) };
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

// Host status vocabulary: desktop sessions report `idle`/`active`; CLI sessions report
// `notLoaded` (thread not loaded into any session, therefore no writer) alongside `active`.
// `notLoaded` is treated as idle-equivalent for the dispatch gate; the raw value is always
// recorded in the `thread_observation` dispatch event.
const IDLE_EQUIVALENT_STATES = ['idle', 'notLoaded'];
function isIdleEquivalent(state) { return IDLE_EQUIVALENT_STATES.includes(state); }

function manualFail(code, message, details = null) {
  return Object.assign(new Error(message), { code, details });
}

export async function prepareManualHandoff(repository, args, taskDocumentRoot, relayRoot) {
  if (args.confirmation !== MANUAL_HANDOFF_CONFIRMATION) throw manualFail('MANUAL_HANDOFF_CONFIRMATION_REQUIRED', `手动派发须显式确认 ${MANUAL_HANDOFF_CONFIRMATION}`);
  const workerLabel = String(args.workerLabel || '').trim();
  if (!workerLabel || workerLabel.length > 160) throw manualFail('MANUAL_WORKER_REQUIRED', '手动派发必须写明 Worker 名称（≤160 字符）');
  const binding = repository.getThreadBinding(args.taskId);
  if (!binding) throw manualFail('THREAD_NOT_BOUND', '任务尚未绑定 Worker 对话标识，不能生成手动派发包');
  if (binding.threadId !== args.threadId) throw manualFail('THREAD_BINDING_MISMATCH', 'Thread ID 与任务绑定不一致');
  const queueItem = repository.getThreadQueueItem(args.taskId);
  const attemptOffset = queueItem ? (queueItem.state === 'queued' ? queueItem.attempt + 1 : queueItem.attempt) : 1;
  const idempotencyKey = String(args.idempotencyKey || `manual-${args.taskId}-${attemptOffset}`);
  const prepared = await prepareNativeDispatch(repository, {
    taskId: args.taskId,
    threadId: args.threadId,
    queueId: queueItem?.queueId || null,
    idempotencyKey,
    observedState: args.observedState,
    observedAt: args.observedAt
  }, taskDocumentRoot, { transport: MANUAL_TRANSPORT });
  if (!prepared.sendAllowed) return { ...prepared, workerLabel, relayResultPath: (await manualRelayPaths(relayRoot, prepared.dispatchId)).resultPath };
  const task = repository.getTask(args.taskId);
  const paths = await manualRelayPaths(relayRoot, prepared.dispatchId);
  const content = buildManualHandoffPackage({
    task,
    dispatchId: prepared.dispatchId,
    workerLabel,
    prompt: prepared.prompt,
    promptBytes: prepared.promptBytes,
    taskFilePath: prepared.taskFilePath,
    resultFilePath: prepared.resultFilePath,
    taskDocumentSha256: prepared.taskDocumentSha256,
    relayOutboxPath: paths.handoffPath,
    relayResultPath: paths.resultPath,
    queuePosition: queueItem
  });
  const written = await writeManualRelayOutbox(relayRoot, prepared.dispatchId, content);
  if (queueItem) await repository.markThreadQueueClaimed(args.taskId, prepared.dispatchId);
  await repository.recordDispatchEvent(prepared.dispatchId, 'manual_handoff_prepared', {
    workerLabel, packagePath: written.filePath, packageSha256: written.sha256, packageBytes: written.byteLength,
    relayResultPath: paths.resultPath, promptBytes: prepared.promptBytes,
    queueId: queueItem?.queueId || null, queueSequence: queueItem?.sequence ?? null,
    transport: MANUAL_TRANSPORT, hostVerification: 'none'
  });
  return {
    ...prepared,
    workerLabel,
    packagePath: written.filePath,
    packageSha256: written.sha256,
    relayResultPath: paths.resultPath,
    copyPrompt: prepared.prompt,
    promptTemplate: buildManualReplyTemplate({ taskId: task.id, workerLabel }),
    queueSequence: queueItem?.sequence ?? null
  };
}

export async function submitManualResult(repository, args, relayRoot) {
  if (args.confirmation !== MANUAL_REPLY_CONFIRMATION) throw manualFail('MANUAL_REPLY_CONFIRMATION_REQUIRED', `手动回填须显式确认 ${MANUAL_REPLY_CONFIRMATION}`);
  const workerLabel = String(args.workerLabel || '').trim();
  if (!workerLabel || workerLabel.length > 160) throw manualFail('MANUAL_WORKER_REQUIRED', '手动回填必须写明实际执行 Worker');
  let dispatch = args.dispatchId ? repository.getDispatch(args.dispatchId) : null;
  if (!dispatch) {
    const candidates = repository.listManualDispatches({ states: ['dispatching', 'running', 'result_pending_review'] }).filter(row => row.taskId === args.taskId);
    if (candidates.length === 1) dispatch = repository.getDispatch(candidates[0].dispatchId);
    else if (!candidates.length) throw manualFail('MANUAL_DISPATCH_NOT_FOUND', '该任务没有待回填的手动派发');
    else throw manualFail('MANUAL_DISPATCH_AMBIGUOUS', '该任务有多条待回填手动派发，请指定 dispatchId', { dispatchIds: candidates.map(row => row.dispatchId) });
  }
  if (dispatch.taskId !== args.taskId) throw manualFail('DISPATCH_ASSOCIATION_MISMATCH', '任务与派发不匹配');
  if ((dispatch.transport || 'native') !== MANUAL_TRANSPORT) throw manualFail('MANUAL_TRANSPORT_REQUIRED', '该派发不是手动通道；原生派发必须使用 collab_complete_native_dispatch');
  if (args.threadId && args.threadId !== dispatch.threadId) throw manualFail('DISPATCH_ASSOCIATION_MISMATCH', 'Thread 与派发不匹配');

  let replyText = typeof args.replyText === 'string' ? args.replyText : '';
  let replySource = args.replyText ? 'manual_paste' : 'relay_file';
  let replyRef = null;
  let replySha256 = null;
  if (!replyText) {
    const relay = await readManualRelayResult(relayRoot, dispatch.dispatchId);
    if (!relay.exists) throw manualFail('MANUAL_REPLY_MISSING', '未收到手动回填：既没有 replyText，也没有中继结果文件', { expectedPath: relay.path });
    if (relay.parseError) throw manualFail(relay.parseError.code, `${relay.parseError.message}（${relay.path}）`, { path: relay.path });
    replyText = relay.text;
    replyRef = relay.path;
    replySha256 = relay.sha256;
    replySource = 'relay_file';
  }
  if (!replyRef) {
    replySha256 = createHash('sha256').update(replyText, 'utf8').digest('hex');
    replyRef = `paste:${replySha256.slice(0, 16)}`;
  }
  const parsed = parseManualResultText(replyText, { expectedTaskId: args.taskId });
  let result;
  try { result = validateNativeThreadResult(parsed.envelope, args.taskId); }
  catch (error) { throw manualFail('INVALID_MANUAL_RESULT', error.message); }

  const task = repository.getTask(args.taskId);
  if (task.status === 'submitted') {
    let existing = {};
    try { existing = JSON.parse(task.submission?.notes || '{}'); } catch { /* legacy submission */ }
    if (existing.dispatch_id === dispatch.dispatchId && existing.reply_sha256 === replySha256) {
      return { task, dispatch: repository.getDispatch(dispatch.dispatchId), transport: MANUAL_TRANSPORT, requiresPrimaryAcceptance: true, idempotent: true };
    }
    throw manualFail('TASK_RESULT_CONFLICT', '任务已有另一份待验收结果，不能覆盖', { existingDispatchId: existing.dispatch_id || null });
  }
  if (task.status !== 'in_progress') throw manualFail('TASK_NOT_SUBMITTABLE', `任务当前状态 ${task.status} 不接受回填`, { taskStatus: task.status });
  if (!['dispatching', 'running', 'result_pending_review'].includes(dispatch.state)) throw manualFail('DISPATCH_NOT_COMPLETABLE', `派发状态 ${dispatch.state} 不接受回填`, { dispatchState: dispatch.state });
  if (dispatch.state === 'dispatching') await repository.updateDispatch(dispatch.dispatchId, { state: 'running' });
  const pending = await repository.updateDispatch(dispatch.dispatchId, {
    state: 'result_pending_review',
    result: { ...result, transport: MANUAL_TRANSPORT, manual: { workerLabel, replySource, replyRef, replySha256, receivedAt: new Date().toISOString(), hostVerification: 'none', warnings: parsed.warnings } }
  });
  const submitted = await repository.submitResult(args.taskId, {
    summary: result.completed,
    outputs: result.evidence_paths.map(path => ({ path, label: 'Evidence' })),
    changedFiles: result.modified_files,
    blockers: result.remaining_blockers,
    notes: JSON.stringify({
      task_id: args.taskId, thread_id: dispatch.threadId, dispatch_id: dispatch.dispatchId,
      transport: MANUAL_TRANSPORT, worker_label: workerLabel, reply_source: replySource,
      reply_ref: replyRef, reply_sha256: replySha256, host_verification: 'none',
      execution_status: result.execution_status, validation_results: result.validation_results,
      suggested_next_step: result.suggested_next_step
    })
  }, { role: 'executor', name: workerLabel }, repository.getSnapshot().revision);
  await repository.recordDispatchEvent(dispatch.dispatchId, 'manual_reply_submitted', {
    workerLabel, replySource, replyRef, replySha256, executionStatus: result.execution_status,
    parseSource: parsed.source, warnings: parsed.warnings, transport: MANUAL_TRANSPORT
  });
  return { task: submitted.result, dispatch: repository.getDispatch(dispatch.dispatchId), transport: MANUAL_TRANSPORT, requiresPrimaryAcceptance: true, workerLabel, parseSource: parsed.source, warnings: parsed.warnings };
}

export async function manualRelayStatus(repository, args, relayRoot, { includePreview = false } = {}) {
  const states = args.includeSettled ? ['created', 'dispatching', 'running', 'result_pending_review'] : ['created', 'dispatching', 'running'];
  const rows = repository.listManualDispatches({ threadId: args.threadId || null, states });
  const items = [];
  for (const row of rows) {
    const paths = await manualRelayPaths(relayRoot, row.dispatchId);
    const relay = await readManualRelayResult(relayRoot, row.dispatchId);
    items.push({
      taskId: row.taskId, taskTitle: row.task.title, taskStatus: row.task.status,
      threadId: row.threadId, dispatchId: row.dispatchId, dispatchState: row.state,
      workerLabel: row.events.slice().reverse().find(event => event.type === 'manual_handoff_prepared')?.details?.workerLabel || null,
      queue: row.queueItem ? { sequence: row.queueItem.sequence, state: row.queueItem.state, attempt: row.queueItem.attempt } : null,
      handoffPath: paths.handoffPath,
      relay: {
        exists: relay.exists, path: relay.path, sha256: relay.sha256 || null, modifiedAt: relay.modifiedAt || null,
        parseable: Boolean(relay.parsed), parseError: relay.parseError || null,
        preview: includePreview && relay.parsed ? { execution_status: relay.parsed.envelope.execution_status, completed: String(relay.parsed.envelope.completed).slice(0, 200), evidenceCount: (relay.parsed.envelope.evidence_paths || []).length } : null
      }
    });
  }
  return { threadId: args.threadId || null, count: items.length, items };
}

export function readManualHandoff(repository, args) {
  const dispatch = repository.getDispatch(args.dispatchId);
  if (!dispatch || (dispatch.transport || 'native') !== MANUAL_TRANSPORT) throw manualFail('MANUAL_HANDOFF_NOT_FOUND', '该派发不是手动通道');
  const prepared = dispatch.events.slice().reverse().find(event => event.type === 'manual_handoff_prepared');
  if (!prepared) throw manualFail('MANUAL_HANDOFF_NOT_FOUND', '该手动派发没有可复制的派发包记录');
  const task = repository.getTask(dispatch.taskId);
  return { dispatchId: dispatch.dispatchId, taskId: dispatch.taskId, threadId: dispatch.threadId, dispatchState: dispatch.state, packagePath: prepared.details.packagePath, packageSha256: prepared.details.packageSha256, relayResultPath: prepared.details.relayResultPath, workerLabel: prepared.details.workerLabel, promptTemplate: buildManualReplyTemplate({ taskId: task.id, workerLabel: prepared.details.workerLabel }) };
}

export function createMcpProtocolHandler({ repository, dispatcher = null, taskDocumentRoot = repositoryRoot, relayRoot = repositoryRoot }) {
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
          throw Object.assign(new Error('旧 App Server 直派工具已停用。普通协作请使用 collab_prepare_native_dispatch → Codex 原生 send_message_to_thread → collab_complete_native_dispatch；评测产品运行仍须通过受隔离的 Runner。'), { code: 'NATIVE_HOST_REQUIRED', status: 410 });
        case 'collab_get_dispatches': value = repository.listDispatches(args.taskId); break;
        case 'collab_enqueue_thread_task': value = repository.enqueueThreadTask(args.taskId, args.threadId); break;
        case 'collab_list_thread_queue': value = repository.listThreadQueue(args.threadId); break;
        case 'collab_prepare_next_queued_native_dispatch': value = await prepareNextQueuedDispatch(repository, args, taskDocumentRoot); break;
        case 'collab_build_native_handoff': value = await taskHandoff(repository, args.taskId, taskDocumentRoot); break;
        case 'collab_prepare_native_dispatch': value = await prepareNativeDispatch(repository, args, taskDocumentRoot); break;
        case 'collab_complete_native_dispatch': value = await completeNativeDispatch(repository, args); break;
        case 'collab_prepare_manual_handoff': value = await prepareManualHandoff(repository, args, taskDocumentRoot, relayRoot); break;
        case 'collab_read_manual_handoff': value = readManualHandoff(repository, args); break;
        case 'collab_submit_manual_result': value = await submitManualResult(repository, args, relayRoot); break;
        case 'collab_scan_manual_relay': value = await manualRelayStatus(repository, args, relayRoot, { includePreview: args.includePreview === true }); break;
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
