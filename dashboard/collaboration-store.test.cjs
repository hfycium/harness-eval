const test = require('node:test');
const assert = require('node:assert/strict');
const Store = require('./collaboration-store.js');

function setup(prefix = 'id') {
  const bag = new Map();
  const storage = { getItem: key => bag.has(key) ? bag.get(key) : null, setItem: (key, value) => bag.set(key, value) };
  const locks = { request: async (_name, _options, callback) => callback() };
  let id = 0;
  let time = 0;
  const store = Store.createCollaborationStore({ storage, locks, makeId: () => `${prefix}-${++id}`, now: () => new Date(Date.UTC(2026, 0, 1, 0, 0, time++)).toISOString() });
  return { store, storage };
}
const primary = { role: 'primary', name: '主对话' };
const executor = { role: 'executor', name: '执行对话 A' };
const taskInput = (title, dependencies = []) => ({ title, goal: `完成${title}`, owner: '李同学', inputs: [{ path: 'input.txt' }], outputs: [], deliverables: ['结果摘要'], acceptanceCriteria: ['证据可复核'], dependencies });
const mustReject = async (promise, code) => assert.rejects(promise, error => error.code === code);

test('任务写入、状态迁移、提交和主对话验收形成追加历史', async () => {
  const { store } = setup();
  let snapshot = store.getSnapshot();
  const created = await store.createTask(taskInput('A'), primary, snapshot.revision);
  const id = created.result.id;
  assert.equal(created.snapshot.tasks[0].status, 'draft');
  assert.equal(created.snapshot.events.at(-1).type, 'created');
  snapshot = created.snapshot;
  await mustReject(store.transition(id, 'submitted', primary, snapshot.revision), 'INVALID_TRANSITION');
  snapshot = store.getSnapshot();
  let result = await store.transition(id, 'ready', primary, snapshot.revision);
  snapshot = result.snapshot;
  result = await store.assignTask(id, '李同学', 'thread-123', primary, snapshot.revision);
  snapshot = result.snapshot;
  assert.equal(result.snapshot.tasks[0].status, 'assigned');
  assert.equal(result.snapshot.tasks[0].executorThread, 'thread-123');
  result = await store.transition(id, 'in_progress', executor, snapshot.revision);
  snapshot = result.snapshot;
  await mustReject(store.transition(id, 'submitted', executor, snapshot.revision), 'STRUCTURED_SUBMISSION_REQUIRED');
  snapshot = store.getSnapshot();
  const beforeSubmission = snapshot.events.length;
  result = await store.submitResult(id, { summary: '已完成', outputs: [{ path: 'out.txt', sha256: 'abc' }], changedFiles: ['out.txt'], blockers: [], notes: '待复核' }, executor, snapshot.revision);
  snapshot = result.snapshot;
  assert.equal(result.snapshot.tasks[0].status, 'submitted');
  assert.equal(result.snapshot.events.length, beforeSubmission + 1);
  await mustReject(store.acceptResult(id, '通过', executor, snapshot.revision), 'PRIMARY_ONLY');
  snapshot = store.getSnapshot();
  result = await store.acceptResult(id, '证据核对通过', primary, snapshot.revision);
  assert.equal(result.snapshot.tasks[0].status, 'accepted');
  assert.equal(result.snapshot.events.at(-1).type, 'accepted');
  assert.equal(store.listEvents(id).length, result.snapshot.tasks[0].events.length);
});

test('未验收依赖阻止 ready/assigned，依赖接受后可继续', async () => {
  const { store } = setup();
  let snap = store.getSnapshot();
  let r = await store.createTask(taskInput('前置'), primary, snap.revision); snap = r.snapshot;
  const firstId = r.result.id;
  r = await store.createTask(taskInput('后续', [firstId]), primary, snap.revision); snap = r.snapshot;
  const secondId = r.result.id;
  await mustReject(store.transition(secondId, 'ready', primary, snap.revision), 'DEPENDENCY_BLOCKED');
  snap = store.getSnapshot();
  r = await store.transition(firstId, 'ready', primary, snap.revision); snap = r.snapshot;
  r = await store.assignTask(firstId, '李同学', 'thread-a', primary, snap.revision); snap = r.snapshot;
  r = await store.transition(firstId, 'in_progress', executor, snap.revision); snap = r.snapshot;
  r = await store.submitResult(firstId, { summary: 'done' }, executor, snap.revision); snap = r.snapshot;
  r = await store.acceptResult(firstId, '', primary, snap.revision); snap = r.snapshot;
  r = await store.transition(secondId, 'ready', primary, snap.revision);
  assert.equal(r.snapshot.tasks.find(task => task.id === secondId).status, 'ready');
});

