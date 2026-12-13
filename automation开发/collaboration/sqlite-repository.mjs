import { DatabaseSync } from 'node:sqlite';
import { createRequire } from 'node:module';
import { randomUUID } from 'node:crypto';

const require = createRequire(import.meta.url);
const StoreModule = require('../../dashboard/collaboration-store.js');
const { createCollaborationStore } = StoreModule;

export class CollaborationServiceError extends Error {
  constructor(code, message, status = 400, details = null) {
    super(message);
    this.name = 'CollaborationServiceError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function fail(code, message, status = 400, details = null) {
  throw new CollaborationServiceError(code, message, status, details);
}

export function openCollaborationRepository(databasePath) {
  const dbSchemaVersion = 2;
  const db = new DatabaseSync(databasePath);
  db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=3000; PRAGMA journal_mode=WAL;');
  const userVersion = Number(db.prepare('PRAGMA user_version').get().user_version || 0);
  if (userVersion > dbSchemaVersion) { db.close(); throw new Error(`Unsupported collaboration database schema version ${userVersion}`); }
  db.exec(`
    CREATE TABLE IF NOT EXISTS collaboration_state (
      singleton INTEGER PRIMARY KEY CHECK (singleton = 1),
      schema_version INTEGER NOT NULL,
      revision INTEGER NOT NULL,
      updated_at TEXT,
      envelope_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS tasks (
      task_id TEXT PRIMARY KEY,
      status TEXT NOT NULL,
      version INTEGER NOT NULL,
      updated_at TEXT NOT NULL,
      task_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS events (
      event_id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL REFERENCES tasks(task_id),
      seq INTEGER NOT NULL,
      type TEXT NOT NULL,
      at TEXT NOT NULL,
      event_json TEXT NOT NULL,
      UNIQUE(task_id, seq)
    );
    CREATE TABLE IF NOT EXISTS thread_bindings (
      task_id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      profile_label TEXT NOT NULL,
      verified_at TEXT,
      binding_state TEXT NOT NULL CHECK (binding_state IN ('selected_unverified','verified','blocked'))
    );
    CREATE TABLE IF NOT EXISTS dispatches (
      dispatch_id TEXT PRIMARY KEY,
      task_id TEXT NOT NULL,
      thread_id TEXT NOT NULL,
      turn_id TEXT,
      idempotency_key TEXT NOT NULL UNIQUE,
      state TEXT NOT NULL CHECK (state IN ('created','dispatching','running','completed','result_pending_review','failed','blocked','interrupted','unknown')),
      prompt_hash TEXT NOT NULL,
      result_json TEXT,
      owner_pid INTEGER,
      owner_instance_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      last_error TEXT
    );
    CREATE INDEX IF NOT EXISTS dispatches_task_idx ON dispatches(task_id, created_at);
    CREATE INDEX IF NOT EXISTS dispatches_thread_state_idx ON dispatches(thread_id, state);
    CREATE TABLE IF NOT EXISTS dispatch_events (
      event_id TEXT PRIMARY KEY,
      dispatch_id TEXT NOT NULL REFERENCES dispatches(dispatch_id),
      task_id TEXT NOT NULL,
      seq INTEGER NOT NULL,
      type TEXT NOT NULL,
      at TEXT NOT NULL,
      event_json TEXT NOT NULL,
      UNIQUE(dispatch_id, seq)
    );
  `);
  if (userVersion === 1) {
    db.exec('ALTER TABLE dispatches ADD COLUMN owner_pid INTEGER');
    db.exec('ALTER TABLE dispatches ADD COLUMN owner_instance_id TEXT');
  }
  if (userVersion < dbSchemaVersion) db.exec(`PRAGMA user_version=${dbSchemaVersion}`);

  const storage = {
    getItem(key) {
      if (key !== StoreModule.STORAGE_KEY) fail('INVALID_STORAGE_KEY', '不支持的任务存储键');
      return db.prepare('SELECT envelope_json FROM collaboration_state WHERE singleton=1').get()?.envelope_json ?? null;
    },
    setItem(key, value) {
      if (key !== StoreModule.STORAGE_KEY) fail('INVALID_STORAGE_KEY', '不支持的任务存储键');
      const envelope = JSON.parse(value);
      db.prepare(`INSERT INTO collaboration_state(singleton,schema_version,revision,updated_at,envelope_json)
        VALUES(1,?,?,?,?) ON CONFLICT(singleton) DO UPDATE SET
        schema_version=excluded.schema_version, revision=excluded.revision,
        updated_at=excluded.updated_at, envelope_json=excluded.envelope_json`)
        .run(envelope.schemaVersion, envelope.revision, envelope.updatedAt, value);
      const upsertTask = db.prepare(`INSERT INTO tasks(task_id,status,version,updated_at,task_json) VALUES(?,?,?,?,?)
        ON CONFLICT(task_id) DO UPDATE SET status=excluded.status, version=excluded.version,
        updated_at=excluded.updated_at, task_json=excluded.task_json`);
      for (const task of envelope.tasks) upsertTask.run(task.id, task.status, envelope.revision, task.updatedAt, JSON.stringify(task));
      const existingEvent = db.prepare('SELECT task_id, event_json FROM events WHERE event_id=?');
      const insertEvent = db.prepare('INSERT OR IGNORE INTO events(event_id,task_id,seq,type,at,event_json) VALUES(?,?,?,?,?,?)');
      const maxEventSeq = db.prepare('SELECT COALESCE(MAX(seq),0) AS seq FROM events WHERE task_id=?');
      const eventPositions = new Map();
      for (const event of envelope.events) {
        const serializedEvent = JSON.stringify(event);
        const existing = existingEvent.get(event.id);
        if (existing && (existing.task_id !== event.taskId || existing.event_json !== serializedEvent)) fail('IMMUTABLE_EVENT_CONFLICT', `事件 ${event.id} 已存在且内容不同`, 409);
        if (!existing) {
          const seq = (eventPositions.get(event.taskId) ?? maxEventSeq.get(event.taskId).seq) + 1;
          eventPositions.set(event.taskId, seq);
          insertEvent.run(event.id, event.taskId, seq, event.type, event.at, serializedEvent);
        }
      }
    }
  };

  let lockTail = Promise.resolve();
  const locks = {
    request(_name, _options, callback) {
      const current = lockTail.then(async () => {
        db.exec('BEGIN IMMEDIATE');
        try {
          const result = await callback();
          db.exec('COMMIT');
          return result;
        } catch (error) {
          try { db.exec('ROLLBACK'); } catch { /* transaction may already be closed */ }
          throw error;
        }
      });
      lockTail = current.catch(() => undefined);
      return current;
    }
  };
  const store = createCollaborationStore({ storage, locks });
  let operationTail = Promise.resolve();
  const instanceId = randomUUID();

  function serialized(callback) {
    const current = operationTail.then(callback);
    operationTail = current.catch(() => undefined);
    return current;
  }

  function transaction(callback) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = callback();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      try { db.exec('ROLLBACK'); } catch { /* transaction may already be closed */ }
      throw error;
    }
  }

  function taskExists(taskId) {
    const task = store.getSnapshot().tasks.find(item => item.id === taskId);
    if (!task) fail('TASK_NOT_FOUND', `找不到任务 ${taskId}`, 404);
    return task;
  }

  function dispatchFromRow(row) {
    if (!row) return null;
    const events = db.prepare('SELECT event_json FROM dispatch_events WHERE dispatch_id=? ORDER BY seq').all(row.dispatch_id).map(item => JSON.parse(item.event_json));
    const createdEvent = events.find(event => event.type === 'created');
    return {
      dispatchId: row.dispatch_id, taskId: row.task_id, threadId: row.thread_id,
      turnId: row.turn_id, idempotencyKey: row.idempotency_key, state: row.state,
      promptHash: row.prompt_hash, result: row.result_json ? JSON.parse(row.result_json) : null,
      createdAt: row.created_at, updatedAt: row.updated_at, lastError: row.last_error,
      continuationOfDispatchId: createdEvent?.details?.continuationOfDispatchId || null,
      events
    };
  }

  function appendDispatchEvent(dispatchId, taskId, type, details = {}, at = new Date().toISOString()) {
    const seq = db.prepare('SELECT COALESCE(MAX(seq),0)+1 AS seq FROM dispatch_events WHERE dispatch_id=?').get(dispatchId).seq;
    const event = { id: randomUUID(), dispatchId, taskId, seq, type, at, details: JSON.parse(JSON.stringify(details)) };
    db.prepare('INSERT INTO dispatch_events(event_id,dispatch_id,task_id,seq,type,at,event_json) VALUES(?,?,?,?,?,?,?)')
      .run(event.id, dispatchId, taskId, seq, type, at, JSON.stringify(event));
    return event;
  }

  function submissionDispatchId(task) {
    try { return JSON.parse(task.submission?.notes || '{}').dispatch_id || null; } catch { return null; }
  }

  function continuationContext(task, threadId) {
    const previousDispatchId = submissionDispatchId(task);
    if (!previousDispatchId || !['in_progress', 'blocked'].includes(task.status)) return null;
    const previous = dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE dispatch_id=? AND task_id=?').get(previousDispatchId, task.id));
    if (!previous || previous.threadId !== threadId || !['completed', 'failed', 'result_pending_review'].includes(previous.state)) return null;
    const events = store.listEvents(task.id);
    const lastStatusEvent = events.slice().reverse().find(event => ['status_changed', 'blocked'].includes(event.type));
    const returnedResume = task.status === 'in_progress' && lastStatusEvent?.changes?.from === 'changes_requested' && lastStatusEvent?.changes?.to === 'in_progress';
    const cancelledUnknownResume = task.status === 'in_progress' && previous.state === 'failed' && previous.events.some(event => event.type === 'authorized_cancellation') && lastStatusEvent?.changes?.from === 'blocked' && lastStatusEvent?.changes?.to === 'in_progress';
    if (!returnedResume && !cancelledUnknownResume) return null;
    return { previous, previousDispatchId, reason: returnedResume ? 'returned_revision' : 'authorized_unknown_cancellation' };
  }

  function assertThreadMayReceiveTask(task, threadId) {
    const continuation = continuationContext(task, threadId);
    const dispatchRows = db.prepare(`SELECT d.dispatch_id,d.task_id,d.state,d.turn_id,t.status AS task_status
      FROM dispatches d JOIN tasks t ON t.task_id=d.task_id WHERE d.thread_id=? ORDER BY d.created_at DESC`).all(threadId);
    for (const row of dispatchRows) {
      const unresolved = ['created', 'dispatching', 'running', 'interrupted', 'unknown', 'result_pending_review'].includes(row.state);
      if (!unresolved) continue;
      if (row.state === 'result_pending_review') {
        const relatedTask = taskExists(row.task_id);
        const relatedSubmission = submissionDispatchId(relatedTask) === row.dispatch_id;
        if (relatedSubmission && relatedTask.status === 'accepted') {
          const at = new Date().toISOString();
          db.prepare("UPDATE dispatches SET state='completed',updated_at=?,last_error=NULL WHERE dispatch_id=?").run(at, row.dispatch_id);
          appendDispatchEvent(row.dispatch_id, row.task_id, 'primary_acceptance_recovered', { from: 'result_pending_review', to: 'completed', recoveredBy: 'next_thread_claim' }, at);
          continue;
        }
      }
      const returnedSameTask = row.task_id === task.id && row.state === 'result_pending_review' && continuation && continuation.previousDispatchId === row.dispatch_id;
      if (returnedSameTask) {
        const at = new Date().toISOString();
        db.prepare("UPDATE dispatches SET state='completed',updated_at=?,last_error=NULL WHERE dispatch_id=?").run(at, row.dispatch_id);
        appendDispatchEvent(row.dispatch_id, row.task_id, 'primary_requested_changes_recovered', { from: 'result_pending_review', to: 'completed', recoveredBy: 'continuation_claim' }, at);
        continue;
      }
      fail('THREAD_TASK_PENDING', `Thread ${threadId} has unresolved task ${row.task_id} (${row.state}; task status ${row.task_status}); finish, review, or explicitly reconcile it before dispatching another task`, 409, { threadId, taskId: row.task_id, dispatchId: row.dispatch_id, dispatchState: row.state, taskStatus: row.task_status });
    }
    const boundTasks = db.prepare(`SELECT t.task_id,t.status FROM tasks t JOIN thread_bindings b ON b.task_id=t.task_id
      WHERE b.thread_id=? AND t.status IN ('in_progress','submitted','changes_requested')`).all(threadId);
    for (const row of boundTasks) {
      if (row.task_id === task.id && continuation) continue;
      fail('THREAD_TASK_PENDING', `Thread ${threadId} is reserved by task ${row.task_id} (${row.status}); only that task may continue until it is accepted or reconciled`, 409, { threadId, taskId: row.task_id, taskStatus: row.status });
    }
    if (task.status === 'submitted') fail('TASK_AWAITING_ACCEPTANCE', `Task ${task.id} is awaiting primary acceptance or revision request`, 409, { taskId: task.id, taskStatus: task.status });
    if (task.status === 'changes_requested' || task.status === 'blocked') fail('TASK_NEEDS_RESUME', `Task ${task.id} must be explicitly resumed before continuation`, 409, { taskId: task.id, taskStatus: task.status });
    if (task.status === 'in_progress' && !continuation) fail('TASK_CONTINUATION_UNVERIFIED', `Task ${task.id} is already in progress without a verified returned-result or authorized-recovery link`, 409, { taskId: task.id, taskStatus: task.status });
    return continuation;
  }

  return Object.freeze({
    databasePath,
    instanceId,
    getSnapshot: () => store.getSnapshot(),
    listTasks: filters => {
      const snapshot = store.getSnapshot();
      return snapshot.tasks.filter(task => (!filters?.status || task.status === filters.status) && (!filters?.owner || task.owner === filters.owner));
    },
    getTask: taskId => taskExists(taskId),
    getContinuationDetails(taskId) {
      const task = taskExists(taskId);
      const binding = this.getThreadBinding(taskId);
      if (!binding) return null;
      const continuation = continuationContext(task, binding.threadId);
      if (!continuation) return null;
      const events = store.listEvents(taskId);
      const returned = events.slice().reverse().find(event => event.type === 'returned');
      const cancellation = continuation.reason === 'authorized_unknown_cancellation'
        ? continuation.previous.events.find(event => event.type === 'authorized_cancellation') : null;
      return {
        continuationOfDispatchId: continuation.previousDispatchId,
        priorTurnId: continuation.previous.turnId,
        reason: continuation.reason,
        primaryReturnReason: returned?.changes?.reason || null,
        priorSubmissionSummary: task.submission?.summary || null,
        priorOutputs: task.submission?.outputs || [],
        cancellationReason: cancellation?.details?.reason || null
      };
    },
    listEvents: taskId => store.listEvents(taskId),
    createTask: (input, actor, revision) => serialized(() => store.createTask(input, actor, revision)),
    updateTask: (taskId, patch, actor, revision) => serialized(() => store.updateTask(taskId, patch, actor, revision)),
    assignTask: (taskId, owner, actor, revision) => serialized(() => store.assignTask(taskId, owner, '', actor, revision)),
    transition: (taskId, status, actor, revision, reason) => serialized(() => store.transition(taskId, status, actor, revision, reason)),
    submitResult: (taskId, submission, actor, revision) => serialized(() => store.submitResult(taskId, submission, actor, revision)),
    acceptResult: (taskId, note, actor, revision) => serialized(async () => {
      const task = taskExists(taskId);
      let dispatchId = null;
      try { dispatchId = JSON.parse(task.submission?.notes || '{}').dispatch_id || null; } catch { /* ordinary M1 result */ }
      const accepted = await store.acceptResult(taskId, note, actor, revision);
      if (dispatchId) {
        transaction(() => {
          const dispatch = db.prepare('SELECT state FROM dispatches WHERE dispatch_id=? AND task_id=?').get(dispatchId, taskId);
          if (dispatch?.state === 'result_pending_review') {
            const at = new Date().toISOString();
            db.prepare("UPDATE dispatches SET state='completed',updated_at=?,last_error=NULL WHERE dispatch_id=?").run(at, dispatchId);
            appendDispatchEvent(dispatchId, taskId, 'primary_accepted', { from: 'result_pending_review', to: 'completed' }, at);
          }
        });
      }
      return accepted;
    }),
    requestChanges: (taskId, reason, actor, revision) => serialized(async () => {
      const task = taskExists(taskId);
      let dispatchId = null;
      try { dispatchId = JSON.parse(task.submission?.notes || '{}').dispatch_id || null; } catch { /* ordinary M1 result */ }
      const returned = await store.requestChanges(taskId, reason, actor, revision);
      if (dispatchId) transaction(() => {
        const dispatch = db.prepare('SELECT state FROM dispatches WHERE dispatch_id=? AND task_id=?').get(dispatchId, taskId);
        if (dispatch?.state === 'result_pending_review') {
          const at = new Date().toISOString();
          db.prepare("UPDATE dispatches SET state='completed',updated_at=?,last_error=NULL WHERE dispatch_id=?").run(at, dispatchId);
          appendDispatchEvent(dispatchId, taskId, 'primary_requested_changes', { from: 'result_pending_review', to: 'completed', reason }, at);
        }
      });
      return returned;
    }),
    reconcileReturnedDispatch: (taskId, dispatchId, returnedEventId, actor) => serialized(async () => {
      const task = taskExists(taskId);
      const dispatch = dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE dispatch_id=? AND task_id=?').get(dispatchId, taskId));
      if (!dispatch) fail('DISPATCH_NOT_FOUND', `dispatch ${dispatchId} does not belong to task ${taskId}`, 404, { taskId, dispatchId });
      const priorAudit = dispatch.events.find(event => event.type === 'primary_return_reconciled' && event.details?.returnedEventId === returnedEventId);
      if (dispatch.state === 'completed' && priorAudit) return { task, dispatch, auditEvent: priorAudit, idempotent: true };
      if (dispatch.state !== 'result_pending_review') fail('DISPATCH_NOT_RECONCILABLE', `dispatch state ${dispatch.state} is not awaiting review`, 409, { taskId, dispatchId, dispatchState: dispatch.state });

      const taskEvents = store.listEvents(taskId);
      const returnedIndex = taskEvents.findIndex(event => event.id === returnedEventId && event.type === 'returned' && event.actor?.role === 'primary');
      if (returnedIndex < 0) fail('RETURN_EVENT_NOT_FOUND', 'the supplied event is not a primary return event for this task', 409, { taskId, dispatchId, returnedEventId });
      const returnedEvent = taskEvents[returnedIndex];
      const linkedSubmission = taskEvents.slice(0, returnedIndex).reverse().find(event => event.type === 'submitted');
      let submittedLink = {};
      try { submittedLink = JSON.parse(linkedSubmission?.changes?.submission?.notes || '{}'); } catch { /* legacy submissions may not contain native identifiers */ }
      if (!linkedSubmission || submittedLink.dispatch_id !== dispatchId || submittedLink.task_id !== taskId || submittedLink.thread_id !== dispatch.threadId || submittedLink.turn_id !== dispatch.turnId || submittedLink.response_message_id !== dispatch.result?.response_message_id) {
        fail('RETURN_EVIDENCE_MISMATCH', 'the returned task event is not linked to this dispatch, thread, turn, and response message', 409, { taskId, dispatchId, returnedEventId, linkedSubmissionEventId: linkedSubmission?.id || null });
      }
      const at = new Date().toISOString();
      let auditEvent;
      transaction(() => {
        const current = db.prepare('SELECT state FROM dispatches WHERE dispatch_id=? AND task_id=?').get(dispatchId, taskId);
        if (current?.state !== 'result_pending_review') fail('DISPATCH_NOT_RECONCILABLE', `dispatch state changed to ${current?.state || 'missing'} during reconciliation`, 409, { taskId, dispatchId, dispatchState: current?.state || null });
        db.prepare("UPDATE dispatches SET state='completed',updated_at=?,last_error=NULL WHERE dispatch_id=? AND task_id=? AND state='result_pending_review'").run(at, dispatchId, taskId);
        auditEvent = appendDispatchEvent(dispatchId, taskId, 'primary_return_reconciled', {
          from: 'result_pending_review', to: 'completed', disposition: 'returned', returnedEventId,
          submittedEventId: linkedSubmission.id, responseMessageId: dispatch.result.response_message_id,
          turnId: dispatch.turnId, threadId: dispatch.threadId, reason: returnedEvent.changes?.reason || ''
        }, at);
      });
      return { task, dispatch: dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE dispatch_id=?').get(dispatchId)), auditEvent, idempotent: false };
    }),
    cancelTask: (taskId, reason, actor, revision) => serialized(() => store.cancelTask(taskId, reason, actor, revision)),
    buildHandoffPrompt: taskId => store.buildHandoffPrompt(taskId),
    exportJSON: () => store.exportJSON(),
    previewImport: raw => store.previewImport(raw),
    importJSON: (raw, actor, revision) => serialized(() => store.importJSON(raw, actor, revision)),
    bindExistingThread(taskId, threadId, profileLabel, primaryActor, expectedRevision) {
      return serialized(async () => {
        const task = taskExists(taskId);
        if (!['ready', 'assigned'].includes(task.status)) fail('TASK_NOT_READY', '只能为 ready 或 assigned 任务绑定已有 Thread');
        if (typeof threadId !== 'string' || !threadId.trim() || threadId.length > 300) fail('INVALID_THREAD_ID', 'Thread ID 无效');
        const profile = String(profileLabel || 'current-local-profile').trim().slice(0, 120);
        const previous = this.getThreadBinding(taskId);
        db.exec('BEGIN IMMEDIATE');
        try {
          db.prepare(`INSERT INTO thread_bindings(task_id,thread_id,profile_label,verified_at,binding_state)
            VALUES(?,?,?,NULL,'selected_unverified') ON CONFLICT(task_id) DO UPDATE SET
            thread_id=excluded.thread_id, profile_label=excluded.profile_label,
            verified_at=NULL, binding_state='selected_unverified'`).run(taskId, threadId.trim(), profile);
          db.exec('COMMIT');
        } catch (error) { try { db.exec('ROLLBACK'); } catch {} throw error; }
        let changed;
        try { changed = await store.updateTask(taskId, { executorThread: threadId.trim() }, primaryActor, expectedRevision); }
        catch (error) {
          db.prepare('DELETE FROM thread_bindings WHERE task_id=?').run(taskId);
          if (previous) db.prepare(`INSERT INTO thread_bindings(task_id,thread_id,profile_label,verified_at,binding_state) VALUES(?,?,?,?,?)`)
            .run(previous.taskId, previous.threadId, previous.profileLabel, previous.verifiedAt, previous.state);
          throw error;
        }
        return { ...changed, binding: this.getThreadBinding(taskId) };
      });
    },
    getThreadBinding(taskId) {
      const row = db.prepare('SELECT task_id,thread_id,profile_label,verified_at,binding_state FROM thread_bindings WHERE task_id=?').get(taskId);
      return row ? { taskId: row.task_id, threadId: row.thread_id, profileLabel: row.profile_label, verifiedAt: row.verified_at, state: row.binding_state } : null;
    },
    setThreadVerification(taskId, expectedThreadId, ok, at = new Date().toISOString()) {
      return transaction(() => {
        const binding = this.getThreadBinding(taskId);
        if (!binding || binding.threadId !== expectedThreadId) fail('THREAD_BINDING_CHANGED', 'Thread 绑定已变化，请重新核验', 409);
        db.prepare('UPDATE thread_bindings SET binding_state=?, verified_at=? WHERE task_id=?')
          .run(ok ? 'verified' : 'blocked', ok ? at : null, taskId);
        return this.getThreadBinding(taskId);
      });
    },
    createDispatch(taskId, { idempotencyKey, promptHash, taskFilePath = null, taskDocumentSha256 = null, now = new Date().toISOString() }) {
      return serialized(() => transaction(() => {
        const key = String(idempotencyKey || '').trim();
        if (!key || key.length > 180) fail('INVALID_IDEMPOTENCY_KEY', '派发幂等键无效');
        const hash = String(promptHash || '');
        if (!/^[a-f0-9]{64}$/i.test(hash)) fail('INVALID_PROMPT_HASH', '提示词 SHA-256 无效');
        const task = taskExists(taskId);
        const binding = this.getThreadBinding(taskId);
        if (!binding) fail('THREAD_NOT_BOUND', '任务没有用户指定的已有 Thread', 409);
        const existing = db.prepare('SELECT * FROM dispatches WHERE idempotency_key=?').get(key);
        if (existing) {
          if (existing.task_id !== taskId || existing.thread_id !== binding.threadId || existing.prompt_hash !== hash) fail('IDEMPOTENCY_CONFLICT', '幂等键已绑定不同任务、Thread 或提示词', 409);
          return dispatchFromRow(existing);
        }
        const continuation = assertThreadMayReceiveTask(task, binding.threadId);
        if (task.status !== 'assigned' && !(task.status === 'in_progress' && continuation)) fail('TASK_NOT_ASSIGNED', '首次派发要求 assigned；退回续办必须先恢复原任务且匹配上一 dispatch');
        const id = randomUUID();
        db.prepare(`INSERT INTO dispatches(dispatch_id,task_id,thread_id,idempotency_key,state,prompt_hash,owner_pid,owner_instance_id,created_at,updated_at)
          VALUES(?,?,?,?,?,?,?,?,?,?)`).run(id, taskId, binding.threadId, key, 'created', hash, process.pid, instanceId, now, now);
        appendDispatchEvent(id, taskId, 'created', { state: 'created', promptHash: hash, taskFilePath, taskDocumentSha256, ...(continuation ? { continuationOfDispatchId: continuation.previousDispatchId, continuationReason: continuation.reason } : {}) }, now);
        return dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE dispatch_id=?').get(id));
      }));
    },
    cancelUnknownDispatch(dispatchId, { threadId, observedState, observedAt, confirmation, reason, now = new Date().toISOString() } = {}) {
      return serialized(() => {
        const row = db.prepare('SELECT * FROM dispatches WHERE dispatch_id=?').get(dispatchId);
        if (!row) fail('DISPATCH_NOT_FOUND', `找不到派发 ${dispatchId}`, 404);
        const reject = (code, message, details = {}) => {
          transaction(() => appendDispatchEvent(dispatchId, row.task_id, 'cancellation_rejected', { code, message, observedState: observedState || null, observedAt: observedAt || null, ...details }));
          fail(code, message, 409, { dispatchId, threadId: row.thread_id, ...details });
        };
        if (row.state !== 'unknown') reject('INVALID_DISPATCH_STATE', `仅 unknown 派发可人工取消，当前为 ${row.state}`, { state: row.state });
        if (threadId !== row.thread_id) reject('THREAD_BINDING_MISMATCH', '取消核验的 Thread ID 与 unknown 派发不匹配', { suppliedThreadId: threadId || null });
        if (observedState !== 'idle' || confirmation !== 'CONFIRM_THREAD_IDLE_AND_CANCEL') reject('CANCELLATION_CONFIRMATION_REQUIRED', '须核实原 Thread 已 idle 并提供明确取消确认');
        const observed = Date.parse(observedAt || '');
        if (!Number.isFinite(observed) || observed > Date.now() + 5000 || Date.now() - observed > 120000) reject('THREAD_OBSERVATION_STALE', '取消前的 idle 核验无效或已过期');
        const why = String(reason || '').trim();
        if (!why) reject('CANCELLATION_REASON_REQUIRED', '授权取消必须记录原因');
        return transaction(() => {
          const current = db.prepare('SELECT state FROM dispatches WHERE dispatch_id=?').get(dispatchId);
          if (current?.state !== 'unknown') fail('INVALID_DISPATCH_STATE', `取消期间派发状态变为 ${current?.state || 'missing'}`, 409, { dispatchId, threadId: row.thread_id, state: current?.state || null });
          db.prepare("UPDATE dispatches SET state='failed',updated_at=?,last_error=? WHERE dispatch_id=? AND state='unknown'")
            .run(now, `authorized cancellation after idle verification: ${why.slice(0, 1000)}`, dispatchId);
          appendDispatchEvent(dispatchId, row.task_id, 'authorized_cancellation', { from: 'unknown', to: 'failed', reason: why.slice(0, 1000), observedState, observedAt, confirmation }, now);
          return dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE dispatch_id=?').get(dispatchId));
        });
      });
    },
    claimDispatch(dispatchId) {
      return serialized(() => transaction(() => {
        const result = db.prepare(`UPDATE dispatches SET state='dispatching', updated_at=? WHERE dispatch_id=? AND state='created'`)
          .run(new Date().toISOString(), dispatchId);
        if (result.changes === 1) {
          const row = db.prepare('SELECT task_id FROM dispatches WHERE dispatch_id=?').get(dispatchId);
          appendDispatchEvent(dispatchId, row.task_id, 'state_changed', { from: 'created', to: 'dispatching' });
        }
        return result.changes === 1;
      }));
    },
    updateDispatch(dispatchId, patch) {
      return serialized(() => transaction(() => {
        const current = dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE dispatch_id=?').get(dispatchId));
        if (!current) fail('DISPATCH_NOT_FOUND', `找不到派发 ${dispatchId}`, 404);
        const allowed = new Set(['state', 'turnId', 'result', 'lastError']);
        if (Object.keys(patch).some(key => !allowed.has(key))) fail('INVALID_DISPATCH_PATCH', '派发更新字段无效');
        const nextState = patch.state || current.state;
        const transitions = { created: ['dispatching','blocked','interrupted','unknown'], dispatching: ['running','failed','blocked','interrupted','unknown'], running: ['completed','result_pending_review','failed','interrupted','unknown'], interrupted: ['unknown'], unknown: [], completed: [], result_pending_review: ['completed'], failed: [], blocked: [] };
        if (nextState !== current.state && !transitions[current.state]?.includes(nextState)) fail('INVALID_DISPATCH_TRANSITION', `不允许从 ${current.state} 转为 ${nextState}`);
        if (patch.turnId && current.turnId && current.turnId !== patch.turnId) fail('TURN_ID_CONFLICT', '该派发已绑定不同 turn ID', 409);
        db.prepare(`UPDATE dispatches SET state=?, turn_id=?, result_json=?, updated_at=?, last_error=? WHERE dispatch_id=?`)
          .run(nextState, patch.turnId ?? current.turnId, patch.result === undefined ? (current.result ? JSON.stringify(current.result) : null) : JSON.stringify(patch.result), new Date().toISOString(), patch.lastError ?? current.lastError, dispatchId);
        const changes = {};
        if (nextState !== current.state) { changes.from = current.state; changes.to = nextState; }
        if (patch.turnId && patch.turnId !== current.turnId) changes.turnId = patch.turnId;
        if (patch.result !== undefined) changes.result = patch.result;
        if (patch.lastError !== undefined) changes.lastError = patch.lastError;
        if (Object.keys(changes).length) appendDispatchEvent(dispatchId, current.taskId, 'updated', changes);
        return dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE dispatch_id=?').get(dispatchId));
      }));
    },
    getDispatch(dispatchId) { return dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE dispatch_id=?').get(dispatchId)); },
    recordDispatchAnomaly(dispatchId, type, details = {}) {
      return serialized(() => transaction(() => {
        const row = db.prepare('SELECT task_id FROM dispatches WHERE dispatch_id=?').get(dispatchId);
        if (!row) return null;
        return appendDispatchEvent(dispatchId, row.task_id, type, details);
      }));
    },
    getDispatchByIdempotencyKey(idempotencyKey) { return dispatchFromRow(db.prepare('SELECT * FROM dispatches WHERE idempotency_key=?').get(String(idempotencyKey || '').trim())); },
    listDispatches(taskId) { return db.prepare('SELECT * FROM dispatches WHERE task_id=? ORDER BY created_at DESC').all(taskId).map(dispatchFromRow); },
    listDispatchEvents(taskId) { return db.prepare('SELECT event_json FROM dispatch_events WHERE task_id=? ORDER BY at, seq').all(taskId).map(item => JSON.parse(item.event_json)); },
    recoverStaleDispatches(now = new Date().toISOString()) {
      return transaction(() => {
        const rows = db.prepare(`SELECT dispatch_id,task_id,owner_pid,owner_instance_id FROM dispatches WHERE state IN ('created','dispatching','running')`).all();
        const recovered = [];
        for (const row of rows) {
          if (row.owner_instance_id === instanceId) continue;
          let alive = Number.isInteger(row.owner_pid) && Boolean(row.owner_instance_id);
          if (alive && row.owner_pid !== process.pid) {
            try { process.kill(row.owner_pid, 0); } catch (error) { alive = error.code !== 'ESRCH'; }
          }
          if (alive) continue;
          db.prepare(`UPDATE dispatches SET state='unknown', updated_at=?, last_error=? WHERE dispatch_id=?`)
            .run(now, 'dispatcher owner process ended before terminal state was recorded', row.dispatch_id);
          recovered.push({ dispatchId: row.dispatch_id, taskId: row.task_id });
          appendDispatchEvent(row.dispatch_id, row.task_id, 'recovered_unknown', { reason: 'owner_process_not_running' }, now);
        }
        return recovered;
      });
    },
    close() { db.close(); }
  });
}
