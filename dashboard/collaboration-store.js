(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.HarnessCollaborationStore = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'harnessEval.collaboration.tasks.v1';
  const SCHEMA_VERSION = 1;
  const LOCK_NAME = 'harnessEval.collaboration.write.v1';
  const STATUSES = Object.freeze(['draft', 'ready', 'assigned', 'in_progress', 'submitted', 'accepted', 'blocked', 'changes_requested', 'canceled']);
  const TRANSITIONS = Object.freeze({
    draft: ['ready', 'blocked', 'canceled'],
    ready: ['draft', 'assigned', 'blocked', 'canceled'],
    assigned: ['ready', 'in_progress', 'blocked', 'canceled'],
    in_progress: ['submitted', 'blocked', 'canceled'],
    submitted: ['accepted', 'changes_requested', 'blocked', 'canceled'],
    changes_requested: ['in_progress', 'blocked', 'canceled'],
    blocked: ['draft', 'ready', 'assigned', 'in_progress', 'submitted', 'canceled'],
    accepted: [],
    canceled: []
  });

  class CollaborationError extends Error {
    constructor(code, message, details) {
      super(message);
      this.name = 'CollaborationError';
      this.code = code;
      this.details = details || null;
    }
  }

  function clone(value) {
    return value == null ? value : JSON.parse(JSON.stringify(value));
  }
  function fail(code, message, details) { throw new CollaborationError(code, message, details); }
  function requiredText(value, name, max = 2000) {
    if (typeof value !== 'string' || !value.trim()) fail('INVALID_INPUT', `${name}不能为空`);
    if (value.length > max) fail('INVALID_INPUT', `${name}不能超过 ${max} 个字符`);
    return value.trim();
  }
  function textList(value, name) {
    if (!Array.isArray(value)) fail('INVALID_INPUT', `${name}必须是数组`);
    return value.map((item, index) => requiredText(item, `${name}[${index}]`, 1000));
  }
  function refList(value, name) {
    if (!Array.isArray(value)) fail('INVALID_INPUT', `${name}必须是数组`);
    return value.map((ref, index) => {
      if (!ref || typeof ref !== 'object' || Array.isArray(ref)) fail('INVALID_INPUT', `${name}[${index}]格式错误`);
      const out = {};
      for (const key of ['path', 'url', 'label', 'sha256', 'mediaType', 'note']) {
        if (ref[key] != null && String(ref[key]).trim()) out[key] = String(ref[key]).trim();
      }
      if (out.url && !/^https?:\/\//i.test(out.url) && !/^mailto:/i.test(out.url)) fail('INVALID_INPUT', `${name}[${index}]只允许 http(s) 或 mailto URL`);
      if (!out.path && !out.url) fail('INVALID_INPUT', `${name}[${index}]需要 path 或 url`);
      return out;
    });
  }
  function validActor(actor) {
    if (!actor || !['primary', 'executor', 'operator'].includes(actor.role)) fail('INVALID_ACTOR', '操作者角色必须是 primary、executor 或 operator');
    return { role: actor.role, name: String(actor.name || actor.role).trim().slice(0, 120) };
  }
  function newEnvelope() { return { schemaVersion: SCHEMA_VERSION, revision: 0, updatedAt: null, tasks: [], events: [] }; }
  function validateEnvelope(data) {
    if (!data || typeof data !== 'object' || Array.isArray(data) || data.schemaVersion !== SCHEMA_VERSION || !Number.isInteger(data.revision) || data.revision < 0 || !Array.isArray(data.tasks) || !Array.isArray(data.events)) {
      fail('INVALID_SCHEMA', '任务数据格式无效或 schemaVersion 不受支持');
    }
    const taskIds = new Set();
    for (const task of data.tasks) {
      if (!task || typeof task.id !== 'string' || !task.id || taskIds.has(task.id) || !STATUSES.includes(task.status)) fail('INVALID_SCHEMA', '存在无效或重复的任务 ID/状态');
      taskIds.add(task.id);
      if (typeof task.title !== 'string' || !task.title.trim() || typeof task.goal !== 'string' || !task.goal.trim() || typeof task.createdAt !== 'string' || typeof task.updatedAt !== 'string' || !Array.isArray(task.dependencies) || !Array.isArray(task.inputs) || !Array.isArray(task.outputs) || !Array.isArray(task.events)) fail('INVALID_SCHEMA', `任务 ${task.id} 的字段无效`);
      if (['submitted', 'accepted'].includes(task.status) && (!task.submission || typeof task.submission.summary !== 'string' || !task.submission.summary.trim())) fail('INVALID_SCHEMA', `任务 ${task.id} 缺少已提交结果`);
      if (task.status === 'blocked' && (!STATUSES.includes(task.resumeStatus) || task.resumeStatus === 'blocked' || task.resumeStatus === 'accepted' || task.resumeStatus === 'canceled' || !task.blockedReason)) fail('INVALID_SCHEMA', `任务 ${task.id} 的阻塞恢复信息无效`);
    }
    const eventIds = new Set();
    const byTask = new Map(data.tasks.map(task => [task.id, task]));
    for (const event of data.events) {
      if (!event || typeof event.id !== 'string' || !event.id || eventIds.has(event.id) || !byTask.has(event.taskId) || typeof event.type !== 'string' || !event.actor || !['primary', 'executor', 'operator'].includes(event.actor.role) || typeof event.actor.name !== 'string' || typeof event.at !== 'string' || !event.changes || typeof event.changes !== 'object') fail('INVALID_SCHEMA', '存在无效、重复或无法关联的事件');
      eventIds.add(event.id);
    }
    for (const task of data.tasks) {
      if (task.dependencies.some(id => !byTask.has(id) || id === task.id)) fail('INVALID_SCHEMA', `任务 ${task.id} 有无效依赖`);
      if (task.events.some(id => !eventIds.has(id) || data.events.find(event => event.id === id)?.taskId !== task.id)) fail('INVALID_SCHEMA', `任务 ${task.id} 引用了不存在或不属于该任务的事件`);
    }
    for (const event of data.events) {
      if (!byTask.get(event.taskId).events.includes(event.id)) fail('INVALID_SCHEMA', `事件 ${event.id} 未链接到所属任务`);
    }
    assertNoCycles(data.tasks);
    return data;
  }
  function assertNoCycles(tasks) {
    const byId = new Map(tasks.map(task => [task.id, task]));
    const visiting = new Set();
    const visited = new Set();
    function visit(id) {
      if (visiting.has(id)) fail('DEPENDENCY_CYCLE', '任务依赖中存在循环', { taskId: id });
      if (visited.has(id)) return;
      visiting.add(id);
      const task = byId.get(id);
      for (const dep of task.dependencies || []) {
        if (!byId.has(dep)) fail('INVALID_DEPENDENCY', `依赖任务 ${dep} 不存在`);
        visit(dep);
      }
      visiting.delete(id);
      visited.add(id);
    }
    for (const task of tasks) visit(task.id);
  }
  function validateTaskDraft(input) {
    if (!input || typeof input !== 'object') fail('INVALID_INPUT', '任务内容缺失');
    const task = {
      title: requiredText(input.title, '任务标题', 160),
      todoCategory: input.todoCategory === 'personal' ? 'personal' : 'collaboration',
      goal: requiredText(input.goal, '任务目标', 5000),
      owner: requiredText(input.owner || '待分配', '负责人', 160),
      executorThread: String(input.executorThread || '').trim().slice(0, 300),
      inputs: refList(input.inputs || [], '输入引用'),
      outputs: refList(input.outputs || [], '输出引用'),
      allowedScope: textList(input.allowedScope || [], '允许修改范围'),
      forbiddenScope: textList(input.forbiddenScope || [], '禁止修改范围'),
      deliverables: textList(input.deliverables || [], '交付要求'),
      acceptanceCriteria: textList(input.acceptanceCriteria || [], '验收标准'),
      dependencies: [...new Set((input.dependencies || []).map(String))]
    };
    return task;
  }
  function eventFor({ id, taskId, type, actor, at, changes }) {
    return { id, taskId, type, actor: validActor(actor), at, changes: clone(changes || {}) };
  }

  function createCollaborationStore(options = {}) {
    const storage = options.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    const locks = Object.hasOwn(options, 'locks') ? options.locks : (typeof navigator !== 'undefined' ? navigator.locks : null);
    const now = options.now || (() => new Date().toISOString());
    const makeId = options.makeId || (() => (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `task-${Date.now()}-${Math.random().toString(16).slice(2)}`));
    if (!storage) fail('STORAGE_UNAVAILABLE', '浏览器存储不可用');

    function read() {
      const raw = storage.getItem(STORAGE_KEY);
      if (!raw) return newEnvelope();
      let parsed;
      try { parsed = JSON.parse(raw); } catch { fail('INVALID_SCHEMA', '本地协作数据不是有效 JSON'); }
      return clone(validateEnvelope(parsed));
    }
    async function write(expectedRevision, mutator) {
      if (!locks || typeof locks.request !== 'function') fail('LOCK_UNAVAILABLE', '当前浏览器不支持安全的跨标签页写入锁；本次未写入');
      return locks.request(LOCK_NAME, { mode: 'exclusive' }, async () => {
        const current = read();
        if (current.revision !== expectedRevision) fail('REVISION_CONFLICT', '数据已被其他标签页修改，请重新加载后再试', { expected: expectedRevision, actual: current.revision });
        const draft = clone(current);
        const result = await mutator(draft);
        draft.revision = current.revision + 1;
        draft.updatedAt = now();
        validateEnvelope(draft);
        storage.setItem(STORAGE_KEY, JSON.stringify(draft));
        return { snapshot: clone(draft), result: clone(result) };
      });
    }
    function taskById(data, taskId) {
      const task = data.tasks.find(item => item.id === taskId);
      if (!task) fail('TASK_NOT_FOUND', `找不到任务 ${taskId}`);
      return task;
    }
    function append(data, task, type, actor, changes) {
      const event = eventFor({ id: makeId(), taskId: task.id, type, actor, at: now(), changes });
      data.events.push(event);
      task.events.push(event.id);
      task.updatedAt = event.at;
      return event;
    }
    function dependenciesAccepted(data, task) {
      const byId = new Map(data.tasks.map(item => [item.id, item]));
      const pending = task.dependencies.filter(id => byId.get(id)?.status !== 'accepted');
      if (pending.length) fail('DEPENDENCY_BLOCKED', '所有依赖任务必须先验收，才能进入 ready 或 assigned', { dependencies: pending });
    }
    function setStatus(data, task, next, actor, reason) {
      const person = validActor(actor);
      if (!STATUSES.includes(next) || !TRANSITIONS[task.status].includes(next)) fail('INVALID_TRANSITION', `不允许从 ${task.status} 转为 ${next}`);
      if (next === 'submitted') fail('STRUCTURED_SUBMISSION_REQUIRED', '必须通过结构化提交结果进入 submitted');
      if (next === 'accepted' && person.role !== 'primary') fail('PRIMARY_ONLY', '只有主对话可以验收任务');
      if (next === 'accepted' && !task.submission) fail('SUBMISSION_REQUIRED', '没有已提交结果的任务不能验收');
      if (next === 'changes_requested' && person.role !== 'primary') fail('PRIMARY_ONLY', '只有主对话可以退回修改');
      if (next === 'canceled' && person.role !== 'primary') fail('PRIMARY_ONLY', '只有主对话可以取消任务');
      if ((next === 'ready' || next === 'assigned') && task.dependencies.length) dependenciesAccepted(data, task);
      if (next === 'assigned' && (!task.owner || task.owner === '待分配')) fail('ASSIGNEE_REQUIRED', '分配任务前必须指定负责人');
      if (next === 'blocked') {
        if (!reason || !String(reason).trim()) fail('REASON_REQUIRED', '阻塞任务必须填写原因');
        task.resumeStatus = task.status;
        task.blockedReason = String(reason).trim();
        task.status = next;
        append(data, task, 'blocked', person, { from: task.resumeStatus, to: next, reason: task.blockedReason });
        return;
      }
      const previous = task.status;
      if (previous === 'blocked') {
        if (next !== 'canceled' && next !== task.resumeStatus) fail('INVALID_TRANSITION', `阻塞任务只能恢复到原状态 ${task.resumeStatus} 或取消`);
        delete task.resumeStatus;
        delete task.blockedReason;
      }
      task.status = next;
      if (next === 'canceled') task.canceledAt = now();
      append(data, task, next === 'accepted' ? 'accepted' : next === 'changes_requested' ? 'returned' : next === 'canceled' ? 'canceled' : next === 'assigned' ? 'assigned' : 'status_changed', person, { from: previous, to: next, reason: reason ? String(reason).trim() : '' });
    }

    function previewImport(raw) {
      let incoming;
      try { incoming = typeof raw === 'string' ? JSON.parse(raw) : clone(raw); } catch { fail('INVALID_IMPORT', '导入文件不是有效 JSON'); }
      validateEnvelope(incoming);
      const current = read();
      const taskIds = new Set(current.tasks.map(task => task.id));
      const eventIds = new Set(current.events.map(event => event.id));
      const newTasks = incoming.tasks.filter(task => !taskIds.has(task.id));
      const taskConflictSet = new Set(incoming.tasks.filter(task => taskIds.has(task.id)).map(task => task.id));
      const newEvents = incoming.events.filter(event => !eventIds.has(event.id) && !taskConflictSet.has(event.taskId));
      const taskHistorySkipped = incoming.events.filter(event => taskConflictSet.has(event.taskId)).length;
      const taskConflicts = incoming.tasks.filter(task => taskIds.has(task.id)).map(task => task.id);
      const eventConflicts = incoming.events.filter(event => eventIds.has(event.id)).map(event => event.id);
      const merged = { ...current, tasks: [...current.tasks, ...newTasks], events: [...current.events, ...newEvents] };
      validateEnvelope(merged);
      return { incomingRevision: incoming.revision, currentRevision: current.revision, addTasks: newTasks.length, addEvents: newEvents.length, taskConflicts, eventConflicts, taskHistorySkipped, mergeable: true };
    }

    return Object.freeze({
      storageKey: STORAGE_KEY,
      schemaVersion: SCHEMA_VERSION,
      getSnapshot: () => read(),
      createTask: async (input, actor, expectedRevision) => write(expectedRevision, data => {
        const values = validateTaskDraft(input);
        const task = { id: makeId(), ...values, status: 'draft', createdAt: now(), updatedAt: now(), events: [] };
        data.tasks.push(task);
        assertNoCycles(data.tasks);
        append(data, task, 'created', actor, { title: task.title, status: task.status });
        return task;
      }),
      updateTask: async (taskId, patch, actor, expectedRevision) => write(expectedRevision, data => {
        const task = taskById(data, taskId);
        if (['accepted', 'canceled'].includes(task.status)) fail('TASK_TERMINAL', '已验收或已取消任务不可编辑');
        const before = {};
        const allowed = ['title', 'todoCategory', 'goal', 'owner', 'executorThread', 'inputs', 'outputs', 'allowedScope', 'forbiddenScope', 'deliverables', 'acceptanceCriteria', 'dependencies'];
        for (const key of allowed) if (Object.hasOwn(patch, key)) before[key] = clone(task[key]);
        const candidate = validateTaskDraft({ ...task, ...patch });
        const dependencyCandidate = data.tasks.map(item => item.id === task.id ? { ...item, ...candidate } : item);
        assertNoCycles(dependencyCandidate);
        if (['ready', 'assigned'].includes(task.status) && candidate.dependencies.length) {
          const byId = new Map(dependencyCandidate.map(item => [item.id, item]));
          const pending = candidate.dependencies.filter(id => byId.get(id)?.status !== 'accepted');
          if (pending.length) fail('DEPENDENCY_BLOCKED', '任务处于 ready / assigned 时，所有依赖必须已验收', { dependencies: pending });
        }
        Object.assign(task, candidate);
        append(data, task, 'edited', actor, { before, after: Object.fromEntries(allowed.filter(key => Object.hasOwn(patch, key)).map(key => [key, clone(task[key])])) });
        return task;
      }),
      assignTask: async (taskId, owner, executorThread, actor, expectedRevision) => write(expectedRevision, data => {
        const task = taskById(data, taskId);
        if (task.status !== 'ready') fail('INVALID_TRANSITION', '只能分配 ready 状态的任务');
        if (task.dependencies.length) dependenciesAccepted(data, task);
        const before = { owner: task.owner, executorThread: task.executorThread };
        task.owner = requiredText(owner, '负责人', 160);
        task.executorThread = String(executorThread || '').trim().slice(0, 300);
        setStatus(data, task, 'assigned', actor, '');
        const last = data.events[data.events.length - 1];
        last.type = 'assigned';
        last.changes = { ...last.changes, before, owner: task.owner, executorThread: task.executorThread };
        return task;
      }),
      transition: async (taskId, nextStatus, actor, expectedRevision, reason) => write(expectedRevision, data => {
        const task = taskById(data, taskId);
        setStatus(data, task, nextStatus, actor, reason);
        return task;
      }),
      submitResult: async (taskId, submission, actor, expectedRevision) => write(expectedRevision, data => {
        const task = taskById(data, taskId);
        if (task.status !== 'in_progress') fail('INVALID_TRANSITION', '只有 in_progress 状态可以提交结果');
        const result = {
          summary: requiredText(submission.summary, '结果摘要', 5000),
          outputs: refList(submission.outputs || [], '结果产物引用'),
          changedFiles: textList(submission.changedFiles || [], '变更文件'),
          blockers: textList(submission.blockers || [], '阻塞项'),
          notes: String(submission.notes || '').trim().slice(0, 5000)
        };
        const previous = task.status;
        task.submission = result;
        task.status = 'submitted';
        append(data, task, 'submitted', actor, { from: previous, to: 'submitted', submission: result });
        return task;
      }),
      acceptResult: async (taskId, note, actor, expectedRevision) => write(expectedRevision, data => {
        const task = taskById(data, taskId);
        task.acceptanceNote = String(note || '').trim().slice(0, 5000);
        setStatus(data, task, 'accepted', actor, task.acceptanceNote);
        return task;
      }),
      requestChanges: async (taskId, reason, actor, expectedRevision) => write(expectedRevision, data => {
        const task = taskById(data, taskId);
        const why = requiredText(reason, '退回原因', 3000);
        setStatus(data, task, 'changes_requested', actor, why);
        return task;
      }),
      cancelTask: async (taskId, reason, actor, expectedRevision) => write(expectedRevision, data => {
        const task = taskById(data, taskId);
        const why = requiredText(reason, '取消原因', 3000);
        setStatus(data, task, 'canceled', actor, why);
        return task;
      }),
      listEvents: taskId => read().events.filter(event => !taskId || event.taskId === taskId).map(clone),
      buildHandoffPrompt: taskId => {
        const task = taskById(read(), taskId);
        const refs = items => items.length ? items.map(item => `- ${item.label || item.path || item.url}${item.sha256 ? ` (SHA-256: ${item.sha256})` : ''}${item.note ? ` — ${item.note}` : ''}`).join('\n') : '- 无';
        return [
          `# 任务：${task.title}`, '', '## 目标', task.goal, '',
          '## 输入材料', refs(task.inputs), '', '## 交付要求', task.deliverables.length ? task.deliverables.map(x => `- ${x}`).join('\n') : '- 请先提交进度说明和可核验证据', '',
          '## 验收标准', task.acceptanceCriteria.length ? task.acceptanceCriteria.map(x => `- ${x}`).join('\n') : '- 由主对话根据交付要求验收', '',
          '## 输出材料', refs(task.outputs), '',
          '## 回报格式', '完成后请提交：摘要、变更文件、产物/证据路径、阻塞项、注意事项。不要自行宣布验收；主对话负责最终验收。'
        ].join('\n');
      },
      prepareManualHandoff: async () => {
        fail('MANUAL_MODE_REQUIRES_SQLITE_SERVICE', '手动派发需要本机协作 SQLite 服务；当前页面没有连接共享库，不会写入本地副本');
      },
      submitManualResult: async () => {
        fail('MANUAL_MODE_REQUIRES_SQLITE_SERVICE', '手动回填需要本机协作 SQLite 服务；当前页面没有连接共享库，不会写入本地副本');
      },
      readManualStatus: async () => ({ count: 0, items: [] }),
      exportJSON: () => JSON.stringify(read(), null, 2),
      previewImport,
      importJSON: async (raw, actor, expectedRevision) => {
        const preview = previewImport(raw);
        return write(expectedRevision, data => {
          let incoming;
          try { incoming = typeof raw === 'string' ? JSON.parse(raw) : clone(raw); } catch { fail('INVALID_IMPORT', '导入文件不是有效 JSON'); }
          const taskIds = new Set(data.tasks.map(task => task.id));
          const eventIds = new Set(data.events.map(event => event.id));
          const tasks = incoming.tasks.filter(task => !taskIds.has(task.id));
          const taskConflictSet = new Set(incoming.tasks.filter(task => taskIds.has(task.id)).map(task => task.id));
          const events = incoming.events.filter(event => !eventIds.has(event.id) && !taskConflictSet.has(event.taskId));
          data.tasks.push(...clone(tasks));
          data.events.push(...clone(events));
          for (const task of tasks) {
            const importEvent = eventFor({ id: makeId(), taskId: task.id, type: 'imported', actor, at: now(), changes: { sourceRevision: incoming.revision } });
            data.events.push(importEvent);
            data.tasks.find(item => item.id === task.id).events.push(importEvent.id);
          }
          return { ...preview, importedTasks: tasks.length, importedEvents: events.length };
        });
      }
    });
  }

  return Object.freeze({ STORAGE_KEY, SCHEMA_VERSION, STATUSES, TRANSITIONS, CollaborationError, createCollaborationStore });
});
