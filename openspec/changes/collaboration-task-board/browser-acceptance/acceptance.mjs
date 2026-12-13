import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const playwrightModule = process.env.PLAYWRIGHT_MODULE || 'D:/npm-global/node_modules/@playwright/cli/node_modules/playwright';
const { chromium } = require(playwrightModule);
const baseUrl = process.env.COLLAB_DASHBOARD_URL || 'http://localhost:8000/dashboard/collaboration.html';
const outputDir = here;
const errors = [];
const browser = await chromium.launch({ headless: false, channel: 'msedge' });
const context = await browser.newContext({ viewport: { width: 1365, height: 900 }, acceptDownloads: true });
await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(baseUrl).origin });
const page = await context.newPage();
const promptResponses = ['下级执行者 A', 'thread-m1-acceptance', '人工复核通过'];
page.on('dialog', async dialog => {
  if (dialog.type() === 'prompt') await dialog.accept(promptResponses.shift() ?? '');
  else await dialog.dismiss();
});
page.on('pageerror', error => errors.push(error.message));

async function waitUntil(fn, message, timeout = 5000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    if (await fn()) return;
    await page.waitForTimeout(50);
  }
  throw new Error(`Timed out: ${message}`);
}
async function savedState(targetPage = page) {
  return targetPage.evaluate(() => JSON.parse(localStorage.getItem('harnessEval.collaboration.tasks.v1') || '{"revision":0,"tasks":[],"events":[]}'));
}
async function captureLayout(targetPage, width, height, screenshotName) {
  await targetPage.setViewportSize({ width, height });
  await targetPage.waitForTimeout(150);
  const metrics = await targetPage.evaluate(() => ({
    width: innerWidth,
    height: innerHeight,
    documentWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
    columns: getComputedStyle(document.querySelector('.collab-workspace')).gridTemplateColumns
  }));
  assert.ok(metrics.documentWidth <= metrics.width, `document overflow at ${width}: ${JSON.stringify(metrics)}`);
  assert.ok(metrics.bodyWidth <= metrics.width, `body overflow at ${width}: ${JSON.stringify(metrics)}`);
  await targetPage.screenshot({ path: path.join(outputDir, screenshotName), fullPage: true });
  return metrics;
}

