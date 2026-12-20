import { createHash, randomUUID } from 'node:crypto';
import { extractFinalAssistantText } from './app-server-client.mjs';

export class DispatcherError extends Error {
  constructor(code, message, status = 409, details = null) {
    super(message); this.name = 'DispatcherError'; this.code = code; this.status = status; this.details = details;
  }
}

function fail(code, message, status = 409, details = null) { throw new DispatcherError(code, message, status, details); }

function assertThreadIdle(thread) {
  if (!thread || typeof thread.id !== 'string') fail('THREAD_STATE_UNKNOWN', 'App Server 未返回目标 Thread 元数据');
  const state = thread.status?.type;
  if (state === 'active') fail('THREAD_BUSY', '目标 Thread 当前有活动 turn，已停止派发');
  if (state !== 'idle') fail('THREAD_STATE_UNKNOWN', `目标 Thread 状态为 ${state || 'unknown'}，不派发`);
}

export function parseStructuredSubmission(text) {
  if (typeof text !== 'string') fail('RESULT_MISSING', '终态 turn 未包含最终文本');
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidates = [fenced, text].filter(Boolean);
  for (const candidate of candidates) {
    try {
      const value = JSON.parse(candidate.trim());
      if (value && typeof value === 'object' && !Array.isArray(value) && typeof value.summary === 'string' && value.summary.trim()) {
        return {
          summary: value.summary.trim().slice(0, 5000),
          outputs: Array.isArray(value.outputs) ? value.outputs.slice(0, 50) : [],
          changedFiles: Array.isArray(value.changedFiles) ? value.changedFiles.map(String).slice(0, 100) : [],
          blockers: Array.isArray(value.blockers) ? value.blockers.map(String).slice(0, 100) : [],
          notes: typeof value.notes === 'string' ? value.notes.slice(0, 5000) : ''
        };
      }
    } catch { /* try the next bounded candidate */ }
  }
  fail('RESULT_NOT_STRUCTURED', '完成回复未提供可验证的结构化 JSON 结果');
}

export class ExistingThreadDispatcher {
  constructor({ repository, appServerFactory, gates = {}, timeoutMs = 20 * 60 * 1000, now = () => new Date().toISOString() }) {
    this.repository = repository;
    this.appServerFactory = appServerFactory;
    this.gates = gates;
    this.timeoutMs = timeoutMs;
    this.now = now;
    this.activeByThread = new Set();
  }

  async verifyExistingThread(taskId, userConfirmedThreadId) {
    const binding = this.repository.getThreadBinding(taskId);
    if (!binding) fail('THREAD_NOT_BOUND', '请先由用户为任务指定一个已有 Thread');
    if (!userConfirmedThreadId || userConfirmedThreadId !== binding.threadId) fail('THREAD_CONFIRMATION_REQUIRED', '核验的 Thread ID 必须与用户明确选择的绑定完全一致');
    const client = this.appServerFactory();
    await client.start();
    try {
      const read = await client.request('thread/read', { threadId: binding.threadId, includeTurns: false });
      if (read?.thread?.id && read.thread.id !== binding.threadId) fail('THREAD_ID_MISMATCH', 'App Server 返回了不同 Thread');
      if (!read?.thread) fail('THREAD_NOT_FOUND', '当前 Codex profile 中找不到指定 Thread');
      assertThreadIdle(read.thread);
      const resumed = await client.request('thread/resume', { threadId: binding.threadId, excludeTurns: true });
      if (resumed?.thread?.id && resumed.thread.id !== binding.threadId) fail('THREAD_ID_MISMATCH', '恢复结果 Thread ID 不匹配');
      assertThreadIdle(resumed.thread);
      return this.repository.setThreadVerification(taskId, binding.threadId, true, this.now());
    } catch (error) {
      if (error.code === 'THREAD_NOT_FOUND' || error.code === 'THREAD_ID_MISMATCH') this.repository.setThreadVerification(taskId, binding.threadId, false, this.now());
      throw error;
    } finally { await client.close(); }
  }

