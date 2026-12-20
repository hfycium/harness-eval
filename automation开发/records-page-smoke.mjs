import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const require = createRequire(import.meta.url);
const { chromium } = require('./tools/yuanbao-playwright-probe/node_modules/playwright');
const edgePath = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const contentTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.xlsx': 'application/octet-stream', '.pptx': 'application/octet-stream', '.pdf': 'application/pdf' };

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const filePath = resolve(repoRoot, `.${pathname}`);
    if (filePath !== repoRoot && !filePath.startsWith(`${repoRoot}${sep}`)) throw Object.assign(new Error('path outside repo'), { statusCode: 403 });
    const body = await readFile(filePath);
    response.writeHead(200, { 'content-type': contentTypes[extname(filePath).toLowerCase()] || 'application/octet-stream', 'cache-control': 'no-store' });
    response.end(body);
  } catch (error) {
    response.writeHead(error.statusCode || 404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end(error.statusCode === 403 ? 'forbidden' : 'not found');
  }
});

await new Promise(resolveListen => server.listen(0, '127.0.0.1', resolveListen));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: edgePath, args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-gpu-compositing', '--disable-gpu-rasterization', '--in-process-gpu'] });
  const page = await browser.newPage({ viewport: { width: 1365, height: 1000 } });
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto(`${origin}/dashboard/records.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('#records-list .record-group').length > 0, { timeout: 15000 });

  const excluded = page.locator('#records-excluded-history');
  assert.equal(await excluded.count(), 1, 'an excluded history section should render');
  assert.equal(await excluded.evaluate(node => node.open), false, 'excluded history must start collapsed');
  const excludedTitles = await excluded.locator('.record-group-heading h3').allTextContents();
  for (const id of ['115-31', '239-25', '458-24', '469-9', '58296', '177-6']) assert.ok(excludedTitles.some(title => title.includes(id)), `${id} should be in excluded history`);

  const normalTitles = await page.locator('#records-list > article.record-group .record-group-heading h3').allTextContents();
  for (const id of ['160-6', '269-43', '283-7', '565-19']) assert.ok(normalTitles.some(title => title.includes(id)), `${id} should remain in normal history`);
  assert.ok(!normalTitles.some(title => title.includes('177-6')), '177-6 is excluded from the current version and must not stay in the normal section');
  const stableTaskOrder = ['493-18', '160-6', '269-43', '565-19', '283-7'].map(id => normalTitles.findIndex(title => title.includes(id)));
  assert.ok(stableTaskOrder.every((position, index) => index === 0 || stableTaskOrder[index - 1] < position), 'relative order of normal groups must remain stable');

  await page.locator('#records-excluded-history > summary').click();
  assert.equal(await excluded.evaluate(node => node.open), true);
  const exclusionReasons = await excluded.locator('.record-exclusion-reason').allTextContents();
  assert.ok(exclusionReasons.some(reason => /当前统一包题面/.test(reason)) && exclusionReasons.some(reason => /单列阈值删除/.test(reason)) && exclusionReasons.some(reason => /正负金额与借贷列映射/.test(reason)), 'task exclusion reasons should be visible');
  const historicalRun = excluded.locator('.record-group').filter({ hasText: '239-25' }).locator('details.matrix-run').first();
  assert.ok(await historicalRun.count() > 0, 'historical run details should remain available');
  await historicalRun.locator('summary').click();
  assert.equal(await historicalRun.evaluate(node => node.open), true);
  assert.ok(await historicalRun.locator('.record-links a').count() > 0, 'historical evidence links should remain available');

  const search = page.locator('#records-search');
  await search.fill('239-25');
  assert.equal(await page.locator('#records-excluded-history').evaluate(node => node.open), true, 'filter rerender should preserve the disclosure state');
  assert.match(await page.locator('#records-count').textContent(), /已排除题组折叠/);
  assert.ok((await page.locator('#records-list .record-group').count()) >= 1);

  await page.locator('#records-excluded-history > summary').click();
  await search.fill('469-9');
  assert.equal(await page.locator('#records-excluded-history').count(), 1, 'the explicit whole-task exclusion flag remains authoritative for 469-9 candidate-run history');
  assert.ok((await page.locator('#records-excluded-history .record-group-heading h3').allTextContents()).some(title => title.includes('469-9')));

  await page.locator('#records-dataset').selectOption('SpreadsheetBench');
  await search.fill('177-6');
  assert.equal(await page.locator('#records-excluded-history').count(), 1, '177-6 is excluded from the current version by the 2026-12-14 ruling');
  assert.ok((await page.locator('#records-excluded-history .record-group-heading h3').allTextContents()).some(title => title.includes('177-6')));
  const exclude177 = page.locator('#records-excluded-history .record-group').filter({ hasText: '177-6' });
  assert.match(await exclude177.locator('.record-exclusion-reason').first().textContent(), /未纳入当前版本比较|排除/);
  const gapCells = await exclude177.locator('.matrix-empty').allTextContents();
  assert.equal(gapCells.filter(text => text.includes('未纳入当前版本比较')).length, 11, 'the 11 gaps stay labelled as not compared, never as product runs or failures');

  await search.fill('58296');
  assert.equal(await page.locator('#records-excluded-history').count(), 1, '58296 is explicitly excluded from admission');
  await page.locator('#records-dataset').selectOption('TheAgentCompany');
  await page.locator('#records-product').selectOption({ label: 'WorkBuddy' });
  await search.fill('报价');
  assert.equal(await page.locator('#records-excluded-history').count(), 0, 'free-form pending decision text must not classify a task as excluded');
  assert.ok((await page.locator('#records-list > article.record-group h3').allTextContents()).some(title => title.includes('多份报价')));
  assert.deepEqual(pageErrors, [], 'records page should not emit runtime exceptions');

  console.log(JSON.stringify({ status: 'records-page-smoke-passed', browser: 'Microsoft Edge headless', excludedGroups: excludedTitles, preservedNormalGroups: normalTitles, filters: ['dataset', 'product', 'search'], disclosure: 'collapsed-by-default; expansion retained through filters', pageErrors }));
} finally {
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}
