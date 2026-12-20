import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openCollaborationRepository } from './sqlite-repository.mjs';
import { createCollaborationHttpService, resolveDatabasePath } from './local-service.mjs';
import { createMcpProtocolHandler } from './mcp-server.mjs';
import { ExistingThreadDispatcher } from './dispatcher.mjs';
import { EventEmitter } from 'node:events';
import { PassThrough } from 'node:stream';
import { spawnSync } from 'node:child_process';
import { AppServerClient } from './app-server-client.mjs';
import { buildNativeThreadHandoff, validateNativeThreadResult } from './native-thread-contract.mjs';
import { renderTaskDocument, materializeTaskDocument } from './task-documents.mjs';
import { buildTodoProjection } from './todo-projection.mjs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
const require = createRequire(import.meta.url);
const LocalStoreModule = require('../../dashboard/collaboration-store.js');

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-'));
  const repository = openCollaborationRepository(join(dir, 'tasks.sqlite'));
  t.after(() => { repository.close(); rmSync(dir, { recursive: true, force: true }); });
  return repository;
}

function taskDocumentRoot(t) {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-task-docs-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
}

test('task document boundary follows explicit scope instead of defaulting every task to read-only', () => {
  const task = {
    id: 'scope-test', title: 'Scoped implementation', goal: 'Implement the requested scoped fix.',
    allowedScope: ['automation/workflow'], forbiddenScope: ['runs/history'], inputs: [], outputs: []
  };
  const rendered = renderTaskDocument(task, 'result.json', 'F:/repo');
  assert.match(rendered, /本任务不默认只读/);
  assert.match(rendered, /只在明确授权范围内修改/);
  assert.doesNotMatch(rendered, /本任务以只读为准/);
  assert.match(rendered, /若目标或范围明确要求只读/);
});

test('rematerializing a legacy readonly task document creates a current revision without rewriting the archived file', async t => {
  const root = taskDocumentRoot(t);
  mkdirSync(join(root, 'runs', 'collaboration', 'tasks'), { recursive: true });
  const legacyPath = join(root, 'runs', 'collaboration', 'tasks', 'legacy-scope-task.md');
  writeFileSync(legacyPath, '# prior snapshot\n本任务以只读为准\n');
  const task = { id: 'legacy-scope-task', title: 'Scoped task', goal: 'Make the authorized scoped change.', allowedScope: ['automation/collaboration'], forbiddenScope: ['runs/history'] };
  const current = await materializeTaskDocument(task, root);
  assert.notEqual(current.filePath, legacyPath);
  assert.ok(existsSync(legacyPath));
  assert.match(readFileSync(legacyPath, 'utf8'), /本任务以只读为准/);
  assert.match(readFileSync(current.filePath, 'utf8'), /本任务不默认只读/);
  assert.doesNotMatch(readFileSync(current.filePath, 'utf8'), /本任务以只读为准/);
});

