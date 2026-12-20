#!/usr/bin/env node
// Live check for the manual collaboration transport.
// Real components: loopback HTTP service, SQLite repository, MCP stdio process, relay files.
// Synthetic content: FIFO fixture tasks. The Worker-4 record uses the real task title/goal
// but lives in an isolated database; nothing is auto-accepted.
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';
import { startLocalService } from './local-service.mjs';
import { openCollaborationRepository } from './sqlite-repository.mjs';

const moduleDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(moduleDir, '../..');
const workDir = process.env.COLLAB_LIVE_DIR || mkdtempSync(join(tmpdir(), 'harness-collab-live-manual-'));
const databasePath = join(workDir, 'live-manual.sqlite');
const evidence = { startedAt: new Date().toISOString(), workDir, databasePath, steps: [], assertions: [] };

function check(name, condition, detail = null) {
  evidence.assertions.push({ name, ok: Boolean(condition), detail });
  if (!condition) throw new Error(`assertion failed: ${name}${detail ? ` (${JSON.stringify(detail)})` : ''}`);
}

function step(name, data = {}) {
  evidence.steps.push({ at: new Date().toISOString(), name, ...data });
  process.stderr.write(`[live] ${name}\n`);
}

function client(base) {
  let cookie = '';
  return async function request(path, body) {
    const headers = { origin: base };
    if (body !== undefined) headers['content-type'] = 'application/json';
    if (cookie) headers.cookie = cookie;
    const response = await fetch(new URL(path, base), { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) });
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) cookie = setCookie.split(';')[0];
    const text = await response.text();
    let payload = null;
    try { payload = text ? JSON.parse(text) : null; } catch { payload = { raw: text }; }
    if (!response.ok) throw Object.assign(new Error(payload?.error?.message || `HTTP ${response.status}`), { code: payload?.error?.code || 'HTTP_ERROR', status: response.status, details: payload?.error?.details });
    return payload;
  };
}

