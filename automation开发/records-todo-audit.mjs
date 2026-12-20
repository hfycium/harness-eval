// Read-only audit for the evaluation records page and the collaboration todo entry.
// It serves the repository in-process, drives Microsoft Edge headless, and reports
// data/DOM anomalies without changing any evaluation data.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { writeFile, mkdir } from 'node:fs/promises';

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

const suspicious = /(\uFFFD|ï¿½|â€|Ã[\u0080-\u00BF]|Ð[\u0080-\u00BF]|\?\?)|\u00A0|\u200B|\u3000| {3,}/;

const report = { generatedAt: new Date().toISOString(), origin, pages: {}, issues: [] };
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: edgePath, args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-gpu-compositing', '--disable-gpu-rasterization', '--in-process-gpu'] });

  // ---------- records page (desktop) ----------
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const consoleErrors = [];
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  page.on('pageerror', error => consoleErrors.push(`pageerror: ${error.message}`));
  page.on('requestfailed', request => consoleErrors.push(`requestfailed: ${request.url()} ${request.failure()?.errorText}`));
  await page.goto(`${origin}/dashboard/records.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('#records-list .record-group').length > 0, { timeout: 20000 });
  await page.waitForTimeout(2500);

  const dataAudit = await page.evaluate(() => {
    const list = rows.map((row, index) => ({
      index, dataset: row.dataset, taskId: row.taskId, task: row.task, product: row.product,
      instance: row.instance, batch: row.batch, runid: row.runid, rawScore: row.rawScore,
      reportScore: row.reportScore, pilot: !!row.pilot, taskExcluded: !!row.taskExcluded,
      state: row.state, result: row.result, reason: row.reason, time: row.time,
      tokens: row.tokens, model: row.model, boundary: row.boundary,
      linkPaths: (row.links ?? []).map(link => link.path),
    }));
    const text = [];
    for (const row of rows) {
      for (const [key, value] of Object.entries(row)) {
        if (typeof value === 'string') text.push({ index: row.indexHint ?? null, field: key, value });
      }
    }
    return { list, texts: text };
  });

  const strings = [];
  for (const row of dataAudit.list) {
    for (const field of ['task', 'product', 'instance', 'batch', 'runid', 'state', 'result', 'reason', 'time', 'tokens', 'model', 'boundary']) {
      if (typeof row[field] === 'string') strings.push({ scope: `row:${row.index}`, field, value: row[field] });
    }
  }
  const domTexts = await page.evaluate(() => {
    const nodes = [];
    const walker = document.createTreeWalker(document.querySelector('#records-list'), NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const value = walker.currentNode.nodeValue;
      if (!value || !value.trim()) continue;
      const parent = walker.currentNode.parentElement;
      nodes.push({ tag: parent?.tagName ?? '', cls: parent?.className ?? '', value });
    }
    return nodes;
  });
  for (const node of domTexts) strings.push({ scope: 'dom', field: `${node.tag}.${node.cls}`, value: node.value });

  const encodingHits = [];
  for (const item of strings) {
    const match = item.value.match(suspicious);
    if (match) encodingHits.push({ scope: item.scope, field: item.field, match: JSON.stringify(match[0]), sample: item.value.slice(0, 160) });
  }

  const groupOrder = await page.evaluate(() => ({
    normal: [...document.querySelectorAll('#records-list > article.record-group h3')].map(node => node.textContent.trim()),
    excluded: document.querySelector('#records-excluded-history') ? [...document.querySelectorAll('#records-excluded-history .record-group-heading h3')].map(node => node.textContent.trim()) : [],
    excludedOpen: document.querySelector('#records-excluded-history')?.open ?? null,
    excludedIsLast: (() => {
      const container = document.querySelector('#records-list');
      if (!container) return null;
      const children = [...container.children];
      const last = children.at(-1);
      return last?.id === 'records-excluded-history' ? true : last?.className ?? null;
    })(),
    totalGroups: document.querySelectorAll('#records-list .record-group').length,
    countText: document.querySelector('#records-count')?.textContent ?? '',
  }));

  const renderedCells = await page.evaluate(() => {
    const cells = [];
    for (const group of document.querySelectorAll('#records-list .record-group')) {
      const title = group.querySelector('.record-group-heading h3')?.textContent.trim() ?? '';
      const excluded = !!group.closest('#records-excluded-history');
      const headers = [...group.querySelectorAll('thead th')].map(node => node.textContent.trim());
      for (const tr of group.querySelectorAll('tbody tr')) {
        const rowKey = tr.querySelector('th')?.textContent.trim() ?? '';
        [...tr.querySelectorAll('td')].forEach((td, columnIndex) => {
          const runs = [...td.querySelectorAll('details.matrix-run')];
          cells.push({
            title, excluded, rowKey, product: headers[columnIndex + 1] ?? '',
            empty: td.querySelector('.matrix-empty')?.textContent.trim() ?? '',
            runs: runs.map(run => ({
              state: run.querySelector('.matrix-state')?.textContent.trim() ?? '',
              stateClass: run.querySelector('.matrix-state')?.className ?? '',
              kind: run.querySelector('.matrix-kind')?.textContent.trim() ?? '',
              open: run.open,
            })),
          });
        });
      }
    }
    return cells;
  });

  const links = await page.evaluate(() => [...document.querySelectorAll('#records-list a[href]')].map(anchor => ({ href: anchor.getAttribute('href'), label: anchor.textContent.trim() })));

  // ---------- duplicate + status analysis ----------
  const canonicalRunIds = new Set(['见运行记录', '未关联', '未记录', '未提供逐运行 ID', '产品原生 run_id 未记录', '未创建；产品会话未提交']);
  const byRunId = new Map();
  for (const row of dataAudit.list) {
    const id = String(row.runid ?? '');
    if (!id || canonicalRunIds.has(id) || /未记录|未创建|未提供/.test(id)) continue;
    if (!byRunId.has(id)) byRunId.set(id, []);
    byRunId.get(id).push(row);
  }
  const duplicateRunIds = [...byRunId.entries()].filter(([, items]) => items.length > 1)
    .map(([id, items]) => ({ runid: id, occurrences: items.map(item => ({ index: item.index, taskId: item.taskId, product: item.product, instance: item.instance, batch: item.batch })) }));

  const identityDuplicates = [];
  const byIdentity = new Map();
  for (const row of dataAudit.list) {
    const key = [row.dataset, row.taskId ?? row.task, row.product, row.instance ?? row.batch].join('¦');
    if (!byIdentity.has(key)) byIdentity.set(key, []);
    byIdentity.get(key).push(row);
  }
  for (const [key, items] of byIdentity) {
    if (items.length > 1) identityDuplicates.push({ key, batches: items.map(item => item.batch) });
  }

  const blankness = new Map();
  for (const cell of renderedCells) {
    const entry = blankness.get(cell.title) ?? { empty: 0, filled: 0, rows: new Set() };
    if (cell.runs.length) entry.filled += 1; else entry.empty += 1;
    entry.rows.add(cell.rowKey);
    blankness.set(cell.title, entry);
  }
  const blankTables = [...blankness.entries()].map(([title, entry]) => ({ title, empty: entry.empty, filled: entry.filled, rows: entry.rows.size, emptyRatio: entry.filled + entry.empty ? Number((entry.empty / (entry.filled + entry.empty)).toFixed(3)) : 0 }))
    .sort((a, b) => b.emptyRatio - a.emptyRatio);

  const statusBuckets = new Map();
  for (const cell of renderedCells) for (const run of cell.runs) statusBuckets.set(run.state, (statusBuckets.get(run.state) ?? 0) + 1);

  // rows that carry a score but render as unrun/unlinked/unscored
  const suspiciousStatus = [];
  for (const row of dataAudit.list) {
    const scored = typeof row.rawScore === 'string' && ['passed', 'failed', 'ambiguous'].includes(row.rawScore);
    if (!scored) continue;
    suspiciousStatus.push({ index: row.index, taskId: row.taskId, product: row.product, instance: row.instance, rawScore: row.rawScore, state: row.state, result: row.result, batch: row.batch });
  }

  await page.close();

  // ---------- evidence link accessibility ----------
  const checkPage = await browser.newPage();
  const uniqueHrefs = [...new Map(links.map(link => [link.href, link])).values()];
  const linkResults = [];
  for (const link of uniqueHrefs) {
    const url = new URL(link.href, `${origin}/dashboard/records.html`).toString();
    try {
      const response = await checkPage.request.get(url, { timeout: 15000 });
      linkResults.push({ href: link.href, label: link.label, status: response.status() });
    } catch (error) {
      linkResults.push({ href: link.href, label: link.label, status: `error: ${error.message.slice(0, 80)}` });
    }
  }
  await checkPage.close();

  report.pages.records = {
    rowCount: dataAudit.list.length,
    groupOrder,
    encodingHits,
    duplicateRunIds,
    identityDuplicates,
    blankTables,
    statusBuckets: Object.fromEntries(statusBuckets),
    suspiciousStatus,
    links: { total: uniqueHrefs.length, broken: linkResults.filter(item => item.status !== 200) },
    consoleErrors,
    datasetCounts: dataAudit.list.reduce((acc, row) => { acc[`${row.dataset}/${row.taskId}`] = (acc[`${row.dataset}/${row.taskId}`] ?? 0) + 1; return acc; }, {}),
  };
  report.pages.recordsSamples = { broken: linkResults.filter(item => item.status !== 200).slice(0, 20) };

  // ---------- narrow viewport ----------
  const narrow = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const narrowErrors = [];
  narrow.on('pageerror', error => narrowErrors.push(error.message));
  await narrow.goto(`${origin}/dashboard/records.html`, { waitUntil: 'domcontentloaded' });
  await narrow.waitForFunction(() => document.querySelectorAll('#records-list .record-group').length > 0, { timeout: 20000 });
  report.pages.narrow = await narrow.evaluate(() => ({
    horizontalOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
    countText: document.querySelector('#records-count')?.textContent ?? '',
    excludedOpen: document.querySelector('#records-excluded-history')?.open ?? null,
  }));
  report.pages.narrow.errors = narrowErrors;
  await narrow.close();

  // ---------- navigation ----------
  const nav = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const navErrors = [];
  nav.on('pageerror', error => navErrors.push(error.message));
  const navResults = [];
  for (const [path, expect] of [['dashboard/index.html', '总览'], ['dashboard/records.html', '评测记录'], ['dashboard/collaboration.html', '协作任务']]) {
    try {
      const response = await nav.goto(`${origin}/${path}`, { waitUntil: 'domcontentloaded' });
      const active = await nav.evaluate(() => document.querySelector('.page-nav .active')?.textContent ?? '');
      navResults.push({ path, status: response?.status() ?? null, active, expected: expect });
    } catch (error) {
      navResults.push({ path, status: `error: ${error.message.slice(0, 80)}`, active: '', expected: expect });
    }
  }
  report.pages.navigation = navResults;
  report.pages.navigationErrors = navErrors;
  await nav.close();

  // ---------- collaboration / todo entry ----------
  const collab = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const collabErrors = [];
  collab.on('pageerror', error => collabErrors.push(`pageerror: ${error.message}`));
  collab.on('console', message => { if (message.type() === 'error') collabErrors.push(message.text()); });
  await collab.goto(`${origin}/dashboard/collaboration.html`, { waitUntil: 'domcontentloaded' });
  await collab.waitForTimeout(3500);
  report.pages.collaboration = await collab.evaluate(() => ({
    navActive: document.querySelector('.page-nav .active')?.textContent ?? '',
    tabs: [...document.querySelectorAll('[role="tab"], .tab, nav a')].map(node => node.textContent.trim()).slice(0, 20),
    buttons: [...document.querySelectorAll('button')].map(node => node.textContent.trim()).slice(0, 25),
    bodyText: (document.body.innerText || '').slice(0, 1200),
    hasTodoView: /待办/.test(document.body.innerText || ''),
  }));
  report.pages.collaborationErrors = collabErrors;
  await collab.close();
} catch (error) {
  report.issues.push(`audit failed: ${error.stack ?? error.message}`);
} finally {
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

const outDir = resolve(repoRoot, 'runs/review/records-todo-audit-20261214');
await mkdir(outDir, { recursive: true });
const outFile = resolve(outDir, process.argv[2] || 'audit-report.json');
await writeFile(outFile, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ outFile, issues: report.issues, recordsRows: report.pages.records?.rowCount, encodingHits: report.pages.records?.encodingHits?.length ?? 0, duplicateRunIds: report.pages.records?.duplicateRunIds?.length ?? 0, brokenLinks: report.pages.records?.links?.broken?.length ?? 0, consoleErrors: report.pages.records?.consoleErrors?.length ?? 0, narrowOverflow: report.pages.narrow?.horizontalOverflow, nav: report.pages.navigation?.map(item => `${item.path}:${item.status}:${item.active}`) }));