test('循环依赖、未知依赖和非法 schema 被拒绝', async () => {
  const { store } = setup();
  let snap = store.getSnapshot();
  let r = await store.createTask(taskInput('A'), primary, snap.revision); snap = r.snapshot;
  const a = r.result.id;
  r = await store.createTask(taskInput('B', [a]), primary, snap.revision); snap = r.snapshot;
  const b = r.result.id;
  await mustReject(store.updateTask(a, { dependencies: [b] }, primary, snap.revision), 'DEPENDENCY_CYCLE');
  await mustReject(store.createTask(taskInput('C', ['missing']), primary, snap.revision), 'INVALID_DEPENDENCY');
  assert.throws(() => store.previewImport({ schemaVersion: 99, revision: 0, tasks: [], events: [] }), error => error.code === 'INVALID_SCHEMA');
});

test('revision 冲突不覆盖，缺少 Web Locks 时拒绝写入', async () => {
  const { store } = setup();
  const staleRevision = store.getSnapshot().revision;
  const first = await store.createTask(taskInput('A'), primary, staleRevision);
  await mustReject(store.createTask(taskInput('B'), primary, staleRevision), 'REVISION_CONFLICT');
  assert.equal(store.getSnapshot().tasks.length, 1);
  const noLocks = Store.createCollaborationStore({ storage: { getItem: () => null, setItem() {} }, locks: null });
  await mustReject(noLocks.createTask(taskInput('C'), primary, 0), 'LOCK_UNAVAILABLE');
  assert.equal(first.snapshot.revision, 1);
});

test('JSON 导出可校验并合并，重复 ID 不覆盖旧任务', async () => {
  const source = setup('src').store;
  const target = setup('dst').store;
  let sourceSnap = source.getSnapshot();
  const sourceTask = await source.createTask(taskInput('Source'), primary, sourceSnap.revision);
  const bundle = source.exportJSON();
  assert.equal(target.previewImport(bundle).addTasks, 1);
  const imported = await target.importJSON(bundle, primary, target.getSnapshot().revision);
  assert.equal(imported.snapshot.tasks[0].title, 'Source');
  assert.ok(imported.snapshot.tasks[0].events.length >= 2);
  const original = target.getSnapshot();
  const duplicateBundle = JSON.parse(bundle);
  duplicateBundle.tasks[0].title = '不得覆盖';
  const preview = target.previewImport(duplicateBundle);
  assert.deepEqual(preview.taskConflicts, [sourceTask.result.id]);
  const duplicateImport = await target.importJSON(duplicateBundle, primary, original.revision);
  assert.equal(duplicateImport.snapshot.tasks[0].title, 'Source');
  assert.equal(duplicateImport.result.importedTasks, 0);
});

test('交接提示词从任务字段生成且包含主对话验收边界', async () => {
  const { store } = setup();
  const created = await store.createTask(taskInput('验收设计'), primary, 0);
  const prompt = store.buildHandoffPrompt(created.result.id);
  assert.match(prompt, /验收设计/);
  assert.match(prompt, /主对话负责最终验收/);
  assert.match(prompt, /input\.txt/);
});

test('阻塞/恢复/取消均追加事件，不改写之前的历史', async () => {
  const { store } = setup();
  let snap = store.getSnapshot();
  let result = await store.createTask(taskInput('异常流转'), primary, snap.revision); snap = result.snapshot;
  const id = result.result.id;
  const firstEvent = JSON.stringify(snap.events[0]);
  result = await store.transition(id, 'blocked', primary, snap.revision, '等待输入文件'); snap = result.snapshot;
  assert.equal(result.snapshot.tasks[0].status, 'blocked');
  result = await store.transition(id, 'draft', primary, snap.revision); snap = result.snapshot;
  assert.equal(result.snapshot.tasks[0].status, 'draft');
  result = await store.cancelTask(id, '本周不再执行', primary, snap.revision);
  assert.equal(result.snapshot.tasks[0].status, 'canceled');
  assert.equal(JSON.stringify(result.snapshot.events[0]), firstEvent);
  assert.deepEqual(result.snapshot.events.map(event => event.type), ['created', 'blocked', 'status_changed', 'canceled']);
  let next = result.snapshot;
  result = await store.createTask(taskInput('阻塞后取消'), primary, next.revision); next = result.snapshot;
  result = await store.transition(result.result.id, 'blocked', primary, next.revision, '取消验证'); next = result.snapshot;
  result = await store.cancelTask(result.result.id, '确认取消', primary, next.revision);
  assert.equal(result.snapshot.tasks.find(task => task.id === result.snapshot.events.at(-1).taskId).status, 'canceled');
});