function startMcp() {
  const child = spawn(process.execPath, [join(moduleDir, 'local-service.mjs'), '--mcp'], {
    env: { ...process.env, COLLAB_DB_PATH: databasePath },
    stdio: ['pipe', 'pipe', 'pipe']
  });
  const lines = createInterface({ input: child.stdout, crlfDelay: Infinity });
  const pending = new Map();
  let nextId = 1;
  lines.on('line', line => {
    let message;
    try { message = JSON.parse(line); } catch { return; }
    const resolver = pending.get(message.id);
    if (resolver) { pending.delete(message.id); resolver(message); }
  });
  const call = (method, params) => new Promise((resolveCall, rejectCall) => {
    const id = nextId++;
    const timer = setTimeout(() => rejectCall(new Error(`MCP ${method} timed out`)), 20000);
    pending.set(id, message => { clearTimeout(timer); resolveCall(message); });
    child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`);
  });
  const invoke = async (name, args) => {
    const response = await call('tools/call', { name, arguments: args });
    const payload = JSON.parse(response.result.content[0].text);
    if (response.result.isError) throw Object.assign(new Error(payload.message), { code: payload.code, details: payload.details });
    return payload;
  };
  return { call, invoke, close: () => { child.stdin.end(); child.kill(); } };
}

async function createAssignedTask(request, { title, goal, owner, threadId, profileLabel }) {
  await request('/api/session', {});
  const state = await request('/api/state');
  const created = await request('/api/command', {
    command: 'createTask',
    args: { task: { title, goal, owner, inputs: [], outputs: [], deliverables: ['交接包与结构化回填'], acceptanceCriteria: ['RESULT 字段完整', '证据路径可核验'], dependencies: [] } },
    expectedRevision: state.snapshot.revision
  });
  const taskId = created.result.id;
  const ready = await request('/api/command', { command: 'transition', args: { taskId, status: 'ready' }, expectedRevision: created.snapshot.revision });
  const assigned = await request('/api/command', { command: 'assignTask', args: { taskId, owner }, expectedRevision: ready.snapshot.revision });
  await request('/api/thread-binding', { taskId, threadId, profileLabel, confirmation: 'CONFIRM_EXISTING_THREAD', expectedRevision: assigned.snapshot.revision });
  return { taskId, snapshot: await request('/api/state') };
}

async function main() {
  const service = await startLocalService({ databasePath, port: 0 });
  const base = service.http.origin;
  const request = client(base);
  const thread = 'manual-relay-worker4-20261214';
  const fixtureThread = 'manual-fifo-fixture-20261214';
  step('service-started', { base, databasePath });

  const worker = await createAssignedTask(request, {
    title: 'Worker 4 12-14 · 通信工具故障修复（手动通道验证）',
    goal: '定位 Codex 原生 Thread 工具缺失所属层级，实现保留 SQLite/队列/看板的手动派发与回填适配器，并用真实服务验证 FIFO、重复拒绝、未知不重发和退回续办。',
    owner: 'Worker 4 12-14',
    threadId: thread,
    profileLabel: '人工中继 · 无 Host 原生通道'
  });
  const workerTask = worker.snapshot.snapshot.tasks.find(task => task.id === worker.taskId);
  check('task-assigned-and-bound', workerTask.status === 'assigned' && workerTask.executorThread === thread, { status: workerTask.status });
  step('worker-task-created', { taskId: worker.taskId, status: workerTask.status });

  const mcp = startMcp();
  let handoff;
  try {
    const init = await mcp.call('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'live-manual-check', version: '1' } });
    check('mcp-initialized', init.result?.serverInfo?.name === 'harness-collaboration');
    await mcp.invoke('collab_enqueue_thread_task', { taskId: worker.taskId, threadId: thread });
    const tools = await mcp.call('tools/list', {});
    const names = tools.result.tools.map(tool => tool.name);
    check('mcp-exposes-manual-tools', ['collab_prepare_manual_handoff', 'collab_read_manual_handoff', 'collab_submit_manual_result', 'collab_scan_manual_relay'].every(name => names.includes(name)), { toolCount: names.length });
    check('mcp-has-no-native-thread-tools', !names.some(name => /send_message_to_thread|wait_threads|read_thread/.test(name)));

    handoff = await mcp.invoke('collab_prepare_manual_handoff', {
      taskId: worker.taskId, threadId: thread, workerLabel: 'Worker 4 12-14',
      confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString()
    });
    check('handoff-allowed', handoff.sendAllowed === true, handoff);
    check('handoff-package-written', existsSync(handoff.packagePath), { packagePath: handoff.packagePath });
    check('handoff-prompt-bounded', handoff.promptBytes <= 1000, { promptBytes: handoff.promptBytes });
    const packageText = readFileSync(handoff.packagePath, 'utf8');
    check('handoff-package-has-template', /RESULT/.test(packageText) && /回填/.test(packageText));
    step('handoff-prepared', { dispatchId: handoff.dispatchId, packagePath: handoff.packagePath, promptBytes: handoff.promptBytes });

    const duplicate = await mcp.invoke('collab_prepare_manual_handoff', {
      taskId: worker.taskId, threadId: thread, workerLabel: 'Worker 4 12-14',
      confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString()
    });
    check('duplicate-handoff-rejected', duplicate.sendAllowed === false && duplicate.reason === 'IDEMPOTENCY_KEY_ALREADY_CLAIMED', duplicate);
    const reread = await mcp.invoke('collab_read_manual_handoff', { dispatchId: handoff.dispatchId });
    check('handoff-reread-stable', reread.packageSha256 === handoff.packageSha256);

    const reply = process.env.COLLAB_LIVE_REPLY || readFileSync(join(repoRoot, 'runs', 'collaboration', 'manual', 'worker4-result.md'), 'utf8');
    const submitted = await mcp.invoke('collab_submit_manual_result', {
      taskId: worker.taskId, dispatchId: handoff.dispatchId, workerLabel: 'Worker 4 12-14',
      confirmation: 'CONFIRM_MANUAL_REPLY', replyText: reply
    });
    check('result-submitted-not-accepted', submitted.task.status === 'submitted' && submitted.requiresPrimaryAcceptance === true, { status: submitted.task.status });
    const notes = JSON.parse(submitted.task.submission.notes);
    check('manual-metadata-recorded', notes.transport === 'manual' && notes.host_verification === 'none' && /^[a-f0-9]{64}$/.test(notes.reply_sha256), notes);
    step('result-submitted', { taskId: worker.taskId, dispatchId: handoff.dispatchId, replySha256: notes.reply_sha256 });
  } finally {
    mcp.close();
  }

  // FIFO fixture pair on a separate thread, driven through the real HTTP manual endpoints.
  const fixtureA = await createAssignedTask(request, { title: 'FIFO fixture A', goal: 'Synthetic FIFO head', owner: 'Fixture Worker', threadId: fixtureThread, profileLabel: 'manual fixture' });
  const fixtureB = await createAssignedTask(request, { title: 'FIFO fixture B', goal: 'Synthetic FIFO tail', owner: 'Fixture Worker', threadId: fixtureThread, profileLabel: 'manual fixture' });
  let fixtureRevision = (await request('/api/state')).snapshot.revision;
  for (const taskId of [fixtureA.taskId, fixtureB.taskId]) {
    const enqueued = await request('/api/command', { command: 'enqueueThreadTask', args: { taskId, threadId: fixtureThread }, expectedRevision: fixtureRevision });
    fixtureRevision = enqueued.snapshot.revision;
  }
  const fixtureReply = taskId => ['RESULT', 'Worker：Fixture Worker', `任务：${taskId}`, '状态：completed', '实际完成：合成 FIFO 夹具执行完成', '关键结论：串行闸门有效', '修改文件：无', '验证结果：合成夹具', '证据路径：runs/collaboration/manual/fixture.json', '剩余阻塞：无', '建议下一动作：主对话验收', '需要其他Worker配合的事项：无'].join('\n');

  const preparedA = await request('/api/manual/handoff', { taskId: fixtureA.taskId, threadId: fixtureThread, workerLabel: 'Fixture Worker', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  check('fixture-head-prepared', preparedA.result.sendAllowed === true);
  const blockedB = await request('/api/manual/handoff', { taskId: fixtureB.taskId, threadId: fixtureThread, workerLabel: 'Fixture Worker', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() }).then(value => ({ ok: value })).catch(error => ({ error }));
  check('fifo-tail-blocked-before-acceptance', Boolean(blockedB.error) && ['THREAD_TASK_PENDING', 'QUEUE_DISPATCH_REQUIRED'].includes(blockedB.error.code), { code: blockedB.error?.code });

  await request('/api/manual/result', { taskId: fixtureA.taskId, dispatchId: preparedA.result.dispatchId, workerLabel: 'Fixture Worker', confirmation: 'CONFIRM_MANUAL_REPLY', replyText: fixtureReply(fixtureA.taskId) });
  const afterSubmit = await request('/api/state');
  check('fixture-a-submitted', afterSubmit.snapshot.tasks.find(task => task.id === fixtureA.taskId).status === 'submitted');
  const stillBlocked = await request('/api/manual/handoff', { taskId: fixtureB.taskId, threadId: fixtureThread, workerLabel: 'Fixture Worker', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() }).then(value => ({ ok: value })).catch(error => ({ error }));
  check('fifo-tail-blocked-while-awaiting-review', Boolean(stillBlocked.error), { code: stillBlocked.error?.code });

  await request('/api/command', { command: 'acceptResult', args: { taskId: fixtureA.taskId, note: 'synthetic fixture acceptance' }, expectedRevision: afterSubmit.snapshot.revision });
  const afterAccept = await request('/api/state');
  const fixtureBState = afterAccept.snapshot.tasks.find(task => task.id === fixtureB.taskId);
  if (fixtureBState.status === 'blocked') {
    await request('/api/command', { command: 'transition', args: { taskId: fixtureB.taskId, status: fixtureBState.resumeStatus || 'assigned' }, expectedRevision: afterAccept.snapshot.revision });
  }
  const preparedB = await request('/api/manual/handoff', { taskId: fixtureB.taskId, threadId: fixtureThread, workerLabel: 'Fixture Worker', confirmation: 'CONFIRM_MANUAL_HANDOFF', observedState: 'idle', observedAt: new Date().toISOString() });
  check('fifo-tail-runs-after-acceptance', preparedB.result.sendAllowed === true);
  await request('/api/manual/result', { taskId: fixtureB.taskId, dispatchId: preparedB.result.dispatchId, workerLabel: 'Fixture Worker', confirmation: 'CONFIRM_MANUAL_REPLY', replyText: fixtureReply(fixtureB.taskId) });
  step('fifo-fixture-complete', { a: fixtureA.taskId, b: fixtureB.taskId });

  const runningExport = await request('/api/state');
  const workerSnapshot = runningExport.snapshot.tasks.find(task => task.id === worker.taskId);
  check('worker-task-awaiting-primary', workerSnapshot.status === 'submitted', { status: workerSnapshot.status });
  await service.close();

  // Restart the real service on the same database: nothing resent, nothing auto-accepted.
  const restarted = await startLocalService({ databasePath, port: 0 });
  const request2 = client(restarted.http.origin);
  await request2('/api/session', {});
  const scan = await request2('/api/manual/status?includePreview=1&includeSettled=1');
  check('scan-after-restart-sees-record', scan.items.some(item => item.taskId === worker.taskId), { count: scan.count });
  const stateAfterRestart = await request2('/api/state');
  check('restart-keeps-submitted', stateAfterRestart.snapshot.tasks.find(task => task.id === worker.taskId).status === 'submitted');
  await restarted.close();

  const repository = openCollaborationRepository(databasePath);
  const dispatches = repository.listDispatches(worker.taskId);
  check('no-auto-resend-after-restart', dispatches.length === 1, { dispatches: dispatches.length });
  check('dispatch-transport-persisted', dispatches[0].transport === 'manual');
  check('queue-item-persisted-claimed', repository.getThreadQueueItem(worker.taskId).state === 'claimed');
  const exportPath = join(repoRoot, 'runs', 'collaboration', 'manual', `live-export-${worker.taskId}.json`);
  writeFileSync(exportPath, repository.exportJSON(), 'utf8');
  const taskEvents = repository.listEvents(worker.taskId).map(event => event.type);
  check('event-history-append-only', taskEvents.includes('created') && taskEvents.includes('submitted'), { taskEvents });
  repository.close();

  evidence.finishedAt = new Date().toISOString();
  evidence.summary = { taskId: worker.taskId, thread, dispatchId: handoff.dispatchId, taskStatus: 'submitted', exportPath };
  evidence.ok = evidence.assertions.every(item => item.ok);
  const outPath = join(repoRoot, 'runs', 'collaboration', 'manual', `live-check-${new Date().toISOString().replace(/[:.]/g, '-')}.json`);
  writeFileSync(outPath, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
  process.stdout.write(`${JSON.stringify({ ok: evidence.ok, evidencePath: outPath, assertions: evidence.assertions.length, workDir, exportPath, taskId: worker.taskId }, null, 2)}\n`);
}

main().catch(error => {
  evidence.finishedAt = new Date().toISOString();
  evidence.ok = false;
  evidence.failure = { code: error.code || 'ERROR', message: error.message, details: error.details || null };
  const outPath = join(repoRoot, 'runs', 'collaboration', 'manual', `live-check-failed-${Date.now()}.json`);
  writeFileSync(outPath, `${JSON.stringify(evidence, null, 2)}\n`, 'utf8');
  process.stderr.write(`${JSON.stringify({ ok: false, message: error.message, evidencePath: outPath }, null, 2)}\n`);
  process.exitCode = 1;
});
