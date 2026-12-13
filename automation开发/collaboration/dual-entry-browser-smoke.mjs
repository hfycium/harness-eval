import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { openCollaborationRepository } from './sqlite-repository.mjs';
import { createCollaborationHttpService } from './local-service.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('../tools/yuanbao-playwright-probe/node_modules/playwright');
const edgePath = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const dashboardRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../dashboard');
const tempRoot = mkdtempSync(join(tmpdir(), 'collab-cross-origin-smoke-'));
const repository = openCollaborationRepository(join(tempRoot, 'smoke.sqlite'));
const staticServer = createServer((request, response) => {
  const url = new URL(request.url || '/', 'http://127.0.0.1');
  const asset = basename(url.pathname);
  if (!['collaboration.html', 'collaboration.css', 'collaboration.js', 'collaboration-store.js', 'collaboration-api-store.js'].includes(asset)) {
    response.writeHead(404); response.end(); return;
  }
  const contentTypes = { 'collaboration.html': 'text/html; charset=utf-8', 'collaboration.css': 'text/css; charset=utf-8', 'collaboration.js': 'text/javascript; charset=utf-8', 'collaboration-store.js': 'text/javascript; charset=utf-8', 'collaboration-api-store.js': 'text/javascript; charset=utf-8' };
  response.writeHead(200, { 'content-type': contentTypes[asset], 'cache-control': 'no-store' });
  response.end(readFileSync(join(dashboardRoot, asset)));
});
let browser;
let api;
try {
  await new Promise(resolveListen => staticServer.listen(0, '127.0.0.1', resolveListen));
  const staticOrigin = `http://localhost:${staticServer.address().port}`;
  api = await createCollaborationHttpService({ repository, port: 0, host: '127.0.0.1', allowedOrigins: [staticOrigin] });
  const localEntry = `${staticOrigin}/dashboard/collaboration.html`;
  const sharedEntry = `${api.origin.replace('127.0.0.1', 'localhost')}/collaboration.html`;
  browser = await chromium.launch({ headless: true, executablePath: edgePath, args: ['--disable-gpu','--disable-software-rasterizer','--disable-gpu-compositing','--disable-gpu-rasterization','--in-process-gpu'] });
  const context = await browser.newContext({ viewport: { width: 1280, height: 850 } });
  const page = await context.newPage();
  const legacySnapshot = JSON.stringify({ legacyMarker: 'preserve-this-local-copy' });
  await page.addInitScript(({ legacySnapshot, apiOrigin }) => {
    window.localStorage.setItem('harnessEval.collaboration.tasks.v1', legacySnapshot);
    window.HARNESS_COLLAB_API_ORIGIN = apiOrigin;
  }, { legacySnapshot, apiOrigin: api.origin.replace('127.0.0.1', 'localhost') });
  await page.goto(localEntry, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => !document.querySelector('#new-task')?.disabled);
  assert.match(await page.locator('#storage-mode-label').textContent(), /共享 SQLite/);
  assert.equal(await page.locator('#export-legacy-local').isVisible(), true);
  assert.equal(await page.locator('#storage-mode-banner').isVisible(), true);
  await page.locator('#new-task').click();
  await page.locator('#task-title').fill('Synthetic cross-entry task');
  await page.locator('#task-goal').fill('Verify direct shared SQLite reads and writes from both origins.');
  await page.locator('#task-form button[type="submit"]').click();
  await page.getByRole('button', { name: /Synthetic cross-entry task/ }).waitFor();
  await page.goto(sharedEntry, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Synthetic cross-entry task/ }).waitFor();
  await page.getByRole('button', { name: /Synthetic cross-entry task/ }).click();
  await page.getByRole('button', { name: '标记待执行' }).click();
  await page.goto(localEntry, { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /Synthetic cross-entry task/ }).click();
  await page.locator('#task-detail .status-chip.status-ready').waitFor();
  assert.equal(await page.evaluate(() => window.localStorage.getItem('harnessEval.collaboration.tasks.v1')), legacySnapshot);
  await api.close();
  api = null;
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('#notice').waitFor({ state: 'visible' });
  assert.match(await page.locator('#notice').textContent(), /没有切换或写入另一份数据/);
  assert.equal(await page.locator('#new-task').isDisabled(), true);
  assert.equal(await page.evaluate(() => window.localStorage.getItem('harnessEval.collaboration.tasks.v1')), legacySnapshot);
  console.log(JSON.stringify({ localEntry: '8000 static-entry equivalent', sharedEntry: '8787 SQLite-service equivalent', sharedTaskVisibleAcrossOrigins: true, writesFromBothOrigins: true, legacyLocalDataPreserved: true, serviceFailureDisablesWrites: true, temporaryDatabase: true }));
  await context.close();
} finally {
  await browser?.close();
  if (api) await api.close();
  repository.close();
  await new Promise(resolveClose => staticServer.close(resolveClose));
  rmSync(tempRoot, { recursive: true, force: true });
}
