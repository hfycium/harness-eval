(() => {
  'use strict';
  const Store = window.HarnessCollaborationStore;
  const $ = selector => document.querySelector(selector);
  const labels = { draft: '待分配 · 草稿', ready: '待分配 · 待执行', assigned: '待分配 · 已分配', in_progress: '执行中', submitted: '待验收', accepted: '已完成', blocked: '阻塞', changes_requested: '退回修改', canceled: '已取消' };
  const statusGroups = { all: null, waiting: ['draft', 'ready', 'assigned'], executing: ['in_progress'], blocked: ['blocked'], review: ['submitted'], done: ['accepted'], returned: ['changes_requested'], canceled: ['canceled'] };
  const groupLabels = { all: '全部任务', waiting: '待分配', executing: '执行中', blocked: '阻塞', review: '待验收', done: '已完成', returned: '退回修改', canceled: '已取消' };
  const eventLabels = { created: '创建任务', edited: '编辑任务', assigned: '分配任务', status_changed: '状态变化', blocked: '标记阻塞', submitted: '提交结果', accepted: '验收通过', returned: '退回修改', canceled: '取消任务', imported: '导入任务' };
  const primary = { role: 'primary', name: '主对话' };
  let store;
  let snapshot;
  let selectedId = null;
  let pendingImport = null;
  let stale = false;
  const taskDialog = $('#task-dialog');
  const resultDialog = $('#result-dialog');
  const promptDialog = $('#prompt-dialog');
  const importDialog = $('#import-dialog');
  const threadBindingDialog = $('#thread-binding-dialog');
  const manualDialog = $('#manual-dialog');

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }
  function statusName(status) { return labels[status] || status; }
  function showNotice(message, error = false) {
    const notice = $('#notice');
    notice.hidden = false;
    notice.textContent = message;
    notice.style.background = error ? '#fff0e8' : '';
    notice.style.borderColor = error ? '#e7b99f' : '';
    notice.style.color = error ? '#7a3a1d' : '';
    window.clearTimeout(showNotice.timer);
    showNotice.timer = window.setTimeout(() => { notice.hidden = true; }, 6500);
  }
  function errorText(error) {
    const messages = {
      REVISION_CONFLICT: '另一标签页已保存新版本，请刷新页面后重试。', LOCK_UNAVAILABLE: '浏览器不支持安全的多标签页写入锁，本次没有写入。',
      DEPENDENCY_BLOCKED: '依赖任务尚未全部验收，不能进入待执行或已分配。', DEPENDENCY_CYCLE: '该依赖会形成循环，已拒绝保存。',
      INVALID_TRANSITION: '当前状态不允许该操作。', PRIMARY_ONLY: '此操作只能由主对话执行。', TASK_TERMINAL: '已验收/已取消任务不可编辑。',
      INVALID_SCHEMA: '数据结构无效，未导入。', INVALID_IMPORT: '导入文件无效，未导入。', INVALID_INPUT: error.message
    };
    return messages[error.code] || error.message || '操作失败，数据未写入。';
  }
  function assertWritable() { if (stale) throw Object.assign(new Error('STALE_TAB'), { code: 'REVISION_CONFLICT' }); }
  async function perform(action) {
    assertWritable();
    try {
      const result = await action();
      snapshot = result.snapshot;
      render();
      return result;
    } catch (error) {
      showNotice(errorText(error), true);
      if (error.code === 'REVISION_CONFLICT') markStale();
      throw error;
    }
  }
  function markStale(newValue) {
    stale = true;
    try {
      if (newValue) {
        const externalSnapshot = JSON.parse(newValue);
        if (externalSnapshot.schemaVersion === Store.SCHEMA_VERSION && Number.isInteger(externalSnapshot.revision)) {
          snapshot = store.getSnapshot();
          render();
        }
      }
    } catch { /* 保持当前视图并要求重新加载；不会覆盖损坏或未知数据。 */ }
    $('#conflict-banner').hidden = false;
    document.querySelectorAll('button').forEach(button => {
      if (!['reload-page'].includes(button.id)) button.disabled = true;
    });
  }
  function splitLines(value) { return value.split(/\r?\n/).map(line => line.trim()).filter(Boolean); }
  function parseRefs(value) {
    return splitLines(value).map(line => {
      const parts = line.split('|').map(part => part.trim());
      if (parts.length === 1) return { label: parts[0], path: parts[0] };
      const [label, target, sha256] = parts;
      const isUrl = /^https?:\/\//i.test(target) || /^mailto:/i.test(target);
      return { label: label || target, [isUrl ? 'url' : 'path']: target, ...(sha256 ? { sha256 } : {}) };
    });
  }
  function linesFromRefs(refs) { return (refs || []).map(ref => `${ref.label || ''} | ${ref.path || ref.url || ''}${ref.sha256 ? ` | ${ref.sha256}` : ''}`.replace(/^\s*\|\s*/, '')).join('\n'); }
  function setTaskForm(task) {
    $('#task-id').value = task?.id || '';
    $('#task-title').value = task?.title || '';
    $('#task-goal').value = task?.goal || '';
    $('#task-owner').value = task?.owner || '';
    $('#task-category').value = task?.todoCategory === 'personal' ? 'personal' : 'collaboration';
    $('#task-inputs').value = linesFromRefs(task?.inputs || []);
    $('#task-outputs').value = linesFromRefs(task?.outputs || []);
    $('#task-allowed-scope').value = (task?.allowedScope || []).join('\n');
    $('#task-forbidden-scope').value = (task?.forbiddenScope || []).join('\n');
    $('#task-deliverables').value = (task?.deliverables || []).join('\n');
    $('#task-criteria').value = (task?.acceptanceCriteria || []).join('\n');
    const select = $('#task-dependencies');
    select.replaceChildren();
    (snapshot?.tasks || []).filter(item => item.id !== task?.id && item.status !== 'canceled').forEach(item => {
      const option = document.createElement('option');
      option.value = item.id;
      option.textContent = `${item.title} · ${statusName(item.status)}`;
      option.selected = (task?.dependencies || []).includes(item.id);
      select.append(option);
    });
    $('#task-dialog-title').textContent = task ? '编辑任务' : '新建任务';
  }
  function selectedDependencies() { return [...$('#task-dependencies').selectedOptions].map(option => option.value); }
  function renderList() {
    const list = $('#task-list');
    list.replaceChildren();
    const filter = $('#status-filter').value;
    const group = statusGroups[filter] || [];
    const tasks = snapshot.tasks.filter(task => filter === 'all' || group.includes(task.status)).slice().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    $('#empty-state').hidden = tasks.length > 0;
    tasks.forEach(task => {
      const button = el('button', 'collab-task-card');
      button.type = 'button';
      button.setAttribute('aria-current', task.id === selectedId ? 'true' : 'false');
      button.addEventListener('click', () => { selectedId = task.id; render(); });
      button.append(el('strong', '', task.title));
      const meta = el('span', 'collab-task-meta');
      const chip = el('span', `status-chip status-${task.status}`, statusName(task.status));
      meta.append(chip, el('span', '', task.owner || '未分配'));
      button.append(meta);
      list.append(button);
    });
  }
  function addSection(parent, title, items, renderItem) {
    const section = el('section', 'detail-section');
    section.append(el('h3', '', title));
    if (!items?.length) section.append(el('p', 'field-help', '暂无'));
    else {
      const ul = el('ul');
      items.forEach(item => { const li = el('li'); renderItem(li, item); ul.append(li); });
      section.append(ul);
    }
    parent.append(section);
  }
  function appendRef(node, ref) {
    const target = ref.url || ref.path || '';
    const label = ref.label || target;
    if (ref.url) {
      const a = el('a', '', label);
      a.href = ref.url;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      node.append(a);
    } else node.append(document.createTextNode(`${label} (${target})`));
    if (ref.sha256) node.append(document.createTextNode(` · SHA-256 ${ref.sha256}`));
    if (ref.note) node.append(document.createTextNode(` · ${ref.note}`));
  }
  function appendOutputDetail(parent, task) {
    if (!task.submission) return;
    const wrap = el('section', 'detail-section');
    wrap.append(el('h3', '', '执行结果'));
    wrap.append(el('p', 'detail-summary', task.submission.summary));
    if (task.submission.outputs?.length) addSection(wrap, '回传产物', task.submission.outputs, appendRef);
    if (task.submission.changedFiles?.length) addSection(wrap, '变更文件', task.submission.changedFiles, (li, item) => li.textContent = item);
    if (task.submission.blockers?.length) addSection(wrap, '阻塞项', task.submission.blockers, (li, item) => li.textContent = item);
    if (task.submission.notes) wrap.append(el('p', 'field-help', `注意事项：${task.submission.notes}`));
    parent.append(wrap);
  }
  function actionButton(container, label, handler, klass = '') {
    const button = el('button', `button ${klass}`.trim(), label);
    button.type = 'button';
    button.addEventListener('click', handler);
    container.append(button);
  }
  function renderActions(container, task) {
    const status = task.status;
    if (status === 'draft') actionButton(container, '标记待执行', () => changeStatus(task, 'ready'));
    if (status === 'ready') actionButton(container, '分配任务', () => assignTask(task), 'button-primary');
    if (['ready', 'assigned'].includes(status)) actionButton(container, task.executorThread ? '更换绑定对话' : '绑定已有对话', () => openThreadBinding(task));
    if (status === 'assigned') actionButton(container, '开始执行', () => changeStatus(task, 'in_progress'), 'button-primary');
    if (status === 'in_progress') actionButton(container, '提交执行结果', () => { $('#result-form').dataset.taskId = task.id; $('#result-form').reset(); resultDialog.showModal(); }, 'button-primary');
    if (status === 'changes_requested') actionButton(container, '开始修改', () => changeStatus(task, 'in_progress'), 'button-primary');
    if (status === 'submitted') {
      actionButton(container, '验收通过', () => runPromptAction('验收意见（可留空）', value => store.acceptResult(task.id, value, primary, snapshot.revision), ''), 'button-primary');
      actionButton(container, '退回修改', () => runPromptAction('请说明退回修改原因', value => store.requestChanges(task.id, value, primary, snapshot.revision)));
    }
    if (status === 'blocked') actionButton(container, `恢复为${statusName(task.resumeStatus)}`, () => changeStatus(task, task.resumeStatus));
    if (!['accepted', 'canceled'].includes(status)) {
      actionButton(container, '标记阻塞', () => runPromptAction('请说明阻塞原因', value => store.transition(task.id, 'blocked', primary, snapshot.revision, value)));
      actionButton(container, '取消任务', () => runPromptAction('请说明取消原因', value => store.cancelTask(task.id, value, primary, snapshot.revision)), 'button-danger');
      actionButton(container, '编辑', () => { setTaskForm(task); taskDialog.showModal(); });
      actionButton(container, '生成短交接提示词', async () => {
        try {
          const handoff = await store.buildHandoffPrompt(task.id);
          $('#handoff-prompt').value = typeof handoff === 'string' ? handoff : handoff.prompt;
          promptDialog.showModal();
        } catch (error) { showNotice(error.message || '生成任务入口失败。', true); }
      });
      if (['assigned', 'in_progress', 'submitted', 'changes_requested'].includes(status)) {
        actionButton(container, '生成手动派发包', () => createManualHandoff(task));
        if (status === 'in_progress') actionButton(container, '回填 Worker 结果', () => openManualFillBack(task), 'button-primary');
      }
    }
  }
  async function createManualHandoff(task) {
    if (!task.executorThread) { showNotice('请先绑定目标 Worker 对话标识，再生成手动派发包。', true); return; }
    const workerLabel = window.prompt('执行该任务的 Worker 名称', task.owner || 'Worker');
    if (workerLabel === null) return;
    if (!workerLabel.trim()) { showNotice('Worker 名称不能为空。', true); return; }
    try {
      const response = await perform(() => store.prepareManualHandoff(task.id, task.executorThread, workerLabel.trim()));
      const prepared = response?.result || {};
      if (prepared.sendAllowed === false) {
        showNotice(`未生成派发包：${errorText({ code: prepared.reason || prepared.code, message: prepared.reason || prepared.code })}`, true);
        return;
      }
      $('#handoff-prompt').value = `${prepared.copyPrompt || ''}\n\n## 回填格式\n${prepared.promptTemplate || ''}`;
      promptDialog.showModal();
      showNotice(`手动派发包已写入 ${prepared.packagePath || 'runs/collaboration/manual'}；派发对象和回填仍由主对话核验。`);
    } catch (error) { console.error(error); }
  }
  function openManualFillBack(task) {
    $('#manual-task-id').value = task.id;
    $('#manual-worker').value = task.owner || '';
    $('#manual-result-text').value = '';
    manualDialog.showModal();
  }
  async function submitManualFillBack(event) {
    event.preventDefault();
    const taskId = $('#manual-task-id').value;
    const workerLabel = $('#manual-worker').value.trim();
    const replyText = $('#manual-result-text').value;
    if (!workerLabel) { showNotice('请填写实际执行的 Worker。', true); return; }
    try {
      await perform(() => store.submitManualResult(taskId, workerLabel, replyText));
      manualDialog.close();
      showNotice('已记录手动回填，任务停在待验收；请核对证据后再验收或退回。');
    } catch (error) { console.error(error); }
  }
  async function runPromptAction(label, action, defaultValue = '') {
    const value = window.prompt(label, defaultValue);
    if (value === null) return;
    try { await perform(() => action(value)); }
    catch (error) { console.error(error); }
  }
  async function changeStatus(task, status) {
    try { await perform(() => store.transition(task.id, status, primary, snapshot.revision)); }
    catch (error) { if (error.code !== 'USER_CANCELED') console.error(error); }
  }
  async function assignTask(task) {
    const owner = window.prompt('负责人', task.owner || '');
    if (owner === null) return;
    try { await perform(() => store.assignTask(task.id, owner, '', primary, snapshot.revision)); }
    catch (error) { console.error(error); }
  }
  function openThreadBinding(task) {
    $('#thread-binding-task-id').value = task.id;
    $('#thread-binding-id').value = task.executorThread || '';
    $('#thread-binding-profile').value = '当前 Codex profile';
    $('#thread-binding-confirm').checked = false;
    threadBindingDialog.showModal();
  }
  async function bindExistingThread(event) {
    event.preventDefault();
    const taskId = $('#thread-binding-task-id').value;
    const threadId = $('#thread-binding-id').value.trim();
    const profileLabel = $('#thread-binding-profile').value.trim() || '当前 Codex profile';
    if (!$('#thread-binding-confirm').checked) return;
    try {
      await perform(() => store.bindExistingThread(taskId, threadId, profileLabel, 'CONFIRM_EXISTING_THREAD', snapshot.revision));
      threadBindingDialog.close();
      showNotice('已有对话已绑定。派发前仍须由主对话核验目标状态并确认发送。');
    } catch (error) { console.error(error); }
  }
  function renderDetail() {
    const panel = $('#task-detail');
    panel.replaceChildren();
    const task = snapshot.tasks.find(item => item.id === selectedId);
    if (!task) {
      panel.append(el('div', 'collab-empty-detail'));
      const empty = panel.firstChild;
      empty.append(el('span', 'collab-empty-icon', '↗'), el('h2', '', '选择一个任务'), el('p', '', '任务的输入、要求、执行结果和历史会显示在这里。'));
      return;
    }
    const top = el('div', 'detail-title-row');
    const title = el('div');
    title.append(el('span', `status-chip status-${task.status}`, statusName(task.status)), el('h2', '', task.title));
    top.append(title);
    const actions = el('div', 'detail-actions');
    renderActions(actions, task);
    top.append(actions);
    panel.append(top, el('p', 'detail-summary', task.goal));
    const facts = el('div', 'detail-facts');
    [["负责人", task.owner || "未分配"], ["绑定 Thread", task.executorThread ? `${task.executorThread}（发送前需复核）` : "未绑定"], ["创建时间", task.createdAt], ["更新时间", task.updatedAt], ["任务 ID", task.id], ["revision", String(snapshot.revision)]].forEach(([name, value]) => {
      const item = el('div', 'detail-fact'); item.append(el('span', '', name), el('strong', '', value)); facts.append(item);
    });
    panel.append(facts);
    if (task.threadQueue) {
      const queueLabels = { queued: '等待派发', claimed: '执行中 / 等待验收', completed: '已验收', canceled: '已取消' };
      panel.append(el('p', 'collab-notice', `Thread FIFO #${task.threadQueue.sequence} · ${queueLabels[task.threadQueue.state] || task.threadQueue.state} · attempt ${task.threadQueue.attempt}`));
    }
    addSection(panel, '输入材料', task.inputs, appendRef);
    addSection(panel, '输出引用', task.outputs, appendRef);
    addSection(panel, '允许修改范围', task.allowedScope || [], (li, item) => li.textContent = item);
    addSection(panel, '禁止修改范围', task.forbiddenScope || [], (li, item) => li.textContent = item);
    addSection(panel, '交付要求', task.deliverables, (li, item) => li.textContent = item);
    addSection(panel, '验收标准', task.acceptanceCriteria, (li, item) => li.textContent = item);
    const dependencies = task.dependencies.map(id => snapshot.tasks.find(item => item.id === id)).filter(Boolean);
    addSection(panel, '依赖任务', dependencies, (li, item) => li.textContent = `${item.title} · ${statusName(item.status)}`);
    if (task.blockedReason) panel.append(el('p', 'collab-notice', `阻塞原因：${task.blockedReason}`));
    if (task.acceptanceNote) panel.append(el('p', 'collab-notice', `验收意见：${task.acceptanceNote}`));
    appendOutputDetail(panel, task);
    const history = el('section', 'detail-section');
    history.append(el('h3', '', '任务历史'));
    const events = snapshot.events.filter(event => event.taskId === task.id).slice().reverse();
    if (!events.length) history.append(el('p', 'field-help', '暂无事件'));
    else {
      const ol = el('ol', 'timeline');
      events.forEach(event => {
        const li = el('li');
        li.append(el('strong', '', `${eventLabels[event.type] || event.type} · ${event.actor.name}`));
        const time = el('time', '', event.at); time.dateTime = event.at; li.append(time);
        const summary = event.changes?.reason || event.changes?.title || event.changes?.submission?.summary;
        if (summary) li.append(el('p', '', summary));
        if (event.changes?.from || event.changes?.to) li.append(el('p', '', `${statusName(event.changes.from)} → ${statusName(event.changes.to)}`));
        if (event.type === 'edited' || event.type === 'submitted') {
          const details = el('details');
          details.append(el('summary', '', '查看变更明细'));
          const pre = el('pre'); pre.textContent = JSON.stringify(event.changes, null, 2); details.append(pre); li.append(details);
        }
        ol.append(li);
      });
      history.append(ol);
    }
    panel.append(history);
  }
  function render() { renderList(); renderDetail(); }
  async function saveTask(event) {
    event.preventDefault();
    const id = $('#task-id').value;
    const input = {
      title: $('#task-title').value, todoCategory: $('#task-category').value, goal: $('#task-goal').value, owner: $('#task-owner').value,
      inputs: parseRefs($('#task-inputs').value), outputs: parseRefs($('#task-outputs').value),
      allowedScope: splitLines($('#task-allowed-scope').value), forbiddenScope: splitLines($('#task-forbidden-scope').value),
      deliverables: splitLines($('#task-deliverables').value), acceptanceCriteria: splitLines($('#task-criteria').value), dependencies: selectedDependencies()
    };
    try {
      const result = id ? await perform(() => store.updateTask(id, input, primary, snapshot.revision)) : await perform(() => store.createTask(input, primary, snapshot.revision));
      selectedId = result.result.id;
      taskDialog.close();
      render();
    } catch (error) { console.error(error); }
  }
  async function submitResult(event) {
    event.preventDefault();
    const form = $('#result-form');
    const submission = { summary: $('#result-summary').value, outputs: parseRefs($('#result-outputs').value), changedFiles: splitLines($('#result-files').value), blockers: splitLines($('#result-blockers').value), notes: $('#result-notes').value };
    try {
      const task = snapshot.tasks.find(item => item.id === form.dataset.taskId);
      await perform(() => store.submitResult(form.dataset.taskId, submission, { role: 'executor', name: task?.executorThread || task?.owner || '执行对话' }, snapshot.revision));
      resultDialog.close();
    } catch (error) { console.error(error); }
  }
  function download(name, content) {
    const url = URL.createObjectURL(new Blob([content], { type: 'application/json;charset=utf-8' }));
    const a = el('a'); a.href = url; a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  function updateFilter() {
    const select = $('#status-filter');
    const current = select.value;
    select.replaceChildren(new Option('全部状态', 'all'));
    Object.entries(groupLabels).filter(([key]) => key !== 'all').forEach(([key, label]) => select.append(new Option(label, key)));
    select.value = current || 'all';
  }
  function init() {
    const sharedMode = true;
    const modeLabel = $('#storage-mode-label');
    const modeBanner = $('#storage-mode-banner');
    if (modeLabel) modeLabel.textContent = sharedMode ? '人工交接 · 共享 SQLite' : '人工交接 · 浏览器本地保存';
    if (modeBanner) modeBanner.hidden = true;
    if (sharedMode) {
      if (!window.HarnessCollaborationApiStore) {
        showNotice('协作 API 适配器未加载；本页不会切换到浏览器本地存储。', true);
        $('#collab-app').removeAttribute('inert');
        document.querySelectorAll('button').forEach(button => { button.disabled = true; });
        return;
      }
      store = window.HarnessCollaborationApiStore.connect();
    } else {
      store = Store.createCollaborationStore();
    }
    if (store && typeof store.then === 'function') {
      void store.then(connected => {
        store = connected;
        snapshot = store.getSnapshot();
        start();
      }).catch(error => {
        showNotice(`本机协作服务未就绪：${error.message}。本页没有切换或写入另一份数据。`, true);
        $('#collab-app').removeAttribute('inert');
        document.querySelectorAll('button').forEach(button => { button.disabled = true; });
      });
      return;
    }
    start();
  }
  function start() {
    $('#collab-app').removeAttribute('inert');
    snapshot = store.getSnapshot();
    const legacySnapshot = window.HarnessCollaborationApiStore?.readLegacyLocalSnapshot?.();
    const legacyExport = $('#export-legacy-local');
    if (legacyExport && legacySnapshot) {
      legacyExport.hidden = false;
      legacyExport.addEventListener('click', () => download(`collaboration-legacy-local-${new Date().toISOString().slice(0, 10)}.json`, legacySnapshot));
      $('#storage-mode-banner').hidden = false;
    }
    updateFilter();
    render();
    $('#new-task').addEventListener('click', () => { setTaskForm(null); taskDialog.showModal(); });
    $('#show-todos').addEventListener('click', async () => { const view = $('#todos-view'); view.hidden = !view.hidden; if (!view.hidden) await refreshTodos(); });
    $('#refresh-todos').addEventListener('click', () => void refreshTodos());
    $('#todo-filter').addEventListener('change', () => { if (window.todoProjection) renderTodos(window.todoProjection); });
    $('#task-form').addEventListener('submit', saveTask);
    $('#thread-binding-form').addEventListener('submit', bindExistingThread);
    $('#result-form').addEventListener('submit', submitResult);
    $('#manual-form').addEventListener('submit', submitManualFillBack);
    $('#status-filter').addEventListener('change', renderList);
    $('#export-json').addEventListener('click', () => download(`collaboration-tasks-${new Date().toISOString().slice(0, 10)}.json`, store.exportJSON()));
    $('#import-json').addEventListener('click', () => $('#import-file').click());
    $('#import-file').addEventListener('change', async event => {
      const file = event.target.files?.[0]; event.target.value = '';
      if (!file) return;
      try {
        pendingImport = await file.text();
        const preview = store.previewImport(pendingImport);
        const box = $('#import-preview'); box.replaceChildren();
        box.append(el('p', '', `导入 revision ${preview.incomingRevision} → 当前 revision ${preview.currentRevision}`));
        const ul = el('ul');
        [`可新增任务：${preview.addTasks}`, `可新增事件：${preview.addEvents}`, `任务 ID 冲突：${preview.taskConflicts.length}`, `事件 ID 冲突：${preview.eventConflicts.length}`, `因任务 ID 冲突跳过的关联历史：${preview.taskHistorySkipped}`].forEach(text => ul.append(el('li', '', text)));
        box.append(ul);
        if (preview.taskConflicts.length) box.append(el('p', 'field-help', `冲突任务 ID：${preview.taskConflicts.join('、')}`));
        if (preview.eventConflicts.length) box.append(el('p', 'field-help', `冲突事件 ID：${preview.eventConflicts.join('、')}`));
        importDialog.showModal();
      } catch (error) { showNotice(errorText(error), true); }
    });
    $('#confirm-import').addEventListener('click', async () => {
      if (!pendingImport) return;
      try {
        const result = await perform(() => store.importJSON(pendingImport, primary, snapshot.revision));
        selectedId = result.result?.importedTasks ? snapshot.tasks[snapshot.tasks.length - result.result.importedTasks]?.id : selectedId;
        pendingImport = null;
        importDialog.close();
        showNotice('JSON 合并完成；相同 ID 记录未覆盖。');
        render();
      } catch (error) { console.error(error); }
    });
    $('#copy-prompt').addEventListener('click', async () => {
      try { await navigator.clipboard.writeText($('#handoff-prompt').value); showNotice('交接提示词已复制。'); }
      catch { $('#handoff-prompt').select(); document.execCommand('copy'); showNotice('已尝试复制；如失败，可手动复制选中文本。'); }
    });
    document.querySelectorAll('[data-close-dialog]').forEach(button => button.addEventListener('click', () => button.closest('dialog').close()));
    $('#reload-page').addEventListener('click', () => location.reload());
    window.addEventListener('storage', event => {
      if (event.key === Store.STORAGE_KEY && event.newValue !== event.oldValue) markStale(event.newValue);
    });
    if (typeof store.watch === 'function') void store.watch(markStale);
  }
  async function refreshTodos() {
    try { window.todoProjection = await store.getTodos(); renderTodos(window.todoProjection); }
    catch (error) { $('#todo-list').replaceChildren(el('p', 'collab-notice', `待办读取失败：${error.message}`)); }
  }
  const TODO_CATEGORIES = ['等待验收', '等待Mac手动操作', '等待评分', '等待异常处理', '待执行'];
  const TODO_ACCEPTANCE = {
    '等待验收': '主对话核对结果、证据与口径后标 accepted/退回；未验收前不计完成。',
    '等待Mac手动操作': 'Mac 上新空白会话完成界面操作并回传会话、时间与产物哈希，评测侧复核后才算完成。',
    '等待评分': '用固定版评分器产出分数并与 run 关联；未出分前保持未评分，不记 0。',
    '等待异常处理': '阻塞原因解除且有新证据（会话、产物或授权）后重评下一步。',
    '待执行': '完成下一动作并提交结果，进入验收。',
  };
  // 2026-12-14 main-conversation ruling: crossharness v2 is the current record,
  // Mac GUI v1 is a historical duplicate source. Both are kept.
  const CONFLICT_RULING = '主对话裁定（2026-12-14）：以 crossharness v2 为当前口径，Mac GUI v1 同名项作为历史重复来源保留；不重复计数、不重复派发，两份来源与证据均不改写。';
  function sourceRole(path) {
    if (/crossharness-synthetic-pilot-20261213/.test(path || '')) return '当前口径（crossharness v2）';
    if (/mac-gui-candidate-pilot-20261213/.test(path || '')) return '历史重复来源（Mac GUI v1）';
    return '来源未标注';
  }
  function evaluationCategory(item) {
    if (item.current_stage === 'acceptance' || item.acceptance_status === 'submitted') return '等待验收';
    if (item.current_stage === 'blocked' || item.run_status === 'blocked') return '等待异常处理';
    if (/mac/i.test(item.owner || '') && (item.run_status === 'not_run' || item.run_status === 'blocked')) return '等待Mac手动操作';
    if (item.run_status === 'completed' && item.scoring_status !== 'scored') return '等待评分';
    return '等待异常处理';
  }
  function collaborationCategory(task) {
    if (task.status === 'submitted' || task.status === 'accepted') return '等待验收';
    if (task.status === 'blocked' || task.status === 'changes_requested') return '等待异常处理';
    if (/mac/i.test(task.owner || '')) return '等待Mac手动操作';
    return '待执行';
  }
  function renderTodos(data) {
    const list = $('#todo-list'); list.replaceChildren();
    const evidencePaths = entries => (entries || []).map(entry => typeof entry === 'string' ? entry : entry?.path || entry?.label || '').filter(Boolean);
    const collaboration = data.collaboration.map(task => ({ ...task, type: task.todoType, category: collaborationCategory(task), evidence: evidencePaths(task.evidence) }));
    const evaluations = data.evaluation.filter(item => item.actionable).map(item => ({
      id: item.task_id, title: `${item.case_id} · ${item.product_id || '未指定产品'} · ${item.instance_id || '未指定实例'}`,
      type: 'evaluation', owner: item.owner, status: item.current_stage, nextAction: item.next_action,
      blocker: item.blocker, sourcePath: item.sourcePath, batchId: item.batchId,
      reconciliationRequired: item.reconciliationRequired, runStatus: item.run_status,
      scoringStatus: item.scoring_status, effectiveRunId: item.current_effective_run_id,
      acceptanceStatus: item.acceptance_status, reviewStatus: item.review_status, dashboardStatus: item.dashboard_sync_status,
      caseVersion: item.case_version, integrityStatus: item.integrity_status,
      historicalAttempts: (item.attempts || []).filter(attempt => attempt.classification === 'historical'),
      category: evaluationCategory(item),
      evidence: evidencePaths([...(item.evidence_paths || []), ...(item.raw_score_ref ? [item.raw_score_ref] : [])])
    }));
    const filter = $('#todo-filter').value;
    const items = [...collaboration, ...evaluations].filter(item => filter === 'all' || item.type === filter);
    const closedEvaluation = data.evaluation.length - data.counts.evaluation;
    $('#todo-summary').textContent = `个人 ${data.counts.personal} · 协作 ${data.counts.collaboration} · 评测实例 ${data.counts.evaluation} · 跨批冲突组 ${data.counts.evaluationConflicts}。`
      + `按“等待验收 / 等待Mac手动操作 / 等待评分 / 等待异常处理”分类；评测实例按来源逐条展示，冲突不会自动选胜者。已归档或排除的 ${closedEvaluation} 个评测项不进入开放待办。`
      + `当前分布：${TODO_CATEGORIES.map(category => `${category} ${[...collaboration, ...evaluations].filter(item => item.category === category).length}`).join(' · ')}。`;
    if (!items.length) list.append(el('p', 'collab-empty', '当前筛选下没有待办。'));
    for (const category of TODO_CATEGORIES) {
      const inCategory = items.filter(item => item.category === category);
      if (!inCategory.length) continue;
      const section = el('section', 'collab-todo-group');
      section.append(el('h3', 'collab-todo-group-head', `${category} · ${inCategory.length}`));
      section.append(el('p', 'field-help', TODO_ACCEPTANCE[category]));
      for (const item of inCategory) {
        const card = el('article', 'collab-task-card');
        card.append(el('strong', '', item.title));
        const kindLabel = item.type === 'evaluation' ? '评测' : item.type === 'personal' ? '个人' : '协作';
        card.append(el('span', 'collab-task-meta', `${kindLabel} · ${item.status} · ${item.owner || '未分配'}`));
        card.append(el('p', '', `处理对象：${item.type === 'evaluation' ? `${item.title}（版本 ${item.caseVersion || '未记录'}）` : `协作任务 ${item.id}`}`));
        card.append(el('p', '', `下一动作：${item.nextAction || '检查来源记录'}`));
        if (item.type === 'evaluation') card.append(el('p', 'field-help', `运行：${item.runStatus || 'unknown'} · 评分：${item.scoringStatus || 'unknown'} · 有效 run：${item.effectiveRunId || '未关联'}`));
        if (item.blocker) card.append(el('p', 'field-help', `阻塞原因（当前）：${item.blocker}`));
        if (item.type === 'evaluation') card.append(el('p', 'field-help', `验收：${item.acceptanceStatus || '未记录'} · 复核 ${item.reviewStatus || '未记录'} · 面板 ${item.dashboardStatus || '未记录'} · 诚信 ${item.integrityStatus || '未记录'}`));
        if (item.historicalAttempts?.length) {
          const history = el('details', 'collab-todo-history');
          history.append(el('summary', '', `历史尝试 ${item.historicalAttempts.length} 条（与当前状态分开）`));
          for (const attempt of item.historicalAttempts) history.append(el('p', 'field-help', `${attempt.run_id} · ${attempt.status}`));
          card.append(history);
        }
        if (item.reconciliationRequired) {
          card.append(el('p', 'collab-notice', `跨批状态冲突，待核对；本条为${sourceRole(item.sourcePath)} · 批次 ${item.batchId || '未记录'} · ${item.sourcePath}`));
          card.append(el('p', 'field-help', CONFLICT_RULING));
        }
        else if (item.sourcePath) card.append(el('p', 'field-help', `批次 ${item.batchId || '未记录'} · ${item.sourcePath}`));
        if (item.evidence?.length) {
          const evidence = el('details', 'collab-todo-history');
          evidence.append(el('summary', '', `证据 ${item.evidence.length} 条`));
          for (const path of item.evidence.slice(0, 12)) evidence.append(el('p', 'field-help', path));
          card.append(evidence);
        }
        section.append(card);
      }
      list.append(section);
    }
    const conflicts = Array.isArray(data.conflicts) ? data.conflicts : [];
    if (conflicts.length) {
      const section = el('section', 'collab-todo-group collab-todo-conflicts');
      section.append(el('h3', 'collab-todo-group-head', `跨批重叠与冲突 · ${conflicts.length} 组`));
      section.append(el('p', 'field-help', '同一题包版本/产品/实例存在多个来源且状态不一致；按来源逐条保留，不自动选胜者。'));
      for (const conflict of conflicts) {
        const card = el('article', 'collab-task-card');
        card.append(el('strong', '', conflict.identity));
        card.append(el('span', 'collab-task-meta', `跨批状态冲突 · 来源 ${conflict.sources?.length ?? 0} 个`));
        card.append(el('p', '', `任务记录：${(conflict.taskIds || []).join('；') || '未记录'}`));
        for (const source of conflict.sources || []) card.append(el('p', 'field-help', `${sourceRole(source)} · ${source}`));
        card.append(el('p', 'field-help', `原因：${conflict.reason || '未记录'}`));
        card.append(el('p', 'collab-notice', CONFLICT_RULING));
        section.append(card);
      }
      list.append(section);
    }
    $('#todo-warnings').textContent = data.warnings?.length ? `有 ${data.warnings.length} 个工作项来源无法读取，请检查路径/JSON；已识别的冲突仍保留。` : '';
  }
  init();
})();