  async dispatch(taskId, { idempotencyKey = randomUUID(), userConfirmedThreadId, mock = false } = {}) {
    const task = this.repository.getTask(taskId);
    const binding = this.repository.getThreadBinding(taskId);
    if (!binding) fail('THREAD_NOT_BOUND', '未指定已有 Thread，不会创建新 Thread');
    if (!userConfirmedThreadId || userConfirmedThreadId !== binding.threadId) fail('THREAD_CONFIRMATION_REQUIRED', '需要用户明确确认目标 Thread ID');
    if (!mock && !(this.gates.appServerVerified && this.gates.isolationCanaryPassed && this.gates.allowRealDispatch)) {
      fail('REAL_DISPATCH_GATED', '真实派发已关闭：App Server 指定 Thread 验证、严格隔离 canary 和显式启用条件尚未全部满足');
    }
    if (!mock && binding.state !== 'verified') fail('THREAD_UNVERIFIED', '指定 Thread 尚未通过本机 App Server 核验');
    this.activeByThread.add(binding.threadId);
    const client = this.appServerFactory();
    const prompt = `${this.repository.buildHandoffPrompt(taskId)}\n\n## 自动回传格式\n请在最终回复中附上以下 JSON 对象；主对话仍负责验收：\n\`\`\`json\n{"summary":"","outputs":[],"changedFiles":[],"blockers":[],"notes":""}\n\`\`\``;
    const promptHash = createHash('sha256').update(prompt, 'utf8').digest('hex');
    let dispatch;
    let terminalListener;
    let timeout;
    let turnStartIssued = false;
    try {
      dispatch = await this.repository.createDispatch(taskId, { idempotencyKey, promptHash, now: this.now() });
      if (dispatch.state !== 'created') return dispatch;
      const claimed = await this.repository.claimDispatch(dispatch.dispatchId);
      if (!claimed) return this.repository.getDispatch(dispatch.dispatchId);
      await client.start();
      const read = await client.request('thread/read', { threadId: binding.threadId, includeTurns: false });
      assertThreadIdle(read?.thread);
      const resumed = await client.request('thread/resume', { threadId: binding.threadId, excludeTurns: true });
      assertThreadIdle(resumed?.thread);
      let resolveTerminal;
      let rejectTerminal;
      const earlyTerminals = new Map();
      const terminal = new Promise((resolve, reject) => { resolveTerminal = resolve; rejectTerminal = reject; });
      terminalListener = message => {
        const p = message.params || {};
        const turn = p.turn;
        if (p.threadId !== binding.threadId || !turn?.id) return;
        const state = message.method === 'turn/completed' ? turn.status : ['turn/failed', 'turn/interrupted'].includes(message.method) ? message.method.slice(5) : null;
        if (!state) return;
        if (dispatch.turnId === turn.id) resolveTerminal({ state, turn });
        else if (!dispatch.turnId && earlyTerminals.size < 32) earlyTerminals.set(turn.id, { state, turn });
      };
      client.on('notification', terminalListener);
      turnStartIssued = true;
      const started = await client.request('turn/start', {
        threadId: binding.threadId,
        clientUserMessageId: idempotencyKey,
        input: [{ type: 'text', text: prompt }]
      });
      const turnId = started?.turn?.id;
      if (!turnId) {
        await this.repository.updateDispatch(dispatch.dispatchId, { state: 'unknown', lastError: 'turn/start returned no turn ID' });
        fail('TURN_ID_UNKNOWN', 'App Server 未返回 turn ID；派发状态不明，禁止自动重试');
      }
      dispatch = await this.repository.updateDispatch(dispatch.dispatchId, { state: 'running', turnId });
      if (earlyTerminals.has(turnId)) resolveTerminal(earlyTerminals.get(turnId));
      const currentTask = this.repository.getTask(taskId);
      if (currentTask.status === 'assigned') {
        const revision = this.repository.getSnapshot().revision;
        await this.repository.transition(taskId, 'in_progress', { role: 'executor', name: binding.threadId }, revision);
      }
      timeout = setTimeout(() => rejectTerminal(Object.assign(new Error('App Server terminal notification timed out'), { code: 'TURN_TIMEOUT' })), this.timeoutMs);
      const completion = await terminal;
      clearTimeout(timeout);
      if (completion.state === 'failed' || completion.state === 'interrupted') {
        return await this.repository.updateDispatch(dispatch.dispatchId, { state: completion.state, lastError: `turn terminal state: ${completion.state}` });
      }
      if (completion.state !== 'completed') {
        return await this.repository.updateDispatch(dispatch.dispatchId, { state: 'unknown', lastError: `unexpected turn terminal state: ${completion.state || 'missing'}` });
      }
      const answer = extractFinalAssistantText(completion.turn);
      let result;
      try { result = parseStructuredSubmission(answer); }
      catch (error) {
        await this.repository.updateDispatch(dispatch.dispatchId, { state: 'result_pending_review', lastError: `${error.code || 'RESULT_PARSE_ERROR'}: ${error.message}`.slice(0, 1000) });
        return this.repository.getDispatch(dispatch.dispatchId);
      }
      await this.repository.updateDispatch(dispatch.dispatchId, { state: 'result_pending_review', result });
      await this.repository.submitResult(taskId, result, { role: 'executor', name: binding.threadId }, this.repository.getSnapshot().revision);
      return this.repository.getDispatch(dispatch.dispatchId);
    } catch (error) {
      if (!dispatch?.dispatchId && error.code === 'THREAD_TASK_PENDING') {
        const blockedTask = this.repository.getTask(taskId);
        const hasOwnUnresolved = this.repository.listDispatches(taskId).some(item => ['created', 'dispatching', 'running', 'interrupted', 'unknown', 'result_pending_review'].includes(item.state));
        if (['assigned', 'in_progress'].includes(blockedTask.status) && !hasOwnUnresolved) await this.repository.transition(taskId, 'blocked', { role: 'primary', name: 'Thread task gate' }, this.repository.getSnapshot().revision, error.message);
      }
      if (dispatch?.dispatchId) {
        const current = this.repository.getDispatch(dispatch.dispatchId);
        if (current && ['created', 'dispatching', 'running'].includes(current.state)) {
          const state = !turnStartIssued ? 'blocked' : 'unknown';
          await this.repository.updateDispatch(dispatch.dispatchId, { state, lastError: String(error.message || error).slice(0, 1000) });
        }
      }
      throw error;
    } finally {
      if (timeout) clearTimeout(timeout);
      if (terminalListener) client.removeListener('notification', terminalListener);
      await client.close();
      this.activeByThread.delete(binding.threadId);
    }
  }
}