test('todo projection keeps overlapping evaluation batches separate and flags divergent states', async t => {
  const root = mkdtempSync(join(tmpdir(), 'harness-todos-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const review = join(root, 'runs', 'review', 'batch-a');
  const reviewB = join(root, 'runs', 'review', 'batch-b');
  mkdirSync(review, { recursive: true }); mkdirSync(reviewB, { recursive: true });
  const base = { schema_version: '1.0.0', case_id: 'case-1', case_version: 'v1', product_id: 'codex', instance_id: 'candidate-01', owner: 'Owner', current_stage: 'execution', next_action: 'check', blocker: null, resolution_attempts: [], evidence_paths: [], source_records: [], package_status: 'prepared', admission_status: 'admitted', run_authorized: false, run_status: 'not_run', artifact_status: 'awaiting', failure_class: null, scorer_calibrated: false, scoring_status: 'not_scored', integrity_status: 'not_verified', attribution_status: 'not_started', review_status: 'pending', dashboard_sync_status: 'pending', acceptance_status: 'not_submitted', report_adjustment_status: 'not_applicable', task_ambiguous: false, score_conflict: false, cheating_confirmed: false, current_effective_run_id: null, attempts: [], requires_user_action: false };
  writeFileSync(join(review, 'work-items.json'), JSON.stringify({ batch_id: 'batch-a', work_items: [{ ...base, task_id: 'a' }] }));
  writeFileSync(join(reviewB, 'work-items.json'), JSON.stringify({ batch_id: 'batch-b', work_items: [{ ...base, task_id: 'b', run_status: 'completed', current_stage: 'review' }] }));
  const projection = await buildTodoProjection({ revision: 7, tasks: [] }, root);
  assert.equal(projection.evaluation.length, 2);
  assert.equal(projection.conflicts.length, 1);
  assert.ok(projection.evaluation.every(item => item.reconciliationRequired));
  assert.deepEqual(new Set(projection.evaluation.map(item => item.batchId)), new Set(['batch-a', 'batch-b']));
});

test('todo projection excludes accepted and explicitly excluded evaluation work items', async t => {
  const root = mkdtempSync(join(tmpdir(), 'harness-todos-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const review = join(root, 'runs', 'review', 'batch'); mkdirSync(review, { recursive: true });
  const base = { schema_version: '1.0.0', case_id: 'case', case_version: 'v1', product_id: 'codex', instance_id: null, owner: 'Owner', current_stage: 'complete', next_action: 'none', blocker: null, resolution_attempts: [], evidence_paths: [], source_records: [], package_status: 'prepared', admission_status: 'excluded', run_authorized: false, run_status: 'not_run', artifact_status: 'not_expected', failure_class: null, scorer_calibrated: false, scoring_status: 'not_applicable', integrity_status: 'not_verified', attribution_status: 'not_applicable', review_status: 'not_required', dashboard_sync_status: 'not_applicable', acceptance_status: 'accepted', report_adjustment_status: 'not_applicable', task_ambiguous: false, score_conflict: false, cheating_confirmed: false, current_effective_run_id: null, attempts: [], requires_user_action: false };
  writeFileSync(join(review, 'work-items.json'), JSON.stringify({ work_items: [{ ...base, task_id: 'done' }] }));
  const projection = await buildTodoProjection({ revision: 0, tasks: [] }, root);
  assert.equal(projection.counts.evaluation, 0);
});

const primary = { role: 'primary', name: 'test' };

async function readyAssignedTask(repository) {
  const created = await repository.createTask({ title: 'Synthetic task', goal: 'Only test with synthetic values', owner: 'Codex test', inputs: [], outputs: [], deliverables: ['test output'], acceptanceCriteria: ['summary exists'], dependencies: [] }, primary, repository.getSnapshot().revision);
  await repository.transition(created.result.id, 'ready', primary, created.snapshot.revision);
  const assigned = await repository.assignTask(created.result.id, 'Codex test', primary, repository.getSnapshot().revision);
  const bound = await repository.bindExistingThread(created.result.id, 'synthetic-thread-1', 'mock-profile', primary, assigned.snapshot.revision);
  return { taskId: created.result.id, revision: bound.snapshot.revision };
}

test('SQLite persists projections and immutable events across reopen and rejects stale revisions', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-reopen-'));
  const path = join(dir, 'tasks.sqlite');
  t.after(async () => { repository.close(); await delay(50); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  let repository = openCollaborationRepository(path);
  const created = await repository.createTask({ title: 'Persisted', goal: 'Synthetic persistence', owner: 'Owner', inputs: [], outputs: [], deliverables: [], acceptanceCriteria: [], dependencies: [] }, primary, 0);
  const eventBefore = repository.listEvents(created.result.id)[0];
  await assert.rejects(repository.updateTask(created.result.id, { title: 'stale' }, primary, 0), { code: 'REVISION_CONFLICT' });
  assert.equal(repository.listEvents(created.result.id).length, 1);
  repository.close();
  repository = openCollaborationRepository(path);
  t.after(() => {});
  assert.equal(repository.getSnapshot().tasks[0].title, 'Persisted');
  assert.deepEqual(repository.listEvents(created.result.id)[0], eventBefore);
  assert.equal(repository.getSnapshot().revision, 1);
});

test('HTTP API requires same-origin session, serves only collaboration assets, and enforces revision', async t => {
  const repository = fixture(t);
  const http = await createCollaborationHttpService({ repository, taskDocumentRoot: taskDocumentRoot(t), port: 0, host: '127.0.0.1' });
  t.after(() => http.close());
  const origin = http.origin;
  const health = await fetch(`${origin}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).storage, 'sqlite');
  const page = await fetch(`${origin}/collaboration.html`);
  const pageText = await page.text();
  assert.equal(page.status, 200);
  assert.match(pageText, /api-mode\.js/);
  const deniedSession = await fetch(`${origin}/api/session`, { method: 'POST', headers: { origin: 'http://evil.example', 'content-type': 'application/json' }, body: '{}' });
  assert.equal(deniedSession.status, 403);
  const session = await fetch(`${origin}/api/session`, { method: 'POST', headers: { origin, 'content-type': 'application/json' }, body: '{}' });
  assert.equal(session.status, 204);
  const cookie = session.headers.get('set-cookie').split(';')[0];
  const noCookie = await fetch(`${origin}/api/state`);
  assert.equal(noCookie.status, 401);
  const noCookieTodos = await fetch(`${origin}/api/todos`);
  assert.equal(noCookieTodos.status, 401);
  const state = await fetch(`${origin}/api/state`, { headers: { cookie } });
  assert.equal(state.status, 200);
  const todos = await fetch(`${origin}/api/todos`, { headers: { cookie } });
  assert.equal(todos.status, 200);
  assert.equal((await todos.json()).todos.sourceRevision, 0);
  const created = await fetch(`${origin}/api/command`, { method: 'POST', headers: { cookie, origin, 'content-type': 'application/json' }, body: JSON.stringify({ command: 'createTask', expectedRevision: 0, args: { task: { title: 'HTTP task', goal: 'synthetic', owner: 'Codex', inputs: [], outputs: [], deliverables: [], acceptanceCriteria: [], dependencies: [] } } }) });
  assert.equal(created.status, 200);
  const createdJson = await created.json();
  assert.equal(createdJson.snapshot.revision, 1);
  const ready = await fetch(`${origin}/api/command`, { method: 'POST', headers: { cookie, origin, 'content-type': 'application/json' }, body: JSON.stringify({ command: 'transition', expectedRevision: 1, args: { taskId: createdJson.result.id, status: 'ready' } }) });
  assert.equal(ready.status, 200);
  const readyJson = await ready.json();
  const unconfirmedBinding = await fetch(`${origin}/api/thread-binding`, { method: 'POST', headers: { cookie, origin, 'content-type': 'application/json' }, body: JSON.stringify({ taskId: createdJson.result.id, threadId: 'existing-thread', expectedRevision: readyJson.snapshot.revision }) });
  assert.equal(unconfirmedBinding.status, 400);
  assert.equal((await unconfirmedBinding.json()).error.code, 'THREAD_CONFIRMATION_REQUIRED');
  const bindingResponse = await fetch(`${origin}/api/thread-binding`, { method: 'POST', headers: { cookie, origin, 'content-type': 'application/json' }, body: JSON.stringify({ taskId: createdJson.result.id, threadId: 'existing-thread', profileLabel: 'current Codex profile', confirmation: 'CONFIRM_EXISTING_THREAD', expectedRevision: readyJson.snapshot.revision }) });
  assert.equal(bindingResponse.status, 200);
  const bindingJson = await bindingResponse.json();
  assert.equal(bindingJson.result.binding.threadId, 'existing-thread');
  assert.equal(bindingJson.result.binding.state, 'selected_unverified');
  assert.equal(bindingJson.snapshot.tasks[0].executorThread, 'existing-thread');
  const invalidMutation = await fetch(`${origin}/api/command`, { method: 'POST', headers: { cookie, origin: 'http://evil.example', 'content-type': 'application/json' }, body: '{}' });
  assert.equal(invalidMutation.status, 403);
  const forbiddenFile = await fetch(`${origin}/runs/review/private.md`, { headers: { cookie } });
  assert.equal(forbiddenFile.status, 404);
  const threadEnumeration = await fetch(`${origin}/api/threads`, { headers: { cookie } });
  assert.equal(threadEnumeration.status, 405);
});

test('static 8000 origin gets credentialed CORS access to shared SQLite without opening it to arbitrary origins', async t => {
  const repository = fixture(t);
  const staticOrigin = 'http://localhost:8000';
  const http = await createCollaborationHttpService({ repository, taskDocumentRoot: taskDocumentRoot(t), port: 0, host: '127.0.0.1' });
  t.after(() => http.close());
  const localServiceOrigin = http.origin.replace('127.0.0.1', 'localhost');
  const preflight = await fetch(`${localServiceOrigin}/api/session`, { method: 'OPTIONS', headers: { origin: staticOrigin, 'access-control-request-method': 'POST', 'access-control-request-headers': 'content-type' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), staticOrigin);
  assert.equal(preflight.headers.get('access-control-allow-credentials'), 'true');
  const session = await fetch(`${localServiceOrigin}/api/session`, { method: 'POST', headers: { origin: staticOrigin, 'content-type': 'application/json' }, body: '{}' });
  assert.equal(session.status, 204);
  const cookie = session.headers.get('set-cookie').split(';')[0];
  const created = await fetch(`${localServiceOrigin}/api/command`, { method: 'POST', headers: { cookie, origin: staticOrigin, 'content-type': 'application/json' }, body: JSON.stringify({ command: 'createTask', expectedRevision: 0, args: { task: { title: 'Cross-origin shared task', goal: 'synthetic browser-origin verification', owner: '', inputs: [], outputs: [], deliverables: [], acceptanceCriteria: [], dependencies: [] } } }) });
  assert.equal(created.status, 200);
  assert.equal(created.headers.get('access-control-allow-origin'), staticOrigin);
  const state = await fetch(`${localServiceOrigin}/api/state`, { headers: { cookie, origin: staticOrigin } });
  assert.equal((await state.json()).snapshot.tasks[0].title, 'Cross-origin shared task');
  const sameSiteAliasHealth = await fetch(`${localServiceOrigin}/api/health`);
  assert.equal(sameSiteAliasHealth.status, 200);
  const denied = await fetch(`${localServiceOrigin}/api/session`, { method: 'POST', headers: { origin: 'http://evil.example', 'content-type': 'application/json' }, body: '{}' });
  assert.equal(denied.status, 403);
});

test('configured database paths inside the repository are rejected', async t => {
  const previous = process.env.COLLAB_DB_PATH;
  const previousAllow = process.env.COLLAB_ALLOW_REPO_DB;
  t.after(() => {
    if (previous === undefined) delete process.env.COLLAB_DB_PATH; else process.env.COLLAB_DB_PATH = previous;
    if (previousAllow === undefined) delete process.env.COLLAB_ALLOW_REPO_DB; else process.env.COLLAB_ALLOW_REPO_DB = previousAllow;
  });
  process.env.COLLAB_DB_PATH = join(process.cwd(), 'dashboard', 'index.html');
  delete process.env.COLLAB_ALLOW_REPO_DB;
  await assert.rejects(resolveDatabasePath(), /must be outside the repository/);
});

test('dashboard API storage adapter uses the SQLite service and preserves the M1 store contract', async t => {
  const repository = fixture(t);
  const http = await createCollaborationHttpService({ repository, taskDocumentRoot: taskDocumentRoot(t), port: 0, host: '127.0.0.1' });
  t.after(() => http.close());
  let cookie = '';
  const context = {
    window: { HarnessCollaborationStore: LocalStoreModule, HARNESS_COLLAB_API_ORIGIN: http.origin },
    URL,
    location: { origin: http.origin, port: new URL(http.origin).port, protocol: 'http:', hostname: '127.0.0.1' },
    fetch: async (url, init = {}) => {
      const headers = new Headers(init.headers || {});
      headers.set('origin', http.origin);
      if (cookie) headers.set('cookie', cookie);
      const response = await fetch(new URL(url, http.origin), { ...init, headers });
      const setCookie = response.headers.get('set-cookie');
      if (setCookie) cookie = setCookie.split(';')[0];
      return response;
    }
  };
  vm.runInNewContext(readFileSync(new URL('../../dashboard/collaboration-api-store.js', import.meta.url), 'utf8'), context);
  const store = await context.window.HarnessCollaborationApiStore.connect();
  const created = await store.createTask({ title: 'Adapter task', goal: 'Exercise browser adapter over local HTTP', owner: 'Synthetic', inputs: [], outputs: [], deliverables: [], acceptanceCriteria: [], dependencies: [] }, primary, 0);
  assert.equal(created.snapshot.revision, 1);
  assert.equal(store.getSnapshot().tasks[0].title, 'Adapter task');
  const handoff = await store.buildHandoffPrompt(created.result.id);
  assert.match(handoff.prompt, new RegExp(created.result.id));
  assert.match(readFileSync(handoff.taskFilePath, 'utf8'), /Exercise browser adapter/);
  const ready = await store.transition(created.result.id, 'ready', primary, created.snapshot.revision);
  const bound = await store.bindExistingThread(created.result.id, 'adapter-thread-1', 'current-local-profile', 'CONFIRM_EXISTING_THREAD', ready.snapshot.revision);
  assert.equal(bound.result.binding.threadId, 'adapter-thread-1');
  assert.equal(store.getSnapshot().tasks[0].executorThread, 'adapter-thread-1');
  assert.equal(JSON.parse(store.exportJSON()).tasks[0].id, created.result.id);
});

test('MCP exposes collaboration tools over the shared validated repository', async t => {
  const repository = fixture(t);
  const handle = createMcpProtocolHandler({ repository, taskDocumentRoot: taskDocumentRoot(t) });
  const init = await handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2024-11-05' } });
  assert.equal(init.result.serverInfo.name, 'harness-collaboration');
  const listed = await handle({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} });
  const names = listed.result.tools.map(tool => tool.name);
  assert.ok(names.includes('collab_bind_existing_thread'));
  assert.ok(!names.includes('collab_dispatch_existing_thread'));
  assert.ok(names.includes('collab_build_native_handoff'));
  assert.ok(names.includes('collab_prepare_native_dispatch'));
  assert.ok(names.includes('collab_enqueue_thread_task'));
  assert.ok(names.includes('collab_list_thread_queue'));
  assert.ok(names.includes('collab_prepare_next_queued_native_dispatch'));
  assert.ok(names.includes('collab_cancel_unknown_native_dispatch'));
  assert.ok(names.includes('collab_complete_native_dispatch'));
  assert.ok(names.includes('collab_mark_native_dispatch_unknown'));
  assert.ok(names.includes('collab_reconcile_returned_dispatch'));
  assert.ok(names.includes('collab_validate_native_result'));
  assert.ok(!names.some(name => /create.*thread/i.test(name)));
  const legacy = await handle({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'collab_dispatch_existing_thread', arguments: { taskId: 'not-used', threadId: 'not-used', idempotencyKey: 'legacy' } } });
  assert.equal(legacy.result.isError, true);
  assert.match(legacy.result.content[0].text, /NATIVE_HOST_REQUIRED/);
  const { taskId } = await readyAssignedTask(repository);
  const built = await handle({ jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'collab_build_native_handoff', arguments: { taskId } } });
  const builtValue = JSON.parse(built.result.content[0].text);
  assert.match(builtValue.prompt, new RegExp(taskId));
  assert.ok(builtValue.byteLength <= 1000);
  assert.match(builtValue.taskFilePath, /runs[\\/]collaboration[\\/]tasks/);
  assert.ok(builtValue.taskDocumentSha256);
  const taskDocument = readFileSync(builtValue.taskFilePath, 'utf8');
  assert.match(taskDocument, /Only test with synthetic values/);
  assert.match(taskDocument, /字符串数组/);
  const validated = await handle({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'collab_validate_native_result', arguments: { expectedTaskId: taskId, result: { task_id: taskId, execution_status: 'completed', completed: 'read only', modified_files: [], validation_results: ['pass'], evidence_paths: [], remaining_blockers: [], suggested_next_step: 'accept' } } } });
  assert.equal(JSON.parse(validated.result.content[0].text).execution_status, 'completed');
  const blockedBind = await handle({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'collab_bind_existing_thread', arguments: { taskId: 'none', threadId: 'secret-id', confirmation: 'wrong', revision: 0 } } });
  assert.equal(blockedBind.result.isError, true);
  assert.match(blockedBind.result.content[0].text, /THREAD_CONFIRMATION_REQUIRED/);
});

test('native existing-thread handoff carries a file pointer and stays bounded independently of full task length', () => {
  const task = { id: 'task-synthetic-1', title: 'Read-only synthetic check', goal: 'Read a synthetic note and summarize its title. '.repeat(100), inputs: [{ label: 'fixture.txt' }], outputs: [], acceptanceCriteria: ['Name the title'] };
  const built = buildNativeThreadHandoff({ task, taskFilePath: 'F:/repo/runs/collaboration/tasks/task-synthetic-1.md', resultFilePath: 'F:/repo/runs/collaboration/results/task-synthetic-1.json' });
  assert.ok(built.byteLength <= 1000);
  for (const field of ['task_id:', '任务入口:', '目标:', '结果文件:']) assert.ok(built.prompt.includes(field));
  assert.ok(!built.prompt.includes(task.goal));
  assert.throws(() => buildNativeThreadHandoff({ task: { ...task, title: 'x'.repeat(1200) }, taskFilePath: 'F:/repo/task.md', resultFilePath: 'F:/repo/result.json' }), { code: 'NATIVE_PROMPT_TOO_LARGE' });
  const result = validateNativeThreadResult({ task_id: task.id, execution_status: 'completed', completed: 'Read only.', modified_files: [], validation_results: ['Checked fixture title'], evidence_paths: ['fixture.txt'], remaining_blockers: [], suggested_next_step: 'Review' }, task.id);
  assert.equal(result.task_id, task.id);
  assert.throws(() => validateNativeThreadResult({ task_id: 'other', execution_status: 'completed', completed: '', modified_files: [], validation_results: [], evidence_paths: [], remaining_blockers: [], suggested_next_step: '' }, task.id), /task_id mismatch/);
  assert.throws(() => validateNativeThreadResult({ task_id: task.id, execution_status: 'completed' }, task.id), /must be strings/);
});

test('native MCP dispatch claims once, rejects busy/duplicate sends, and submits for primary acceptance', async t => {
  const repository = fixture(t);
  const handle = createMcpProtocolHandler({ repository, taskDocumentRoot: taskDocumentRoot(t) });
  const { taskId } = await readyAssignedTask(repository);
  const call = async (name, args, id) => handle({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const base = { taskId, threadId: 'synthetic-thread-1', idempotencyKey: 'native-idem-1', observedState: 'idle', observedAt: new Date().toISOString() };
  const prepared = await call('collab_prepare_native_dispatch', base, 20);
  const first = JSON.parse(prepared.result.content[0].text);
  assert.equal(first.sendAllowed, true);
  assert.equal(first.state, 'dispatching');
  assert.match(first.prompt, new RegExp(taskId));
  assert.equal(repository.getTask(taskId).status, 'in_progress');
  const pendingBusy = await readyAssignedTask(repository);
  const blockedThread = await call('collab_prepare_native_dispatch', { taskId: pendingBusy.taskId, threadId: base.threadId, idempotencyKey: 'native-idem-other-busy', observedState: 'active', observedAt: new Date().toISOString() }, 211);
  assert.equal(blockedThread.result.isError, true);
  assert.equal(repository.getTask(pendingBusy.taskId).status, 'blocked');
  assert.equal(repository.listDispatches(pendingBusy.taskId).length, 0);
  const duplicate = await call('collab_prepare_native_dispatch', { ...base, observedState: 'unknown', observedAt: 'stale' }, 21);
  const repeated = JSON.parse(duplicate.result.content[0].text);
  assert.equal(repeated.sendAllowed, false);
  assert.equal(repeated.dispatchId, first.dispatchId);
  assert.equal('prompt' in repeated, false);
  const beforeBusy = repository.listDispatches(taskId).length;
  const busy = await call('collab_prepare_native_dispatch', { ...base, idempotencyKey: 'native-idem-busy', observedState: 'active' }, 22);
  assert.equal(busy.result.isError, true);
  assert.match(busy.result.content[0].text, /THREAD_BUSY_OR_UNKNOWN/);
  assert.equal(repository.listDispatches(taskId).length, beforeBusy);
  const stale = await call('collab_prepare_native_dispatch', { ...base, idempotencyKey: 'native-idem-stale', observedAt: new Date(Date.now() - 180000).toISOString() }, 221);
  assert.equal(stale.result.isError, true);
  assert.match(stale.result.content[0].text, /THREAD_OBSERVATION_STALE/);
  assert.equal(repository.listDispatches(taskId).length, beforeBusy);
  const result = { task_id: taskId, execution_status: 'completed', completed: 'Synthetic read-only check', modified_files: [], validation_results: ['red=alpha'], evidence_paths: ['synthetic-message'], remaining_blockers: [], suggested_next_step: 'primary review' };
  const completionArgs = { taskId, threadId: base.threadId, dispatchId: first.dispatchId, turnId: 'synthetic-turn-1', responseMessageId: 'synthetic-message-1', result };
  const completed = await call('collab_complete_native_dispatch', completionArgs, 23);
  const completedValue = JSON.parse(completed.result.content[0].text);
  assert.equal(completedValue.task.status, 'submitted');
  assert.equal(completedValue.requiresPrimaryAcceptance, true);
  assert.equal(completedValue.dispatch.turnId, 'synthetic-turn-1');
  assert.equal(repository.getTask(taskId).status, 'submitted');
  const revision = repository.getSnapshot().revision;
  await call('collab_complete_native_dispatch', completionArgs, 24);
  assert.equal(repository.getSnapshot().revision, revision, 'duplicate completion must not append another submission');
  const mismatch = await call('collab_complete_native_dispatch', { ...completionArgs, threadId: 'wrong-thread' }, 25);
  assert.equal(mismatch.result.isError, true);
  assert.equal(repository.getTask(taskId).status, 'submitted');
  const accepted = await call('collab_accept_result', { taskId, note: 'Verified synthetic result', revision: repository.getSnapshot().revision }, 251);
  assert.equal(JSON.parse(accepted.result.content[0].text).snapshot.tasks[0].status, 'accepted');
  assert.equal(repository.getDispatch(first.dispatchId).state, 'completed');
  assert.equal(repository.listDispatchEvents(taskId).at(-1).type, 'primary_accepted');
  const second = await readyAssignedTask(repository);
  const unknownBase = { ...base, taskId: second.taskId, idempotencyKey: 'native-idem-unknown' };
  const unknownPrepared = await call('collab_prepare_native_dispatch', unknownBase, 26);
  const unknownAttempt = JSON.parse(unknownPrepared.result.content[0].text);
  assert.equal(unknownAttempt.sendAllowed, true);
  const marked = await call('collab_mark_native_dispatch_unknown', { taskId: second.taskId, dispatchId: unknownAttempt.dispatchId, reason: 'Synthetic transport status unknown' }, 27);
  assert.equal(JSON.parse(marked.result.content[0].text).state, 'unknown');
  const noRetry = await call('collab_prepare_native_dispatch', unknownBase, 28);
  assert.equal(JSON.parse(noRetry.result.content[0].text).sendAllowed, false);
  assert.equal('prompt' in JSON.parse(noRetry.result.content[0].text), false);
});

test('one Thread serializes unrelated tasks and a returned task resumes with a fresh linked dispatch', async t => {
  const repository = fixture(t);
  const handle = createMcpProtocolHandler({ repository, taskDocumentRoot: taskDocumentRoot(t) });
  const call = async (name, args, id) => handle({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const first = await readyAssignedTask(repository);
  const unrelated = await readyAssignedTask(repository);
  const threadId = 'synthetic-thread-1';
  const prep = async (taskId, idempotencyKey, id, observedState = 'idle') => call('collab_prepare_native_dispatch', { taskId, threadId, idempotencyKey, observedState, observedAt: new Date().toISOString() }, id);
  const prepared = JSON.parse((await prep(first.taskId, 'first-dispatch', 1)).result.content[0].text);
  const result1 = { task_id: first.taskId, execution_status: 'completed', completed: 'first submission', modified_files: [], validation_results: ['first verified'], evidence_paths: [], remaining_blockers: [], suggested_next_step: 'review' };
  const completion1 = { taskId: first.taskId, threadId, dispatchId: prepared.dispatchId, turnId: 'turn-first', responseMessageId: 'message-first', result: result1 };
  const submitted1 = JSON.parse((await call('collab_complete_native_dispatch', completion1, 2)).result.content[0].text);
  assert.equal(submitted1.task.status, 'submitted');

  const blocked = await prep(unrelated.taskId, 'unrelated-dispatch', 3);
  assert.equal(blocked.result.isError, true);
  assert.match(blocked.result.content[0].text, /THREAD_TASK_PENDING/);
  assert.equal(repository.getTask(unrelated.taskId).status, 'blocked');
  assert.match(repository.getTask(unrelated.taskId).blockedReason, new RegExp(first.taskId));
  assert.equal(repository.listDispatches(unrelated.taskId).length, 0);

  const mustAcceptOrReturn = await prep(first.taskId, 'premature-repeat', 4);
  assert.equal(mustAcceptOrReturn.result.isError, true);
  assert.equal(repository.getTask(first.taskId).status, 'submitted');
  await repository.requestChanges(first.taskId, '补充一项合成检查', primary, repository.getSnapshot().revision);
  assert.equal(repository.getDispatch(prepared.dispatchId).state, 'completed');
  assert.equal(repository.listDispatchEvents(first.taskId).at(-1).type, 'primary_requested_changes');

  await repository.transition(unrelated.taskId, 'assigned', primary, repository.getSnapshot().revision);
  const stillBlocked = await prep(unrelated.taskId, 'unrelated-after-return', 5);
  assert.equal(stillBlocked.result.isError, true);
  assert.match(stillBlocked.result.content[0].text, /changes_requested/);

  await repository.transition(first.taskId, 'in_progress', primary, repository.getSnapshot().revision);
  const busyResume = await prep(first.taskId, 'returned-resume-busy', 51, 'active');
  assert.equal(busyResume.result.isError, true);
  assert.match(busyResume.result.content[0].text, /THREAD_BUSY_OR_UNKNOWN/);
  assert.equal(repository.getTask(first.taskId).status, 'blocked');
  await repository.transition(first.taskId, 'in_progress', primary, repository.getSnapshot().revision);
  const continued = JSON.parse((await prep(first.taskId, 'continued-dispatch', 6)).result.content[0].text);
  const continuedDispatch = repository.getDispatch(continued.dispatchId);
  assert.equal(continuedDispatch.continuationOfDispatchId, prepared.dispatchId);
  assert.notEqual(continued.dispatchId, prepared.dispatchId);
  const continuationDoc = readFileSync(continued.taskFilePath, 'utf8');
  assert.match(continuationDoc, /主对话退回意见：补充一项合成检查/);
  assert.match(continuationDoc, new RegExp(`续办来源 dispatch：${prepared.dispatchId}`));
  const result2 = { task_id: first.taskId, execution_status: 'completed', completed: 'revised submission', modified_files: [], validation_results: ['second verified'], evidence_paths: [], remaining_blockers: [], suggested_next_step: 'review again' };
  const completion2 = { taskId: first.taskId, threadId, dispatchId: continued.dispatchId, turnId: 'turn-revision', responseMessageId: 'message-revision', result: result2 };
  const submitted2 = JSON.parse((await call('collab_complete_native_dispatch', completion2, 7)).result.content[0].text);
  assert.equal(submitted2.task.status, 'submitted');
  assert.equal(submitted2.dispatch.turnId, 'turn-revision');
  assert.equal(submitted2.continuationOfDispatchId, prepared.dispatchId);
  const submittedHistory = repository.listEvents(first.taskId).filter(event => event.type === 'submitted');
  assert.equal(submittedHistory.length, 2);
  assert.equal(submittedHistory[0].changes.submission.summary, 'first submission');
  assert.equal(submittedHistory[1].changes.submission.summary, 'revised submission');

  const staleCompletion = await call('collab_complete_native_dispatch', { ...completion2, turnId: 'turn-first', responseMessageId: 'stale-message' }, 8);
  assert.equal(staleCompletion.result.isError, true);
  assert.match(staleCompletion.result.content[0].text, /TURN_ID_CONFLICT/);
  assert.equal(repository.getTask(first.taskId).submission.summary, 'revised submission');
  assert.ok(repository.listDispatchEvents(first.taskId).some(event => event.type === 'completion_rejected'));
  await repository.acceptResult(first.taskId, '已核验续办结果', primary, repository.getSnapshot().revision);
  assert.equal(repository.getDispatch(continued.dispatchId).state, 'completed');
});

test('legacy result-pending dispatch reconciliation requires and records the exact primary return linkage', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-reconcile-'));
  const databasePath = join(dir, 'tasks.sqlite');
  const repository = openCollaborationRepository(databasePath);
  t.after(async () => { repository.close(); await delay(30); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const { taskId } = await readyAssignedTask(repository);
  const threadId = 'synthetic-thread-1';
  const dispatch = await repository.createDispatch(taskId, { idempotencyKey: 'legacy-pending', promptHash: 'f'.repeat(64) });
  await repository.transition(taskId, 'in_progress', primary, repository.getSnapshot().revision);
  await repository.updateDispatch(dispatch.dispatchId, { state: 'dispatching' });
  await repository.updateDispatch(dispatch.dispatchId, { state: 'running', turnId: 'turn-legacy' });
  const pendingResult = { task_id: taskId, thread_id: threadId, turn_id: 'turn-legacy', dispatch_id: dispatch.dispatchId, response_message_id: 'message-legacy', native_result: { completed: 'legacy result' } };
  await repository.updateDispatch(dispatch.dispatchId, { state: 'result_pending_review', turnId: 'turn-legacy', result: pendingResult });
  await repository.submitResult(taskId, {
    summary: 'legacy submitted result', outputs: [], changedFiles: [], blockers: [],
    notes: JSON.stringify({ task_id: taskId, dispatch_id: dispatch.dispatchId, thread_id: threadId, turn_id: 'turn-legacy', response_message_id: 'message-legacy' })
  }, { role: 'executor', name: 'synthetic' }, repository.getSnapshot().revision);
  const returned = await repository.requestChanges(taskId, 'synthetic primary return', primary, repository.getSnapshot().revision);
  const returnedEventId = repository.listEvents(taskId).at(-1).id;

  // Recreate the legacy defect: task return is recorded, while its dispatch stayed pending review.
  const legacyWriter = new DatabaseSync(databasePath);
  legacyWriter.prepare("UPDATE dispatches SET state='result_pending_review' WHERE dispatch_id=?").run(dispatch.dispatchId);
  legacyWriter.prepare("DELETE FROM dispatch_events WHERE dispatch_id=? AND type='primary_requested_changes'").run(dispatch.dispatchId);
  legacyWriter.close();

  const handle = createMcpProtocolHandler({ repository });
  const args = { taskId, dispatchId: dispatch.dispatchId, returnedEventId };
  const reconcileResponse = await handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'collab_reconcile_returned_dispatch', arguments: args } });
  const reconciled = JSON.parse(reconcileResponse.result.content[0].text);
  assert.equal(reconciled.dispatch.state, 'completed');
  assert.equal(repository.getTask(taskId).status, 'changes_requested');
  assert.equal(repository.listEvents(taskId).at(-1).id, returnedEventId);
  assert.deepEqual(reconciled.auditEvent.details, {
    from: 'result_pending_review', to: 'completed', disposition: 'returned', returnedEventId,
    submittedEventId: repository.listEvents(taskId).find(event => event.type === 'submitted').id,
    responseMessageId: 'message-legacy', turnId: 'turn-legacy', threadId,
    reason: 'synthetic primary return'
  });
  const replayResponse = await handle({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'collab_reconcile_returned_dispatch', arguments: args } });
  const replay = JSON.parse(replayResponse.result.content[0].text);
  assert.equal(replay.idempotent, true);
  assert.equal(repository.listDispatchEvents(taskId).filter(event => event.type === 'primary_return_reconciled').length, 1);
  const badResponse = await handle({ jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'collab_reconcile_returned_dispatch', arguments: { ...args, returnedEventId: 'not-a-return-event' } } });
  assert.equal(badResponse.result.isError, true);
  assert.match(badResponse.result.content[0].text, /DISPATCH_NOT_RECONCILABLE/);
  assert.equal(returned.result.status, 'changes_requested');
});

test('unknown same-Thread dispatch stays blocked until idle-confirmed cancellation', async t => {
  const repository = fixture(t);
  const handle = createMcpProtocolHandler({ repository, taskDocumentRoot: taskDocumentRoot(t) });
  const call = async (name, args, id) => handle({ jsonrpc: '2.0', id, method: 'tools/call', params: { name, arguments: args } });
  const original = await readyAssignedTask(repository);
  const candidate = await readyAssignedTask(repository);
  const prepared = JSON.parse((await call('collab_prepare_native_dispatch', { taskId: original.taskId, threadId: 'synthetic-thread-1', idempotencyKey: 'unknown-origin', observedState: 'idle', observedAt: new Date().toISOString() }, 1)).result.content[0].text);
  const marked = await call('collab_mark_native_dispatch_unknown', { taskId: original.taskId, dispatchId: prepared.dispatchId, reason: 'synthetic transport interrupted' }, 2);
  assert.equal(JSON.parse(marked.result.content[0].text).state, 'unknown');
  assert.equal(repository.getTask(original.taskId).status, 'blocked');
  const blocked = await call('collab_prepare_native_dispatch', { taskId: candidate.taskId, threadId: 'synthetic-thread-1', idempotencyKey: 'must-wait', observedState: 'idle', observedAt: new Date().toISOString() }, 3);
  assert.equal(blocked.result.isError, true);
  assert.match(blocked.result.content[0].text, /THREAD_TASK_PENDING/);
  assert.equal(repository.getDispatch(prepared.dispatchId).state, 'unknown');

  const wrongThreadCancel = await call('collab_cancel_unknown_native_dispatch', { dispatchId: prepared.dispatchId, threadId: 'other-thread', observedState: 'idle', observedAt: new Date().toISOString(), confirmation: 'CONFIRM_THREAD_IDLE_AND_CANCEL', reason: 'synthetic cancellation' }, 4);
  assert.equal(wrongThreadCancel.result.isError, true);
  assert.match(wrongThreadCancel.result.content[0].text, /THREAD_BINDING_MISMATCH/);
  const staleCancel = await call('collab_cancel_unknown_native_dispatch', { dispatchId: prepared.dispatchId, threadId: 'synthetic-thread-1', observedState: 'idle', observedAt: new Date(Date.now() - 180000).toISOString(), confirmation: 'CONFIRM_THREAD_IDLE_AND_CANCEL', reason: 'synthetic cancellation' }, 41);
  assert.equal(staleCancel.result.isError, true);
  assert.match(staleCancel.result.content[0].text, /THREAD_OBSERVATION_STALE/);
  assert.ok(repository.listDispatchEvents(original.taskId).some(event => event.type === 'cancellation_rejected'));
  assert.equal(repository.getDispatch(prepared.dispatchId).state, 'unknown');

  const canceled = await call('collab_cancel_unknown_native_dispatch', { dispatchId: prepared.dispatchId, threadId: 'synthetic-thread-1', observedState: 'idle', observedAt: new Date().toISOString(), confirmation: 'CONFIRM_THREAD_IDLE_AND_CANCEL', reason: 'User verified the original turn is no longer active.' }, 5);
  const canceledValue = JSON.parse(canceled.result.content[0].text);
  assert.equal(canceledValue.state, 'failed');
  assert.ok(canceledValue.events.some(event => event.type === 'authorized_cancellation'));
  await repository.transition(candidate.taskId, 'assigned', primary, repository.getSnapshot().revision);
  const allowed = await call('collab_prepare_native_dispatch', { taskId: candidate.taskId, threadId: 'synthetic-thread-1', idempotencyKey: 'after-authorized-cancel', observedState: 'idle', observedAt: new Date().toISOString() }, 6);
  assert.equal(JSON.parse(allowed.result.content[0].text).sendAllowed, true);
});

test('SQLite transaction gates concurrent claims from separate repository instances', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-thread-race-'));
  const databasePath = join(dir, 'shared.sqlite');
  const firstRepo = openCollaborationRepository(databasePath);
  const secondRepo = openCollaborationRepository(databasePath);
  t.after(() => { firstRepo.close(); secondRepo.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const first = await readyAssignedTask(firstRepo);
  const second = await readyAssignedTask(firstRepo);
  const claims = await Promise.allSettled([
    firstRepo.createDispatch(first.taskId, { idempotencyKey: 'race-one', promptHash: '1'.repeat(64) }),
    secondRepo.createDispatch(second.taskId, { idempotencyKey: 'race-two', promptHash: '2'.repeat(64) })
  ]);
  assert.equal(claims.filter(item => item.status === 'fulfilled').length, 1);
  assert.equal(claims.filter(item => item.status === 'rejected' && item.reason.code === 'THREAD_TASK_PENDING').length, 1);
  assert.equal(firstRepo.listDispatches(first.taskId).length + firstRepo.listDispatches(second.taskId).length, 1);
});

test('MCP stdio process handles initialize and tools/list without network access', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-mcp-'));
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const messages = [
    { jsonrpc: '2.0', id: 'mcp-1', method: 'initialize', params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'test', version: '1' } } },
    { jsonrpc: '2.0', method: 'notifications/initialized' },
    { jsonrpc: '2.0', id: 'mcp-2', method: 'tools/list', params: {} }
  ].map(value => JSON.stringify(value)).join('\n') + '\n';
  const run = spawnSync(process.execPath, ['automation开发/collaboration/local-service.mjs', '--mcp'], {
    cwd: process.cwd(), env: { ...process.env, COLLAB_DB_PATH: join(dir, 'mcp.sqlite') }, encoding: 'utf8', input: messages, timeout: 5000, windowsHide: true
  });
  assert.equal(run.status, 0, run.stderr);
  const results = run.stdout.trim().split(/\r?\n/).map(line => JSON.parse(line));
  assert.equal(results[0].result.serverInfo.name, 'harness-collaboration');
  assert.ok(results[1].result.tools.some(item => item.name === 'collab_list_tasks'));
});

test('App Server JSON-RPC client initializes over stdio and correlates response IDs', async () => {
  const calls = [];
  const fakeSpawn = () => {
    const child = new EventEmitter();
    child.stdin = new PassThrough();
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    child.stdin.on('data', bytes => {
      for (const line of bytes.toString().split('\n').filter(Boolean)) {
        const message = JSON.parse(line); calls.push(message);
        if (message.id != null) child.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: message.id, result: { protocolVersion: '2025-03-26' } })}\n`);
      }
    });
    child.kill = () => { child.emit('exit', 0, null); return true; };
    return child;
  };
  const client = new AppServerClient({ spawnProcess: fakeSpawn, timeoutMs: 100 });
  await client.start();
  assert.equal(calls[0].method, 'initialize');
  assert.equal(calls[0].params.clientInfo.name, 'harness-collaboration-dispatcher');
  assert.ok(calls.some(call => call.method === 'initialized' && call.id == null));
  client.kill = undefined;
  await client.close();
});

test('mock App Server dispatch associates task/thread/turn, submits without accepting, and is idempotent', async t => {
  const repository = fixture(t);
  const { taskId } = await readyAssignedTask(repository);
  let turnStarts = 0;
  const client = () => {
    const emitter = new EventEmitter();
    return {
      ...emitter,
      on: emitter.on.bind(emitter),
      removeListener: emitter.removeListener.bind(emitter),
      async start() {},
      async close() {},
      async request(method, params) {
        if (method === 'thread/read') { assert.equal(params.includeTurns, false); assert.equal(params.threadId, 'synthetic-thread-1'); return { thread: { id: params.threadId, status: { type: 'idle' } } }; }
        if (method === 'thread/resume') { assert.equal(params.excludeTurns, true); return { thread: { id: params.threadId, status: { type: 'idle' }, turns: [] } }; }
        if (method === 'turn/start') {
          turnStarts++;
          const turn = { id: 'synthetic-turn-1', status: 'completed', items: [{ type: 'agentMessage', text: JSON.stringify({ summary: 'Mock result only', outputs: [], changedFiles: [], blockers: [], notes: '' }) }] };
          setTimeout(() => emitter.emit('notification', { method: 'turn/completed', params: { threadId: params.threadId, turn } }), 5);
          return { turn: { id: turn.id, status: 'inProgress' } };
        }
        throw new Error(`unexpected App Server method ${method}`);
      }
    };
  };
  const dispatcher = new ExistingThreadDispatcher({ repository, appServerFactory: client, timeoutMs: 500 });
  const first = await dispatcher.dispatch(taskId, { idempotencyKey: 'synthetic-idempotency-1', userConfirmedThreadId: 'synthetic-thread-1', mock: true });
  assert.equal(first.state, 'result_pending_review');
  assert.equal(first.turnId, 'synthetic-turn-1');
  assert.equal(repository.getTask(taskId).status, 'submitted');
  assert.equal(repository.getTask(taskId).submission.summary, 'Mock result only');
  const duplicate = await dispatcher.dispatch(taskId, { idempotencyKey: 'synthetic-idempotency-1', userConfirmedThreadId: 'synthetic-thread-1', mock: true });
  assert.equal(duplicate.dispatchId, first.dispatchId);
  assert.equal(turnStarts, 1);
});

test('App Server completion arriving before turn/start response is correlated by exact turn', async t => {
  const repository = fixture(t);
  const { taskId } = await readyAssignedTask(repository);
  const emitter = new EventEmitter();
  const client = {
    on: emitter.on.bind(emitter), removeListener: emitter.removeListener.bind(emitter),
    async start() {}, async close() {},
    async request(method, params) {
      if (method === 'thread/read' || method === 'thread/resume') return { thread: { id: params.threadId, status: { type: 'idle' } } };
      if (method === 'turn/start') {
        emitter.emit('notification', { method: 'turn/completed', params: { threadId: params.threadId, turn: { id: 'other-turn', status: 'completed', items: [] } } });
        emitter.emit('notification', { method: 'turn/completed', params: { threadId: params.threadId, turn: { id: 'correct-turn', status: 'completed', items: [{ type: 'agentMessage', text: JSON.stringify({ summary: 'early completion' }) }] } } });
        return { turn: { id: 'correct-turn' } };
      }
    }
  };
  const dispatcher = new ExistingThreadDispatcher({ repository, appServerFactory: () => client, timeoutMs: 100 });
  const result = await dispatcher.dispatch(taskId, { idempotencyKey: 'early-terminal', userConfirmedThreadId: 'synthetic-thread-1', mock: true });
  assert.equal(result.turnId, 'correct-turn');
  assert.equal(result.state, 'result_pending_review');
  assert.equal(repository.getTask(taskId).submission.summary, 'early completion');
});

test('real dispatch remains closed by default and unknown attempt blocks duplicate sends', async t => {
  const repository = fixture(t);
  const { taskId } = await readyAssignedTask(repository);
  const dispatcher = new ExistingThreadDispatcher({ repository, appServerFactory: () => { throw new Error('must not launch App Server'); }, gates: {} });
  await assert.rejects(dispatcher.dispatch(taskId, { idempotencyKey: 'should-not-send', userConfirmedThreadId: 'synthetic-thread-1' }), { code: 'REAL_DISPATCH_GATED' });
  const binding = repository.getThreadBinding(taskId);
  const dispatch = await repository.createDispatch(taskId, { idempotencyKey: 'uncertain', promptHash: 'a'.repeat(64) });
  await repository.updateDispatch(dispatch.dispatchId, { state: 'dispatching' });
  await repository.updateDispatch(dispatch.dispatchId, { state: 'unknown', lastError: 'synthetic interruption' });
  await assert.rejects(repository.createDispatch(taskId, { idempotencyKey: 'second', promptHash: 'b'.repeat(64) }), { code: 'THREAD_TASK_PENDING' });
  assert.equal(binding.threadId, 'synthetic-thread-1');
});

test('SQLite claim is atomic across concurrent dispatch callers', async t => {
  const repository = fixture(t);
  const { taskId } = await readyAssignedTask(repository);
  const dispatch = await repository.createDispatch(taskId, { idempotencyKey: 'one-claim', promptHash: 'c'.repeat(64) });
  const claims = await Promise.all([repository.claimDispatch(dispatch.dispatchId), repository.claimDispatch(dispatch.dispatchId)]);
  assert.deepEqual(claims.sort(), [false, true]);
  assert.equal(repository.getDispatch(dispatch.dispatchId).state, 'dispatching');
});

test('native Thread queue is persistent FIFO and dispatches only its idle head after primary acceptance', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-queue-'));
  const databasePath = join(dir, 'tasks.sqlite');
  const repository = openCollaborationRepository(databasePath);
  t.after(() => { repository.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const docs = taskDocumentRoot(t);
  const first = await readyAssignedTask(repository);
  const second = await readyAssignedTask(repository);
  const unqueued = await readyAssignedTask(repository);
  await repository.enqueueThreadTask(first.taskId, 'synthetic-thread-1');
  const duplicateEnqueue = await repository.enqueueThreadTask(first.taskId, 'synthetic-thread-1');
  await repository.enqueueThreadTask(second.taskId, 'synthetic-thread-1');
  assert.equal(duplicateEnqueue.sequence, 1);
  assert.deepEqual(repository.listThreadQueue('synthetic-thread-1').map(item => [item.taskId, item.state]), [[first.taskId, 'queued'], [second.taskId, 'queued']]);
  assert.deepEqual(repository.getSnapshot().tasks.filter(task => task.threadQueue).map(task => [task.threadQueue.sequence, task.threadQueue.state]), [[1, 'queued'], [2, 'queued']]);

  const handler = createMcpProtocolHandler({ repository, taskDocumentRoot: docs });
  const call = async (name, args) => {
    const response = await handler({ jsonrpc: '2.0', id: randomTestId(), method: 'tools/call', params: { name, arguments: args } });
    return JSON.parse(response.result.content[0].text);
  };
  const bypass = await call('collab_prepare_native_dispatch', { taskId: first.taskId, threadId: 'synthetic-thread-1', idempotencyKey: 'queue-bypass', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(bypass.code, 'QUEUE_DISPATCH_REQUIRED');
  const overtake = await call('collab_prepare_native_dispatch', { taskId: unqueued.taskId, threadId: 'synthetic-thread-1', idempotencyKey: 'queue-overtake', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(overtake.code, 'THREAD_QUEUE_ORDER');
  const busy = await call('collab_prepare_next_queued_native_dispatch', { threadId: 'synthetic-thread-1', observedState: 'active', observedAt: new Date().toISOString() });
  assert.equal(busy.sendAllowed, false);
  assert.equal(busy.reason, 'THREAD_NOT_IDLE');
  assert.equal(repository.listDispatches(first.taskId).length, 0);

  const preparedFirst = await call('collab_prepare_next_queued_native_dispatch', { threadId: 'synthetic-thread-1', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(preparedFirst.sendAllowed, true);
  assert.equal(preparedFirst.taskId, first.taskId);
  assert.equal(repository.getThreadQueueItem(first.taskId).state, 'claimed');
  const duplicate = await call('collab_prepare_next_queued_native_dispatch', { threadId: 'synthetic-thread-1', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(duplicate.sendAllowed, false, JSON.stringify(duplicate));
  assert.equal(duplicate.reason, 'QUEUE_ITEM_REQUIRES_RECONCILIATION');
  assert.equal(repository.listDispatches(second.taskId).length, 0);

  const result = { task_id: first.taskId, execution_status: 'completed', completed: 'Synthetic queue head complete', modified_files: [], validation_results: ['synthetic result association passed'], evidence_paths: [], remaining_blockers: [], suggested_next_step: 'primary review' };
  await call('collab_complete_native_dispatch', { taskId: first.taskId, threadId: 'synthetic-thread-1', dispatchId: preparedFirst.dispatchId, turnId: 'synthetic-queue-turn-1', responseMessageId: 'synthetic-queue-message-1', result });
  await repository.acceptResult(first.taskId, 'synthetic queue acceptance', primary, repository.getSnapshot().revision);
  assert.equal(repository.getThreadQueueItem(first.taskId).state, 'completed');

  const rawDb = new DatabaseSync(databasePath);
  rawDb.prepare("UPDATE thread_dispatch_queue SET state='claimed', active_dispatch_id=? WHERE task_id=?").run(preparedFirst.dispatchId, first.taskId);
  rawDb.close();

  const preparedSecond = await call('collab_prepare_next_queued_native_dispatch', { threadId: 'synthetic-thread-1', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(preparedSecond.sendAllowed, true);
  assert.equal(preparedSecond.taskId, second.taskId);
  assert.ok(repository.getThreadQueueItem(first.taskId).events.some(event => event.type === 'primary_acceptance_recovered'));
  assert.equal(repository.getThreadQueueItem(second.taskId).state, 'claimed');
});

test('queue restart preserves FIFO order and reconciles an interrupted claim without resending', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-queue-recovery-'));
  const path = join(dir, 'tasks.sqlite');
  let repository = openCollaborationRepository(path);
  t.after(() => { repository?.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const first = await readyAssignedTask(repository);
  const second = await readyAssignedTask(repository);
  await repository.enqueueThreadTask(first.taskId, 'synthetic-thread-1');
  await repository.enqueueThreadTask(second.taskId, 'synthetic-thread-1');
  const dispatch = await repository.createDispatch(first.taskId, { idempotencyKey: `queue-${repository.getThreadQueueItem(first.taskId).queueId}-1`, promptHash: 'f'.repeat(64) });
  await repository.claimDispatch(dispatch.dispatchId);
  await repository.recoverThreadQueueClaim(first.taskId, dispatch.dispatchId);
  await repository.updateDispatch(dispatch.dispatchId, { state: 'unknown', lastError: 'synthetic interrupted send' });
  repository.close();

  repository = openCollaborationRepository(path);
  assert.deepEqual(repository.listThreadQueue('synthetic-thread-1').map(item => item.taskId), [first.taskId, second.taskId]);
  assert.equal(repository.getDispatch(dispatch.dispatchId).state, 'unknown');
  assert.equal(repository.getThreadQueueItem(first.taskId).state, 'claimed');
  assert.equal(repository.nextQueuedThreadTask('synthetic-thread-1').taskId, second.taskId);
  await assert.rejects(repository.createDispatch(second.taskId, { idempotencyKey: 'must-not-overtake-unknown', promptHash: 'e'.repeat(64) }), { code: 'THREAD_TASK_PENDING' });
});

function randomTestId() { return Math.random().toString(36).slice(2); }

test('busy or unknown Thread state blocks before turn/start and records a blocked attempt', async t => {
  const repository = fixture(t);
  const { taskId } = await readyAssignedTask(repository);
  let turnStarts = 0;
  const appServerFactory = () => {
    const emitter = new EventEmitter();
    return {
      on: emitter.on.bind(emitter), removeListener: emitter.removeListener.bind(emitter),
      async start() {}, async close() {},
      async request(method, params) {
        if (method === 'thread/read') return { thread: { id: params.threadId, status: { type: 'active', activeFlags: [] } } };
        if (method === 'thread/resume') throw new Error('must not resume active Thread');
        if (method === 'turn/start') { turnStarts++; throw new Error('must not start turn'); }
      }
    };
  };
  const dispatcher = new ExistingThreadDispatcher({ repository, appServerFactory, timeoutMs: 50 });
  await assert.rejects(dispatcher.dispatch(taskId, { idempotencyKey: 'busy-thread', userConfirmedThreadId: 'synthetic-thread-1', mock: true }), { code: 'THREAD_BUSY' });
  const attempt = repository.listDispatches(taskId)[0];
  assert.equal(attempt.state, 'blocked');
  assert.equal(turnStarts, 0);
});

test('missing terminal notification becomes unknown and is never automatically resent', async t => {
  const repository = fixture(t);
  const { taskId } = await readyAssignedTask(repository);
  let turnStarts = 0;
  const appServerFactory = () => {
    const emitter = new EventEmitter();
    return {
      on: emitter.on.bind(emitter), removeListener: emitter.removeListener.bind(emitter),
      async start() {}, async close() {},
      async request(method, params) {
        if (method === 'thread/read' || method === 'thread/resume') return { thread: { id: params.threadId, status: { type: 'idle' }, turns: [] } };
        if (method === 'turn/start') { turnStarts++; return { turn: { id: 'turn-uncertain', status: 'inProgress' } }; }
      }
    };
  };
  const dispatcher = new ExistingThreadDispatcher({ repository, appServerFactory, timeoutMs: 20 });
  await assert.rejects(dispatcher.dispatch(taskId, { idempotencyKey: 'lost-completion', userConfirmedThreadId: 'synthetic-thread-1', mock: true }), { code: 'TURN_TIMEOUT' });
  assert.equal(repository.listDispatches(taskId)[0].state, 'unknown');
  const same = await dispatcher.dispatch(taskId, { idempotencyKey: 'lost-completion', userConfirmedThreadId: 'synthetic-thread-1', mock: true });
  assert.equal(same.state, 'unknown');
  assert.equal(turnStarts, 1);
});

test('unrecognized completed notification status is retained as unknown', async t => {
  const repository = fixture(t);
  const { taskId } = await readyAssignedTask(repository);
  const appServerFactory = () => {
    const emitter = new EventEmitter();
    return {
      on: emitter.on.bind(emitter), removeListener: emitter.removeListener.bind(emitter),
      async start() {}, async close() {},
      async request(method, params) {
        if (method === 'thread/read' || method === 'thread/resume') return { thread: { id: params.threadId, status: { type: 'idle' }, turns: [] } };
        if (method === 'turn/start') {
          setTimeout(() => emitter.emit('notification', { method: 'turn/completed', params: { threadId: params.threadId, turn: { id: 'turn-future-state', status: 'inProgress', items: [] } } }), 5);
          return { turn: { id: 'turn-future-state', status: 'inProgress' } };
        }
      }
    };
  };
  const dispatcher = new ExistingThreadDispatcher({ repository, appServerFactory, timeoutMs: 500 });
  const result = await dispatcher.dispatch(taskId, { idempotencyKey: 'future-terminal-state', userConfirmedThreadId: 'synthetic-thread-1', mock: true });
  assert.equal(result.state, 'unknown');
  assert.match(result.lastError, /unexpected turn terminal state/);
});

test('completed turn without structured JSON remains submitted for manual follow-up, not silently accepted', async t => {
  const repository = fixture(t);
  const { taskId } = await readyAssignedTask(repository);
  const client = () => {
    const emitter = new EventEmitter();
    return {
      on: emitter.on.bind(emitter), removeListener: emitter.removeListener.bind(emitter),
      async start() {}, async close() {},
      async request(method, params) {
        if (method === 'thread/read' || method === 'thread/resume') return { thread: { id: params.threadId, status: { type: 'idle' }, turns: [] } };
        if (method === 'turn/start') {
          setTimeout(() => emitter.emit('notification', { method: 'turn/completed', params: { threadId: params.threadId, turn: { id: 'turn-plain', status: 'completed', items: [{ type: 'agentMessage', text: 'Completed, but without the required JSON envelope.' }] } } }), 5);
          return { turn: { id: 'turn-plain', status: 'inProgress' } };
        }
      }
    };
  };
  const dispatcher = new ExistingThreadDispatcher({ repository, appServerFactory: client, timeoutMs: 500 });
  const result = await dispatcher.dispatch(taskId, { idempotencyKey: 'plain-response', userConfirmedThreadId: 'synthetic-thread-1', mock: true });
  assert.equal(result.state, 'result_pending_review');
  assert.match(result.lastError, /RESULT_NOT_STRUCTURED/);
  assert.equal(repository.getTask(taskId).status, 'in_progress');
  assert.equal(repository.getTask(taskId).submission, undefined);
});

test('service restart marks a dispatch from a dead owner process unknown and appends recovery history', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-recovery-'));
  const databasePath = join(dir, 'recovery.sqlite');
  let repository;
  t.after(() => { repository?.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const childCode = `
    import { openCollaborationRepository } from './automation开发/collaboration/sqlite-repository.mjs';
    const repo = openCollaborationRepository(process.env.COLLAB_TEST_DB);
    const actor = {role:'primary',name:'child'};
    const a = await repo.createTask({title:'Recovery',goal:'synthetic',owner:'x',inputs:[],outputs:[],deliverables:[],acceptanceCriteria:[],dependencies:[]},actor,0);
    await repo.transition(a.result.id,'ready',actor,a.snapshot.revision);
    const b = await repo.assignTask(a.result.id,'x',actor,repo.getSnapshot().revision);
    await repo.bindExistingThread(a.result.id,'synthetic-thread','mock',actor,b.snapshot.revision);
    await repo.createDispatch(a.result.id,{idempotencyKey:'recover-me',promptHash:'d'.repeat(64)});
    repo.close();
  `;
  const child = spawnSync(process.execPath, ['--input-type=module', '-e', childCode], { cwd: process.cwd(), env: { ...process.env, COLLAB_TEST_DB: databasePath }, encoding: 'utf8', timeout: 5000 });
  assert.equal(child.status, 0, child.stderr);
  repository = openCollaborationRepository(databasePath);
  const recovered = repository.recoverStaleDispatches();
  assert.equal(recovered.length, 1);
  assert.equal(repository.listDispatches(recovered[0].taskId)[0].state, 'unknown');
  assert.equal(repository.listDispatchEvents(recovered[0].taskId).at(-1).type, 'recovered_unknown');
  const created = await repository.createTask({ title: 'Wait after restart', goal: 'synthetic', owner: 'test', inputs: [], outputs: [], deliverables: [], acceptanceCriteria: [], dependencies: [] }, primary, repository.getSnapshot().revision);
  const ready = await repository.transition(created.result.id, 'ready', primary, created.snapshot.revision);
  const assigned = await repository.assignTask(created.result.id, 'test', primary, ready.snapshot.revision);
  const unrelated = await repository.bindExistingThread(created.result.id, 'synthetic-thread', 'mock', primary, assigned.snapshot.revision);
  await assert.rejects(repository.createDispatch(created.result.id, { idempotencyKey: 'after-restart-must-wait', promptHash: 'e'.repeat(64) }), { code: 'THREAD_TASK_PENDING' });
});

// ---- Manual relay transport (fallback when the Host injects no native Thread tools) ----

async function readyAssignedTaskOnThread(repository, threadId, title = 'Synthetic manual task') {
  const created = await repository.createTask({ title, goal: 'Synthetic manual transport check', owner: 'manual test', inputs: [], outputs: [], deliverables: ['handoff'], acceptanceCriteria: ['summary exists'], dependencies: [] }, primary, repository.getSnapshot().revision);
  await repository.transition(created.result.id, 'ready', primary, created.snapshot.revision);
  const assigned = await repository.assignTask(created.result.id, 'manual test', primary, repository.getSnapshot().revision);
  await repository.bindExistingThread(created.result.id, threadId, 'manual-labeled-worker', primary, assigned.snapshot.revision);
  return created.result.id;
}

async function mcpInvoke(handler, name, args) {
  const response = await handler({ jsonrpc: '2.0', id: 'manual-test', method: 'tools/call', params: { name, arguments: args } });
  return { value: JSON.parse(response.result.content[0].text), isError: response.result.isError === true };
}

function manualReplyText(taskId, { status = 'completed', completed = '完成合成手动回填，写入 1 个文件', files = 'automation开发/collaboration/manual-relay.mjs', evidence = 'runs/collaboration/manual/synthetic.md', blockers = '无' } = {}) {
  return ['RESULT', 'Worker：Worker 合成测试', `任务：${taskId}`, `状态：${status}`, `实际完成：${completed}`, '关键结论：手动通道保持 FIFO 与验收闸门', `修改文件：${files}`, '验证结果：node --test 通过', `证据路径：${evidence}`, `剩余阻塞：${blockers}`, '建议下一动作：主对话验收', '需要其他Worker配合的事项：无'].join('\n');
}

test('manual handoff claims only the FIFO head, writes a copy-ready package, and records no Host verification', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-manual-'));
  const repository = openCollaborationRepository(join(dir, 'tasks.sqlite'));
  const docs = taskDocumentRoot(t);
  t.after(() => { repository.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const threadId = 'manual-thread-1';
  const first = await readyAssignedTaskOnThread(repository, threadId, 'Manual first');
  const second = await readyAssignedTaskOnThread(repository, threadId, 'Manual second');
  await repository.enqueueThreadTask(first, threadId);
  await repository.enqueueThreadTask(second, threadId);
  const handler = createMcpProtocolHandler({ repository, taskDocumentRoot: docs, relayRoot: dir });

  const unconfirmed = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: first, threadId, workerLabel: 'Worker A', confirmation: 'WRONG', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(unconfirmed.value.code, 'MANUAL_HANDOFF_CONFIRMATION_REQUIRED');

  const prepared = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: first, threadId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(prepared.value.sendAllowed, true, JSON.stringify(prepared.value));
  assert.equal(prepared.value.transport, 'manual');
  assert.ok(prepared.value.promptBytes <= 1000);
  assert.ok(existsSync(prepared.value.packagePath));
  const packageText = readFileSync(prepared.value.packagePath, 'utf8');
  assert.match(packageText, /手动派发包/);
  assert.match(packageText, /RESULT/);
  assert.match(packageText, /dispatch_id/);
  assert.equal(repository.getThreadQueueItem(first).state, 'claimed');
  assert.equal(repository.getThreadBinding(first).state, 'selected_unverified', 'manual transport must not claim Host verification');
  assert.equal(repository.getDispatch(prepared.value.dispatchId).transport, 'manual');
  assert.equal(repository.getTask(first).status, 'in_progress');

  const replay = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: first, threadId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(replay.value.sendAllowed, false);
  assert.equal(replay.value.reason, 'IDEMPOTENCY_KEY_ALREADY_CLAIMED');
  const overtake = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: second, threadId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(overtake.isError, true, JSON.stringify(overtake.value));
  assert.ok(['QUEUE_DISPATCH_REQUIRED', 'THREAD_TASK_PENDING'].includes(overtake.value.code), JSON.stringify(overtake.value));
  assert.equal(repository.listDispatches(second).length, 0);

  const reread = await mcpInvoke(handler, 'collab_read_manual_handoff', { dispatchId: prepared.value.dispatchId });
  assert.equal(reread.value.packageSha256, prepared.value.packageSha256);
  assert.equal(reread.value.workerLabel, 'Worker A');
});

test('manual fill-back parses a RESULT block, stays in submitted, and releases the queue only after primary acceptance', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-manual-fill-'));
  const repository = openCollaborationRepository(join(dir, 'tasks.sqlite'));
  const docs = taskDocumentRoot(t);
  t.after(() => { repository.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const threadId = 'manual-thread-2';
  const first = await readyAssignedTaskOnThread(repository, threadId, 'Manual fill first');
  const second = await readyAssignedTaskOnThread(repository, threadId, 'Manual fill second');
  await repository.enqueueThreadTask(first, threadId);
  await repository.enqueueThreadTask(second, threadId);
  const handler = createMcpProtocolHandler({ repository, taskDocumentRoot: docs, relayRoot: dir });
  const prepared = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: first, threadId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });

  const unfilled = await mcpInvoke(handler, 'collab_submit_manual_result', { taskId: first, dispatchId: prepared.value.dispatchId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_REPLY', replyText: 'RESULT\nWorker：Worker A\n任务：x\n状态：completed / partial / blocked\n实际完成：\n' });
  assert.equal(unfilled.value.code, 'MANUAL_REPLY_STATUS_UNRECOGNIZED');

  const submitted = await mcpInvoke(handler, 'collab_submit_manual_result', { taskId: first, dispatchId: prepared.value.dispatchId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_REPLY', replyText: manualReplyText(first) });
  assert.equal(submitted.value.task.status, 'submitted');
  assert.equal(submitted.value.requiresPrimaryAcceptance, true);
  assert.equal(submitted.value.dispatch.state, 'result_pending_review');
  assert.equal(submitted.value.transport, 'manual');
  assert.equal(submitted.value.task.submission.changedFiles.length, 1);
  assert.equal(submitted.value.task.submission.blockers.length, 0);
  assert.match(submitted.value.task.submission.notes, /"host_verification":"none"/);
  assert.equal(repository.getDispatch(prepared.value.dispatchId).turnId, null);
  assert.equal(repository.getTask(first).status, 'submitted');

  const idempotent = await mcpInvoke(handler, 'collab_submit_manual_result', { taskId: first, dispatchId: prepared.value.dispatchId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_REPLY', replyText: manualReplyText(first) });
  assert.equal(idempotent.value.idempotent, true);
  const conflict = await mcpInvoke(handler, 'collab_submit_manual_result', { taskId: first, dispatchId: prepared.value.dispatchId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_REPLY', replyText: manualReplyText(first, { completed: '另一份不同内容的回填' }) });
  assert.equal(conflict.value.code, 'TASK_RESULT_CONFLICT');

  const premature = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: second, threadId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(premature.isError, true, JSON.stringify(premature.value));
  assert.equal(premature.value.code, 'THREAD_TASK_PENDING');
  assert.equal(repository.listDispatches(second).length, 0);

  await repository.acceptResult(first, 'manual synthetic acceptance', primary, repository.getSnapshot().revision);
  assert.equal(repository.getDispatch(prepared.value.dispatchId).state, 'completed');
  assert.equal(repository.getThreadQueueItem(first).state, 'completed');

  assert.equal(repository.getTask(second).status, 'blocked');
  assert.equal(repository.getTask(second).resumeStatus, 'assigned');
  await repository.transition(second, 'assigned', primary, repository.getSnapshot().revision);

  const secondPrepared = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: second, threadId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(secondPrepared.value.sendAllowed, true, JSON.stringify(secondPrepared.value));
  assert.equal(repository.getThreadQueueItem(second).state, 'claimed');
  assert.equal(repository.listDispatches(second).length, 1);
});

test('manual relay file is scanned read-only and can be submitted by path with a recorded content hash', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-manual-relay-'));
  const databasePath = join(dir, 'tasks.sqlite');
  let repository = openCollaborationRepository(databasePath);
  const docs = taskDocumentRoot(t);
  t.after(() => { repository?.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const threadId = 'manual-thread-3';
  const taskId = await readyAssignedTaskOnThread(repository, threadId, 'Manual relay task');
  await repository.enqueueThreadTask(taskId, threadId);
  let handler = createMcpProtocolHandler({ repository, taskDocumentRoot: docs, relayRoot: dir });
  const prepared = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId, threadId, workerLabel: 'Worker R', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  const resultPath = prepared.value.relayResultPath;
  writeFileSync(resultPath, `${manualReplyText(taskId, { completed: '中继文件回填，完成 2 项检查' })}\n`);

  const scan = await mcpInvoke(handler, 'collab_scan_manual_relay', { threadId, includePreview: true });
  assert.equal(scan.value.count, 1);
  assert.equal(scan.value.items[0].relay.exists, true);
  assert.equal(scan.value.items[0].relay.parseable, true);
  assert.equal(scan.value.items[0].dispatchState, 'dispatching', 'scanning must not change dispatch state');
  assert.equal(repository.getTask(taskId).status, 'in_progress');
  assert.equal(repository.listManualDispatches({ threadId })[0].state, 'dispatching');

  repository.close();
  repository = openCollaborationRepository(databasePath);
  handler = createMcpProtocolHandler({ repository, taskDocumentRoot: docs, relayRoot: dir });
  const afterRestart = await mcpInvoke(handler, 'collab_scan_manual_relay', { threadId });
  assert.equal(afterRestart.value.count, 1);
  assert.equal(afterRestart.value.items[0].relay.exists, true);
  assert.equal(repository.getThreadQueueItem(taskId).state, 'claimed');
  assert.equal(repository.listDispatches(taskId)[0].state, 'dispatching', 'restart must not resend or auto-complete a manual dispatch');

  const submitted = await mcpInvoke(handler, 'collab_submit_manual_result', { taskId, dispatchId: prepared.value.dispatchId, workerLabel: 'Worker R', confirmation: 'CONFIRM_MANUAL_REPLY' });
  assert.equal(submitted.value.task.status, 'submitted');
  const notes = JSON.parse(submitted.value.task.submission.notes);
  assert.equal(notes.reply_source, 'relay_file');
  assert.equal(notes.reply_ref, resultPath);
  assert.match(notes.reply_sha256, /^[a-f0-9]{64}$/);
});

test('manual returned task resumes with a linked dispatch and an unknown manual dispatch is never resent', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-manual-return-'));
  const repository = openCollaborationRepository(join(dir, 'tasks.sqlite'));
  const docs = taskDocumentRoot(t);
  t.after(() => { repository.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const threadId = 'manual-thread-4';
  const taskId = await readyAssignedTaskOnThread(repository, threadId, 'Manual returned task');
  await repository.enqueueThreadTask(taskId, threadId);
  const handler = createMcpProtocolHandler({ repository, taskDocumentRoot: docs, relayRoot: dir });
  const firstHandoff = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId, threadId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  await mcpInvoke(handler, 'collab_submit_manual_result', { taskId, dispatchId: firstHandoff.value.dispatchId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_REPLY', replyText: manualReplyText(taskId, { completed: '第一轮手动回填，缺验收证据' }) });
  await repository.requestChanges(taskId, '缺少证据路径', primary, repository.getSnapshot().revision);
  assert.equal(repository.getTask(taskId).status, 'changes_requested');
  assert.equal(repository.getDispatch(firstHandoff.value.dispatchId).state, 'completed');
  assert.equal(repository.getThreadQueueItem(taskId).state, 'queued');

  const resume = await repository.transition(taskId, 'in_progress', primary, repository.getSnapshot().revision);
  assert.equal(resume.result.status, 'in_progress');
  const secondHandoff = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId, threadId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  assert.equal(secondHandoff.value.sendAllowed, true, JSON.stringify(secondHandoff.value));
  assert.notEqual(secondHandoff.value.dispatchId, firstHandoff.value.dispatchId);
  const continuation = repository.getDispatch(secondHandoff.value.dispatchId).continuationOfDispatchId;
  assert.equal(continuation, firstHandoff.value.dispatchId);

  const submitted = await mcpInvoke(handler, 'collab_submit_manual_result', { taskId, dispatchId: secondHandoff.value.dispatchId, workerLabel: 'Worker A', confirmation: 'CONFIRM_MANUAL_REPLY', replyText: manualReplyText(taskId, { completed: '第二轮补充证据并完成原任务' }) });
  assert.equal(submitted.value.task.status, 'submitted');
  assert.equal(repository.listDispatches(taskId).length, 2);

  const unknownThread = 'manual-thread-5';
  const unknownTask = await readyAssignedTaskOnThread(repository, unknownThread, 'Manual unknown task');
  await repository.enqueueThreadTask(unknownTask, unknownThread);
  const unknownHandoff = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: unknownTask, threadId: unknownThread, workerLabel: 'Worker B', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  await repository.updateDispatch(unknownHandoff.value.dispatchId, { state: 'unknown', lastError: 'synthetic relay loss' });
  const retry = await mcpInvoke(handler, 'collab_prepare_manual_handoff', { taskId: unknownTask, threadId: unknownThread, workerLabel: 'Worker B', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString(), idempotencyKey: 'manual-retry-after-unknown' });
  assert.ok(['THREAD_TASK_PENDING', 'QUEUE_DISPATCH_REQUIRED'].includes(retry.value.code), JSON.stringify(retry.value));
  assert.equal(repository.listDispatches(unknownTask).length, 1);
});

test('manual relay CLI prepares, templates and submits a handoff without any Host channel', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-cli-'));
  const root = mkdtempSync(join(tmpdir(), 'harness-collab-cli-root-'));
  const databasePath = join(dir, 'tasks.sqlite');
  t.after(() => rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  t.after(() => rmSync(root, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }));
  const repository = openCollaborationRepository(databasePath);
  const taskId = await readyAssignedTaskOnThread(repository, 'cli-thread', 'CLI relay task');
  await repository.enqueueThreadTask(taskId, 'cli-thread');
  repository.close();

  const cliPath = join('automation开发', 'collaboration', 'manual-relay-cli.mjs');
  const run = args => {
    const result = spawnSync(process.execPath, [cliPath, ...args], { encoding: 'utf8' });
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  };

  const handoff = run(['handoff', '--db', databasePath, '--root', root, '--task', taskId, '--thread', 'cli-thread', '--worker', 'Worker CLI']);
  assert.equal(handoff.status, 0, handoff.stderr);
  const prepared = JSON.parse(handoff.stdout);
  assert.equal(prepared.sendAllowed, true);
  assert.ok(existsSync(prepared.packagePath));
  assert.match(prepared.packagePath, /[\\/]runs[\\/]collaboration[\\/]manual[\\/]/);

  const template = run(['template', '--db', databasePath, '--root', root, '--dispatch', prepared.dispatchId]);
  assert.equal(template.status, 0, template.stderr);
  const templateInfo = JSON.parse(template.stdout);
  writeFileSync(templateInfo.templateWritten, `${manualReplyText(taskId, { completed: '通过 CLI 中继文件完成回填' })}\n`);

  const submit = run(['submit', '--db', databasePath, '--root', root, '--task', taskId, '--dispatch', prepared.dispatchId, '--worker', 'Worker CLI', '--file', templateInfo.templateWritten]);
  assert.equal(submit.status, 0, submit.stderr);
  const submitted = JSON.parse(submit.stdout);
  assert.equal(submitted.taskStatus, 'submitted');
  assert.equal(submitted.requiresPrimaryAcceptance, true);

  const scan = run(['scan', '--db', databasePath, '--root', root, '--thread', 'cli-thread']);
  assert.equal(scan.status, 0, scan.stderr);
  const reopen = openCollaborationRepository(databasePath);
  assert.equal(reopen.getTask(taskId).status, 'submitted');
  assert.equal(reopen.listDispatches(taskId)[0].transport, 'manual');
  reopen.close();
});

test('host notLoaded observation is accepted as idle-equivalent and recorded raw', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'harness-collab-notloaded-'));
  const repository = openCollaborationRepository(join(dir, 'tasks.sqlite'));
  const docs = taskDocumentRoot(t);
  t.after(() => { repository.close(); rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 }); });
  const threadId = 'cli-thread-notloaded';
  const taskId = await readyAssignedTaskOnThread(repository, threadId, 'CLI notLoaded task');
  await repository.enqueueThreadTask(taskId, threadId);
  const handler = createMcpProtocolHandler({ repository, taskDocumentRoot: docs, relayRoot: dir });

  const prepared = await mcpInvoke(handler, 'collab_prepare_next_queued_native_dispatch', { threadId, observedState: 'notLoaded', observedAt: new Date().toISOString() });
  assert.equal(prepared.value.sendAllowed, true, JSON.stringify(prepared.value));
  const dispatch = repository.listDispatches(taskId)[0];
  const observation = dispatch.events.find(event => event.type === 'thread_observation');
  assert.ok(observation, 'raw observation must be recorded');
  assert.equal(observation.details.observedState, 'notLoaded');
  assert.equal(observation.details.idleEquivalent, true);

  const busy = await mcpInvoke(handler, 'collab_prepare_next_queued_native_dispatch', { threadId, observedState: 'unknown', observedAt: new Date().toISOString() });
  assert.equal(busy.value.sendAllowed, false);
  assert.equal(busy.value.reason, 'THREAD_NOT_IDLE');

  const result = { task_id: taskId, execution_status: 'completed', completed: 'notLoaded 观察下完成往返', modified_files: [], validation_results: ['synthetic turn association'], evidence_paths: [], remaining_blockers: [], suggested_next_step: 'primary review' };
  const completed = await mcpInvoke(handler, 'collab_complete_native_dispatch', { taskId, threadId, dispatchId: prepared.value.dispatchId, turnId: 'synthetic-turn-notloaded', responseMessageId: 'synthetic-msg-notloaded', result });
  assert.equal(completed.value.task.status, 'submitted', JSON.stringify(completed.value).slice(0, 300));
  assert.equal(completed.value.dispatch.transport, 'native');
  await repository.acceptResult(taskId, 'synthetic notLoaded acceptance', primary, repository.getSnapshot().revision);
  assert.equal(repository.getDispatch(prepared.value.dispatchId).state, 'completed');
});
