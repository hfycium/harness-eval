(() => {
  'use strict';
  const Local = window.HarnessCollaborationStore;
  const apiOrigin = window.HARNESS_COLLAB_API_ORIGIN || (location.port === '8787' ? location.origin : `${location.protocol}//${location.hostname}:8787`);
  window.HARNESS_COLLAB_API_MODE = true;
  const actor = { role: 'primary', name: '主对话' };

  async function request(path, body) {
    const response = await fetch(new URL(path, `${apiOrigin}/`), {
      method: body === undefined ? 'GET' : 'POST',
      credentials: 'include',
      cache: 'no-store',
      headers: body === undefined ? {} : { 'content-type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const payload = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) {
      const issue = payload?.error || {};
      throw Object.assign(new Error(issue.message || `HTTP ${response.status}`), { code: issue.code || 'HTTP_ERROR', status: response.status, details: issue.details });
    }
    return payload;
  }

  function connect() {
    let snapshot;
    let timer;
    let stopped = false;
    const storage = { getItem: () => JSON.stringify(snapshot) };
    const local = Local.createCollaborationStore({ storage, locks: { request: (_name, _options, callback) => callback() } });
    const exportSnapshot = () => ({ ...snapshot, tasks: snapshot.tasks.map(({ threadQueue, ...task }) => task) });
    async function command(name, args, expectedRevision = snapshot.revision) {
      const result = await request('/api/command', { command: name, args, expectedRevision });
      snapshot = result.snapshot;
      return { snapshot, result: result.result };
    }
    async function refresh() {
      const data = await request('/api/state');
      snapshot = data.snapshot;
      return snapshot;
    }
    return (async () => {
      await request('/api/session', {});
      await refresh();
      return Object.freeze({
        getSnapshot: () => JSON.parse(JSON.stringify(snapshot)),
        getTodos: async () => (await request('/api/todos')).todos,
        createTask: (input, _who, revision) => command('createTask', { task: input }, revision),
        updateTask: (id, patch, _who, revision) => command('updateTask', { taskId: id, patch }, revision),
        assignTask: (id, owner, _thread, _who, revision) => command('assignTask', { taskId: id, owner }, revision),
        async bindExistingThread(taskId, threadId, profileLabel, confirmation, revision = snapshot.revision) {
          const result = await request('/api/thread-binding', { taskId, threadId, profileLabel, confirmation, expectedRevision: revision });
          snapshot = result.snapshot;
          return { snapshot, result: result.result };
        },
        transition: (id, status, _who, revision, reason) => command('transition', { taskId: id, status, reason }, revision),
        submitResult: (id, submission, _who, revision) => command('submitResult', { taskId: id, submission }, revision),
        acceptResult: (id, note, _who, revision) => command('acceptResult', { taskId: id, note }, revision),
        requestChanges: (id, reason, _who, revision) => command('requestChanges', { taskId: id, reason }, revision),
        cancelTask: (id, reason, _who, revision) => command('cancelTask', { taskId: id, reason }, revision),
        listEvents: id => snapshot.events.filter(event => !id || event.taskId === id).map(event => JSON.parse(JSON.stringify(event))),
        async buildHandoffPrompt(id) { const result = await command('buildHandoffPrompt', { taskId: id }); return result.result; },
        async prepareManualHandoff(taskId, threadId, workerLabel) {
          const result = await request('/api/manual/handoff', { taskId, threadId, workerLabel, confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
          snapshot = result.snapshot;
          return { snapshot, result: result.result };
        },
        async submitManualResult(taskId, workerLabel, replyText) {
          const result = await request('/api/manual/result', { taskId, workerLabel, replyText, confirmation: 'CONFIRM_MANUAL_REPLY' });
          snapshot = result.snapshot;
          return { snapshot, result: result.result };
        },
        readManualStatus: async () => request('/api/manual/status?includePreview=1'),
        exportJSON: () => JSON.stringify(exportSnapshot(), null, 2),
        previewImport: raw => local.previewImport(raw),
        importJSON: (raw, _who, revision) => command('importJSON', { raw }, revision),
        async watch(onChange, intervalMs = 2500) {
          if (timer) clearInterval(timer);
          timer = setInterval(async () => {
            if (stopped) return;
            try {
              const previous = snapshot.revision;
              const next = await refresh();
              if (next.revision > previous) onChange(JSON.stringify(next));
            } catch { /* writes remain revision-checked; transient reads do not overwrite local state */ }
          }, intervalMs);
        },
        close() { stopped = true; if (timer) clearInterval(timer); }
      });
    })();
  }

  window.HarnessCollaborationApiStore = Object.freeze({
    connect,
    STATUSES: Local.STATUSES,
    STORAGE_KEY: 'sqlite://collaboration_state',
    readLegacyLocalSnapshot() {
      try { return localStorage.getItem(Local.STORAGE_KEY); }
      catch { return null; }
    }
  });
})();