try {
  await page.goto(baseUrl, { waitUntil: 'networkidle' });
  assert.equal(await page.title(), 'Harness 评测 · 协作任务');
  const httpStatus = await page.evaluate(() => document.readyState);
  assert.equal(httpStatus, 'complete');
  const desktopMetrics = await captureLayout(page, 1365, 900, 'desktop-1365x900.png');
  assert.match(desktopMetrics.columns, /\s/);

  await page.getByRole('button', { name: '新建任务' }).click();
  await page.locator('#task-title').fill('M1 浏览器验收任务');
  await page.locator('#task-goal').fill('验证手工交接、结构化回传和最终验收。');
  await page.locator('#task-owner').fill('待分配');
  await page.locator('#task-thread').fill('thread-m1-acceptance');
  await page.locator('#task-inputs').fill('测试输入 | cases/smoke/input.txt | abc123');
  await page.locator('#task-deliverables').fill('结果摘要\n证据路径');
  await page.locator('#task-criteria').fill('事件历史完整\n刷新后状态保留');
  await page.getByRole('button', { name: '保存任务' }).click();
  await waitUntil(async () => (await savedState()).tasks.length === 1, 'task creation');
  const created = (await savedState()).tasks[0];
  assert.equal(created.title, 'M1 浏览器验收任务');
  assert.equal(created.status, 'draft');
  await page.getByRole('button', { name: '编辑' }).click();
  await page.locator('#task-goal').fill('编辑后：验证人工交接、结构化回传、最终验收和事件留痕。');
  await page.getByRole('button', { name: '保存任务' }).click();
  await waitUntil(async () => (await savedState()).events.some(event => event.type === 'edited'), 'task edit event');

  await page.getByRole('button', { name: '标记待执行' }).click();
  await waitUntil(async () => (await savedState()).tasks[0].status === 'ready', 'ready state');
  await page.getByRole('button', { name: '分配任务' }).click();
  await waitUntil(async () => (await savedState()).tasks[0].status === 'assigned', 'assigned state');
  assert.equal((await savedState()).tasks[0].owner, '下级执行者 A');

  await page.getByRole('button', { name: '生成交接提示词' }).click();
  const handoff = await page.locator('#handoff-prompt').inputValue();
  assert.match(handoff, /M1 浏览器验收任务/);
  assert.match(handoff, /主对话负责最终验收/);
  await page.getByRole('button', { name: '复制提示词' }).click();
  await waitUntil(async () => (await page.evaluate(() => navigator.clipboard.readText())).includes('M1 浏览器验收任务'), 'clipboard copy');
  await page.getByRole('button', { name: '关闭' }).last().click();

  await page.getByRole('button', { name: '开始执行' }).click();
  await waitUntil(async () => (await savedState()).tasks[0].status === 'in_progress', 'in progress state');
  await page.getByRole('button', { name: '提交执行结果' }).click();
  await page.locator('#result-summary').fill('下级对话完成结构化结果回传。');
  await page.locator('#result-outputs').fill('验收产物 | outputs/result.txt | def456');
  await page.locator('#result-files').fill('outputs/result.txt');
  await page.locator('#result-notes').fill('运行过程和产物引用已提供。');
  await page.getByRole('button', { name: '提交结果' }).click();
  await waitUntil(async () => (await savedState()).tasks[0].status === 'submitted', 'submitted state');
  assert.equal((await savedState()).tasks[0].submission.outputs[0].sha256, 'def456');
  await page.getByRole('button', { name: '验收通过' }).click();
  await waitUntil(async () => (await savedState()).tasks[0].status === 'accepted', 'accepted state');
  const beforeReload = await savedState();
  assert.deepEqual(beforeReload.events.map(event => event.type), ['created', 'edited', 'status_changed', 'assigned', 'status_changed', 'submitted', 'accepted']);
  await page.screenshot({ path: path.join(outputDir, 'desktop-task-detail.png'), fullPage: true });

  await page.reload({ waitUntil: 'networkidle' });
  await waitUntil(async () => (await savedState()).tasks[0].status === 'accepted', 'reload persistence');
  await page.locator('.collab-task-card').first().click();
  assert.match(await page.locator('#task-detail').innerText(), /任务历史/);
  assert.match(await page.locator('#task-detail').innerText(), /人工复核通过/);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: '导出 JSON' }).click();
  const download = await downloadPromise;
  const exportPath = path.join(outputDir, 'collaboration-export.json');
  await download.saveAs(exportPath);
  const exportData = JSON.parse(await fs.readFile(exportPath, 'utf8'));
  assert.equal(exportData.tasks[0].status, 'accepted');
  assert.equal(exportData.events.length, 7);

  const importContext = await browser.newContext({ viewport: { width: 1365, height: 900 } });
  const importPage = await importContext.newPage();
  await importPage.goto(baseUrl, { waitUntil: 'networkidle' });
  await importPage.getByRole('button', { name: '导入 JSON' }).click();
  await importPage.locator('#import-file').setInputFiles(exportPath);
  await waitUntil(async () => importPage.locator('#import-dialog').evaluate(dialog => dialog.open), 'import preview');
  assert.match(await importPage.locator('#import-preview').innerText(), /可新增任务：1/);
  await importPage.getByRole('button', { name: '确认合并' }).click();
  await waitUntil(async () => (await savedState(importPage)).tasks.length === 1, 'imported task');
  const importedState = await savedState(importPage);
  assert.equal(importedState.tasks[0].status, 'accepted');
  assert.ok(importedState.tasks[0].events.length > exportData.tasks[0].events.length);
  await importContext.close();

  const secondTab = await context.newPage();
  await secondTab.goto(baseUrl, { waitUntil: 'networkidle' });
  await page.getByRole('button', { name: '新建任务' }).click();
  await page.locator('#task-title').fill('并发写入任务');
  await page.locator('#task-goal').fill('验证 storage 事件和 revision 冲突提示。');
  await page.locator('#task-owner').fill('待分配');
  await page.getByRole('button', { name: '保存任务' }).click();
  await waitUntil(async () => secondTab.locator('#conflict-banner').isVisible(), 'cross-tab conflict banner');
  assert.match(await secondTab.locator('#task-list').innerText(), /并发写入任务/);
  assert.ok(await secondTab.getByRole('button', { name: '新建任务' }).isDisabled());
  await secondTab.reload({ waitUntil: 'networkidle' });
  assert.equal((await savedState(secondTab)).tasks.length, 2);
  await secondTab.close();

  const mobileMetrics = await captureLayout(page, 390, 844, 'mobile-390x844.png');
  assert.equal(mobileMetrics.columns.trim().split(/\s+/).length, 1, `mobile workspace should stack: ${mobileMetrics.columns}`);
  await page.getByRole('button', { name: '新建任务' }).click();
  const dialogBounds = await page.locator('#task-dialog').evaluate(dialog => {
    const r = dialog.getBoundingClientRect();
    return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, width: innerWidth, height: innerHeight, scrollHeight: dialog.scrollHeight, clientHeight: dialog.clientHeight };
  });
  assert.ok(dialogBounds.left >= 0 && dialogBounds.right <= dialogBounds.width, `mobile dialog exceeds viewport horizontally: ${JSON.stringify(dialogBounds)}`);
  assert.ok(dialogBounds.top >= 0 && dialogBounds.bottom <= dialogBounds.height, `mobile dialog exceeds viewport vertically: ${JSON.stringify(dialogBounds)}`);
  await page.locator('#task-title').fill('窄屏表单检查');
  await page.locator('#task-goal').fill('表单输入可用。');
  await page.screenshot({ path: path.join(outputDir, 'mobile-task-form.png'), fullPage: false });
  await page.getByRole('button', { name: '取消', exact: true }).click();
  const finalState = await savedState();
  assert.equal(finalState.tasks.length, 2, 'closing the mobile form must not create a task');
  assert.deepEqual(errors, [], `page errors: ${errors.join('; ')}`);

  const result = {
    browser: 'Microsoft Edge launched directly by Playwright (headed), isolated non-persistent contexts',
    browserVersion: browser.version(),
    url: baseUrl,
    desktop: desktopMetrics,
    mobile: mobileMetrics,
    mobileDialog: dialogBounds,
    workflow: 'create → assign → generate/copy prompt → submit structured result → primary accept → reload persistence → export/import → cross-tab conflict',
    exportedRevision: exportData.revision,
    exportedEvents: exportData.events.length,
    importedRevision: importedState.revision,
    finalTaskCount: finalState.tasks.length,
    pageErrors: errors,
    result: 'passed'
  };
  await fs.writeFile(path.join(outputDir, 'results.json'), JSON.stringify(result, null, 2) + '\n');
  console.log(JSON.stringify(result, null, 2));
} finally {
  await browser.close();
}
