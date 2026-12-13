import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require('../tools/yuanbao-playwright-probe/node_modules/playwright');
const edgePath = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const localEntry = process.env.COLLAB_LIVE_LOCAL_ENTRY || 'http://127.0.0.1:8000/dashboard/collaboration.html';
const sharedEntry = process.env.COLLAB_LIVE_SHARED_ENTRY || 'http://127.0.0.1:8787/collaboration.html';
let browser;
try {
  const staleHtml = await fetch(localEntry, { headers: { 'if-modified-since': 'Sun, 13 Dec 2026 03:41:43 GMT' }, cache: 'no-store' });
  assert.equal(staleHtml.status, 200, 'an older cached HTML copy must revalidate to the updated document');
  assert.match(await staleHtml.text(), /collaboration-api-store\.js\?v=collab-todos-20261213-1/);
  browser = await chromium.launch({ headless: true, executablePath: edgePath, args: ['--disable-gpu','--disable-software-rasterizer','--disable-gpu-compositing','--disable-gpu-rasterization','--in-process-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const page = await context.newPage();
  let wrongOriginApiPosts = 0;
  let versionedAdapterRequests = 0;
  const localOrigin = new URL(localEntry).origin;
  page.on('request', request => {
    const url = new URL(request.url());
    if (request.method() === 'POST' && url.origin === localOrigin && url.pathname === '/api/session') wrongOriginApiPosts++;
    if (url.pathname.endsWith('/collaboration-api-store.js') && url.searchParams.get('v') === 'collab-todos-20261213-1') versionedAdapterRequests++;
  });
  await page.goto(localEntry, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('#new-task')?.disabled, { timeout: 15000 });
  assert.equal(await page.locator('#storage-mode-banner').isVisible(), false);
  const fromStatic = await page.evaluate(async () => {
    const response = await fetch(`${location.protocol}//${location.hostname}:8787/api/state`, { credentials: 'include', cache: 'no-store' });
    if (!response.ok) throw new Error(`shared state HTTP ${response.status}`);
    const snapshot = (await response.json()).snapshot;
    const todoResponse = await fetch(`${location.protocol}//${location.hostname}:8787/api/todos`, { credentials: 'include', cache: 'no-store' });
    if (!todoResponse.ok) throw new Error(`todo projection HTTP ${todoResponse.status}`);
    const todos = (await todoResponse.json()).todos;
    return { revision: snapshot.revision, tasks: snapshot.tasks.map(task => ({ id: task.id, status: task.status })).sort((a, b) => a.id.localeCompare(b.id)), todoCounts: todos.counts, evaluationRows: todos.evaluation.length };
  });
  assert.equal(await page.locator('#task-list .collab-task-card').count(), fromStatic.tasks.length);
  await page.click('#show-todos');
  await page.waitForFunction(() => document.querySelector('#todo-summary')?.textContent.includes('跨批冲突组'));
  assert.ok((await page.locator('#todo-list').innerText()).includes('跨批状态冲突'));
  await page.goto(sharedEntry, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('#new-task')?.disabled, { timeout: 15000 });
  const fromService = await page.evaluate(async () => {
    const response = await fetch('/api/state', { credentials: 'same-origin', cache: 'no-store' });
    if (!response.ok) throw new Error(`shared state HTTP ${response.status}`);
    const snapshot = (await response.json()).snapshot;
    const todosResponse = await fetch('/api/todos', { credentials: 'same-origin', cache: 'no-store' });
    if (!todosResponse.ok) throw new Error(`todo projection HTTP ${todosResponse.status}`);
    const todos = (await todosResponse.json()).todos;
    return { revision: snapshot.revision, tasks: snapshot.tasks.map(task => ({ id: task.id, status: task.status })).sort((a, b) => a.id.localeCompare(b.id)), todoCounts: todos.counts, evaluationRows: todos.evaluation.length };
  });
  assert.deepEqual(fromStatic, fromService);
  assert.equal(await page.locator('#task-list .collab-task-card').count(), fromService.tasks.length);
  await page.goto(localEntry, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('#new-task')?.disabled, { timeout: 15000 });
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('#new-task')?.disabled, { timeout: 15000 });
  assert.equal(wrongOriginApiPosts, 0);
  assert.ok(versionedAdapterRequests >= 3, `expected versioned adapter on all local page loads, got ${versionedAdapterRequests}`);
  console.log(JSON.stringify({ live8000Connected: true, live8787Connected: true, sameSharedSnapshot: true, taskCount: fromStatic.tasks.length, todoCounts: fromStatic.todoCounts, evaluationRows: fromStatic.evaluationRows, conflictRowsRendered: true, revision: fromStatic.revision, staleHtmlRevalidated: true, ordinaryReloadLoadedVersionedAdapter: true, requestsPostedToStaticApi: wrongOriginApiPosts, isolatedBrowserContext: true, writesPerformed: false }));
  await context.close();
} finally { await browser?.close(); }
