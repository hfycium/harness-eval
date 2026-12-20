// Real-browser acceptance for the evaluation records page and the unified todo view.
// Serves the repository on 127.0.0.1:8000 so the shared collaboration service (8787)
// sees the documented local origin. Read-only: no evaluation data is written.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(fileURLToPath(new URL('../', import.meta.url)));
const require = createRequire(import.meta.url);
const { chromium } = require('./tools/yuanbao-playwright-probe/node_modules/playwright');
const edgePath = process.env.EDGE_PATH || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const contentTypes = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.csv': 'text/csv; charset=utf-8', '.md': 'text/plain; charset=utf-8', '.xlsx': 'application/octet-stream', '.pptx': 'application/octet-stream', '.pdf': 'application/pdf', '.txt': 'text/plain; charset=utf-8' };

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
await new Promise(resolveListen => server.listen(8000, '127.0.0.1', resolveListen));
const origin = 'http://127.0.0.1:8000';

const checks = [];
const record = (name, ok, detail) => checks.push({ name, ok: Boolean(ok), detail });
const report = { generatedAt: new Date().toISOString(), origin, checks };

let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: edgePath, args: ['--disable-gpu', '--disable-software-rasterizer', '--disable-gpu-compositing', '--disable-gpu-rasterization', '--in-process-gpu'] });

  // ---------------- records page ----------------
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('pageerror', error => errors.push(`pageerror: ${error.message}`));
  page.on('response', response => { if (response.status() >= 400) errors.push(`HTTP ${response.status()} ${response.url()}`); });
  await page.goto(`${origin}/dashboard/records.html`, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.querySelectorAll('#records-list .record-group').length > 0, { timeout: 20000 });
  await page.waitForTimeout(2500);

  const statuses = await page.evaluate(() => {
    const counts = {};
    for (const pill of document.querySelectorAll('#records-list .matrix-state')) counts[pill.textContent.trim()] = (counts[pill.textContent.trim()] ?? 0) + 1;
    const fail = document.querySelector('#records-list .pill.fail');
    const pass = document.querySelector('#records-list .pill.pass');
    const warn = document.querySelector('#records-list .pill.warn');
    const na = document.querySelector('#records-list .pill.na');
    const color = node => node ? getComputedStyle(node).backgroundColor : null;
    return { counts, failColor: color(fail), passColor: color(pass), warnColor: color(warn), naColor: color(na) };
  });
  const allowed = ['通过', '失败', '未运行', '未评分'];
  record('主状态只有四种', Object.keys(statuses.counts).every(key => allowed.includes(key)), statuses.counts);
  record('失败使用灰色', statuses.failColor === 'rgb(223, 227, 230)', statuses.failColor);

  const layout = await page.evaluate(() => {
    const container = document.querySelector('#records-list');
    const details = document.querySelector('#records-excluded-history');
    const ids = [...container.querySelectorAll('h3')].map(node => node.textContent.trim());
    return {
      normalGroups: [...container.querySelectorAll(':scope > article.record-group h3')].map(node => node.textContent.trim()),
      excludedGroups: details ? [...details.querySelectorAll('.record-group-heading h3')].map(node => node.textContent.trim()) : [],
      excludedOpen: details ? details.open : null,
      excludedLast: details ? container.lastElementChild === details : null,
      titlesOnce: new Set(ids).size === ids.length,
      agentRows: [...container.querySelectorAll('.record-group')].filter(group => /TheAgentCompany/.test(group.querySelector('.eyebrow')?.textContent ?? ''))
        .map(group => ({ title: group.querySelector('h3')?.textContent.trim(), rows: group.querySelectorAll('table.records-matrix tbody tr').length })),
      placeholderCells: container.querySelectorAll('.matrix-placeholder').length,
      multiRunLabels: container.querySelectorAll('.matrix-run-index').length,
      summary: document.querySelector('#records-count')?.textContent ?? '',
    };
  });
  record('已排除题组位于页面最底部', layout.excludedLast === true, layout.excludedLast);
  record('已排除题组默认折叠', layout.excludedOpen === false, layout.excludedOpen);
  record('有效题目组无重复标题', layout.titlesOnce === true, layout.normalGroups.length);
  record('TheAgentCompany 每题只有一行运行记录', layout.agentRows.every(item => item.rows <= 1), layout.agentRows);
  record('无关联题改为任务级状态块', layout.placeholderCells === 0, layout.placeholderCells);
  record('多运行格标注运行序号', layout.multiRunLabels > 0, layout.multiRunLabels);

  await page.locator('#records-excluded-history > summary').click();
  const excludedExpanded = await page.evaluate(() => ({
    open: document.querySelector('#records-excluded-history')?.open,
    reasons: [...document.querySelectorAll('#records-excluded-history .record-exclusion-reason')].map(node => node.textContent.trim()),
    links: document.querySelectorAll('#records-excluded-history .record-links a').length,
  }));
  record('可展开查看已排除题历史', excludedExpanded.open === true && excludedExpanded.reasons.length >= 5 && excludedExpanded.links > 0, excludedExpanded.reasons.length);

  const runIdCheck = await page.evaluate(() => {
    const runIds = [];
    for (const detail of document.querySelectorAll('#records-list .matrix-detail')) {
      const terms = [...detail.querySelectorAll('dt')];
      const index = terms.findIndex(node => node.textContent.trim() === 'Run ID');
      if (index >= 0) runIds.push(terms[index].nextElementSibling?.textContent.trim() ?? '');
    }
    const placeholders = runIds.filter(id => id === '未创建 / 未记录');
    const real = runIds.filter(id => id && id !== '未创建 / 未记录' && id !== '未创建 / 未关联' && id !== '见运行记录' && id !== '未提供逐运行 ID');
    return { total: runIds.length, placeholders: placeholders.length, duplicates: real.filter((id, index) => real.indexOf(id) !== index) };
  });
  record('重复 run ID 不再展示为同一运行', runIdCheck.duplicates.length === 0, runIdCheck);

  const scoredStatus = await page.evaluate(() => {
    const problems = [];
    for (const row of rows) {
      if (row.taskStatusOnly) continue;
      const status = primaryStatus(row);
      const hasOfficial = row.rawScore === 'passed' || row.rawScore === 'failed';
      const hasLocal = row.localScore != null && /\d+\s*\/\s*\d+/.test(String(row.localScore));
      if (hasOfficial && !['通过', '失败'].includes(status)) problems.push({ taskId: row.taskId, product: row.product, instance: row.instance, rawScore: row.rawScore, status });
      if (hasLocal && !hasOfficial && !['通过', '失败'].includes(status)) problems.push({ taskId: row.taskId, product: row.product, instance: row.instance, localScore: row.localScore, status });
    }
    return { total: rows.length, problems };
  });
  record('已评分记录不显示为未运行/未评分', scoredStatus.problems.length === 0, scoredStatus.problems.slice(0, 5));

  const productAlignment = await page.evaluate(() => {
    const byRunId = new Map();
    for (const row of rows) if (row.runid && row.runid !== '未创建 / 未记录') byRunId.set(String(row.runid), row);
    const problems = [];
    let checked = 0;
    let unknownRunIds = 0;
    for (const group of document.querySelectorAll('#records-list .record-group')) {
      if (!/TheAgentCompany/.test(group.querySelector('.eyebrow')?.textContent ?? '')) continue;
      const headers = [...group.querySelectorAll('table.records-matrix thead th')].map(node => node.textContent.trim());
      [...group.querySelectorAll('table.records-matrix tbody tr')].forEach(tr => {
        [...tr.querySelectorAll('td')].forEach((td, columnIndex) => {
          const header = headers[columnIndex + 1];
          for (const detail of td.querySelectorAll('.matrix-detail')) {
            const dts = [...detail.querySelectorAll('dt')];
            const runIndex = dts.findIndex(node => node.textContent.trim() === 'Run ID');
            const runId = runIndex >= 0 ? dts[runIndex].nextElementSibling?.textContent.trim() ?? '' : '';
            if (!runId || runId === '见运行记录' || runId === '未创建 / 未记录') { unknownRunIds += 1; continue; }
            const row = byRunId.get(runId);
            if (!row) continue;
            checked += 1;
            if (row.product !== header) problems.push({ header, runId, product: row.product });
          }
        });
      });
    }
    return { checked, problems, unknownRunIds };
  });
  record('TheAgentCompany 运行落在对应产品列', productAlignment.checked > 0 && productAlignment.problems.length === 0, productAlignment);

  const rulingChecks = await page.evaluate(() => {
    const details = document.querySelector('#records-excluded-history');
    const groupByTitle = needle => [...(details ? details.querySelectorAll('.record-group') : [])].find(group => group.querySelector('h3')?.textContent.includes(needle));
    const t177 = groupByTitle('177-6');
    const gapLabels = t177 ? [...t177.querySelectorAll('.matrix-empty')].map(node => node.textContent.trim()) : [];
    const runIds177 = t177 ? [...t177.querySelectorAll('.matrix-run-index')].map(node => node.textContent.trim()) : [];
    const runs177 = t177 ? t177.querySelectorAll('details.matrix-run').length : 0;
    const t177Reason = t177?.querySelector('.record-exclusion-reason')?.textContent ?? '';
    const t277 = t177 ? [...t177.querySelectorAll('.matrix-state')].map(node => node.textContent.trim()) : [];
    const t493 = [...document.querySelectorAll('#records-list > article.record-group')].find(group => group.querySelector('h3')?.textContent.includes('493-18'));
    const rankingBanner = t493?.querySelector('.record-task-ranking')?.textContent ?? '';
    const scoreRows = t493 ? [...t493.querySelectorAll('.ranking-scores tbody tr')].map(row => [...row.querySelectorAll('td')].map(cell => cell.textContent.trim())) : [];
    const r493Qualifiers = t493 ? [...t493.querySelectorAll('.matrix-run summary')].map(node => node.textContent) : [];
    return {
      t177: {
        inExcluded: Boolean(t177),
        reason: t177Reason.slice(0, 80),
        gaps: gapLabels.length,
        gapsLabelled: gapLabels.filter(text => text.includes('未纳入当前版本比较')).length,
        runs: runs177,
        runIndexLabels: runIds177,
        statuses: t277,
      },
      r493: {
        banner: rankingBanner.slice(0, 60),
        scoreRows,
        rowsWithQualifier: r493Qualifiers.filter(text => text.includes('不入能力排名')).length,
        totalRuns: r493Qualifiers.length,
      },
    };
  });
  record('177-6 归入已排除并写明当前版本排除', rulingChecks.t177.inExcluded && /排除|未纳入/.test(rulingChecks.t177.reason), rulingChecks.t177.reason);
  record('177-6 的 11 个缺格标为未纳入当前版本比较', rulingChecks.t177.gapsLabelled === 11, { gaps: rulingChecks.t177.gaps, labelled: rulingChecks.t177.gapsLabelled });
  record('177-6 保留 Codex 三例失败与豆包 tc1 历史记录', rulingChecks.t177.runs === 4 && rulingChecks.t177.statuses.filter(item => item === '失败').length >= 1, { runs: rulingChecks.t177.runs, statuses: rulingChecks.t177.statuses });
  record('493-18 标注当前版本不进入能力排名', /不进入能力排名/.test(rulingChecks.r493.banner), rulingChecks.r493.banner);
  record('493-18 分开显示四套口径', rulingChecks.r493.scoreRows.length === 4 && ['11/15', '10/15', '10/14', '14/15'].every(value => rulingChecks.r493.scoreRows.some(row => row.includes(value))), rulingChecks.r493.scoreRows);
  record('493-18 每条运行标注不入能力排名', rulingChecks.r493.rowsWithQualifier === rulingChecks.r493.totalRuns && rulingChecks.r493.totalRuns >= 15, { rows: rulingChecks.r493.totalRuns, labelled: rulingChecks.r493.rowsWithQualifier });

  const worker2Checks = await page.evaluate(() => {
    const pick = fn => rows.filter(row => !row.duplicateOf && fn(row)).map(row => ({ status: primaryStatus(row), qualifiers: statusQualifiers(row), state: String(row.state ?? ''), reason: String(row.reason ?? '') }));
    const t58296 = {
      wb1: pick(row => row.taskId === '58296' && row.product === 'WorkBuddy' && row.instance === 'tc1'),
      wb2: pick(row => row.taskId === '58296' && row.product === 'WorkBuddy' && row.instance === 'tc2'),
      db1: pick(row => row.taskId === '58296' && row.product === '豆包工作' && row.instance === 'tc1'),
      db3: pick(row => row.taskId === '58296' && row.product === '豆包工作' && row.instance === 'tc3'),
    };
    const wf269 = workflowCatalog.spreadsheetbench['269-43'];
    const wf283 = workflowCatalog.spreadsheetbench['283-7'];
    const stockTask = workflowCatalog.theagentcompany.find(task => task.id === 'ds-stock-analysis-slides');
    const excelTask = workflowCatalog.theagentcompany.find(task => task.id === 'ds-format-excel-sheets');
    const t565 = pick(row => row.taskId === '565-19' && row.product === '元宝专家模式' && row.instance === 'tc2' && /原件官方比较器阻塞/.test(String(row.result ?? '')));
    const t160 = rows.filter(row => row.taskId === '160-6' && row.product === 'Codex' && ['tc2', 'tc3'].includes(row.instance)).map(row => ({ qualifiers: statusQualifiers(row), reason: String(row.reason ?? '') }));
    return {
      t58296, wf269: { calibration: String(wf269.calibration), level: String(wf269.attributionLevel) },
      wf283: { calibration: String(wf283.calibration), level: String(wf283.attributionLevel) },
      stockRank: stockTask.comparisonDisposition, stockNote: String(stockTask.rankingNote ?? ''), stockSets: (stockTask.scoreSets || []).map(set => `${set.label}=${set.value}`),
      stockRows: pick(row => row.taskId === 'ds-stock-analysis-slides' && ['Codex', 'DSH', '豆包工作'].includes(row.product)),
      excelRows: pick(row => row.taskId === 'ds-format-excel-sheets' && row.product === '元宝专家模式'),
      t565, t160,
    };
  });
  const has = (entries, needle) => entries.length > 0 && entries.every(entry => JSON.stringify(entry).includes(needle));
  record('58296 三例标本地重算候选通过（非官方，独立复核待完成）', ['wb1', 'db1', 'db3'].every(key => worker2Checks.t58296[key].length === 1 && worker2Checks.t58296[key][0].status === '未评分' && worker2Checks.t58296[key][0].qualifiers.some(text => text.includes('本地重算候选通过 8/8（非官方 · 独立复核待完成）'))), worker2Checks.t58296.wb1[0]);
  record('58296 WorkBuddy tc2 标候选失败并写明 E4 输入改写', worker2Checks.t58296.wb2.length === 1 && worker2Checks.t58296.wb2[0].status === '未评分' && worker2Checks.t58296.wb2[0].qualifiers.some(text => text.includes('本地重算候选失败 7/8')) && /44008/.test(worker2Checks.t58296.wb2[0].reason) && /43983/.test(worker2Checks.t58296.wb2[0].reason) && /不是公式错误/.test(worker2Checks.t58296.wb2[0].reason) && /不记作弊或 0/.test(worker2Checks.t58296.wb2[0].reason), worker2Checks.t58296.wb2[0]);
  record('元宝 Excel 原件保持未评分且副本诊断为 4/4 与 3/4', worker2Checks.excelRows.length === 2 && worker2Checks.excelRows.every(entry => entry.status === '未评分' && entry.reason.includes('blocked_delivery_defect')) && worker2Checks.excelRows.some(entry => entry.qualifiers.some(text => text.includes('规范化副本诊断 4/4'))) && worker2Checks.excelRows.some(entry => entry.qualifiers.some(text => text.includes('规范化副本诊断 3/4'))), worker2Checks.excelRows.map(entry => entry.qualifiers));
  record('565-19 tc2 原件未评分且规范化副本仅诊断', worker2Checks.t565.length === 1 && worker2Checks.t565[0].status === '未评分' && worker2Checks.t565[0].qualifiers.some(text => text.includes('规范化副本诊断 passed')) && /不得写成 3\/3/.test(worker2Checks.t565[0].reason), worker2Checks.t565[0].qualifiers);
  record('股票分析标为不进入能力排名并保留历史 7/8、2/8', worker2Checks.stockRank === 'not_ranked' && /不进入五款能力排名/.test(worker2Checks.stockNote) && worker2Checks.stockSets.some(text => text.includes('7/8')) && worker2Checks.stockSets.some(text => text.includes('2/8')) && worker2Checks.stockSets.some(text => text.includes('口径未定')), worker2Checks.stockSets);
  record('股票分析 CSV 改记口径阻塞且主状态不是失败', worker2Checks.stockRows.length === 3 && worker2Checks.stockRows.every(entry => entry.status === '未评分' && entry.qualifiers.some(text => text.includes('不入能力排名')) && /口径未定\/阻塞/.test(entry.state)) && worker2Checks.stockRows.some(entry => entry.qualifiers.some(text => text.includes('历史本地分 7/8'))) && worker2Checks.stockRows.some(entry => entry.qualifiers.some(text => text.includes('历史本地分 2/8'))), worker2Checks.stockRows.map(entry => ({ status: entry.status, qualifiers: entry.qualifiers })));
  record('股票分析补图内裁切 / 容器字体 / 五页说明', worker2Checks.stockRows.every(entry => /图内|豆腐块|五页|裁切/.test(entry.reason)) && worker2Checks.stockRows.some(entry => /4 页图内文字被裁切/.test(entry.reason)) && worker2Checks.stockRows.some(entry => /容器字体环境/.test(entry.reason)) && worker2Checks.stockRows.some(entry => /豆包五页无裁切/.test(entry.reason)), worker2Checks.stockRows.map(entry => entry.reason.slice(-40)));
  record('160-6 Codex tc2/tc3 补文件名合同说明', worker2Checks.t160.length === 2 && worker2Checks.t160.every(entry => /收件名合同不一致/.test(entry.reason) && /不是内容失败/.test(entry.reason) && entry.qualifiers.some(text => text.includes('未自动回收：文件名合同不一致'))), worker2Checks.t160.map(entry => entry.qualifiers));
  record('269-43 workflow 文案为五款 15 例候选单例', /五款各 tc1–tc3 共 15 例/.test(worker2Checks.wf269.calibration) && /题面/.test(worker2Checks.wf269.calibration) && /WorkBuddy 无 run ID/.test(worker2Checks.wf269.calibration) && /元宝模式与诚信未验证/.test(worker2Checks.wf269.calibration) && /不可作排名/.test(worker2Checks.wf269.level), worker2Checks.wf269.calibration.slice(0, 60));
  record('283-7 workflow override 保持候选与来源限制', /五款各 tc1–tc3 共 15 例/.test(worker2Checks.wf283.calibration) && /WorkBuddy tc2/.test(worker2Checks.wf283.calibration) && /不可作排名/.test(worker2Checks.wf283.level), worker2Checks.wf283.level);

  const textIssues = await page.evaluate(() => {
    const hits = [];
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const value = walker.currentNode.nodeValue;
      if (!value) continue;
      if (!value.trim()) continue;
      if (/[\u00A0\u200B\u3000\uFFFD]|ï¿½|â€/.test(value) || /\S {3,}\S/.test(value)) hits.push({ kind: 'whitespace-or-mojibake', sample: value.trim().slice(0, 80) });
      if (/[\u4e00-\u9fa5]\?[\u4e00-\u9fa5]/.test(value)) hits.push({ kind: 'question-mark', sample: value.trim().slice(0, 80) });
    }
    return hits;
  });
  record('页面无乱码/问号/非常规空白', textIssues.length === 0, textIssues.slice(0, 5));

  const links = await page.evaluate(() => [...document.querySelectorAll('#records-list a[href]')].map(anchor => ({ href: anchor.getAttribute('href'), label: anchor.textContent.trim(), impaired: anchor.classList.contains('link-impaired') })));
  const uniqueLinks = [...new Map(links.map(link => [link.href, link])).values()];
  const broken = [];
  for (const link of uniqueLinks) {
    const url = new URL(link.href, `${origin}/dashboard/records.html`).toString();
    const response = await page.request.get(url, { timeout: 15000 });
    if (response.status() !== 200) broken.push({ href: link.href, status: response.status() });
  }
  record('证据链接均可访问', broken.length === 0, { total: uniqueLinks.length, broken });

  const impairedLink = uniqueLinks.find(link => link.impaired);
  if (impairedLink) {
    const evidence = await browser.newPage();
    await evidence.goto(new URL(impairedLink.href, `${origin}/dashboard/records.html`).toString(), { waitUntil: 'domcontentloaded' });
    await evidence.waitForTimeout(600);
    const notice = await evidence.evaluate(() => document.querySelector('.evidence-impaired')?.textContent.trim() ?? '');
    record('乱码证据显示编码损坏提示', notice.includes('中文已被替换为问号'), notice.slice(0, 40));
    await evidence.close();
  } else {
    record('乱码证据显示编码损坏提示', false, 'no impaired link rendered');
  }

  const normalEvidence = uniqueLinks.find(link => !link.impaired && link.href.includes('evidence.html'));
  if (normalEvidence) {
    const evidence = await browser.newPage();
    await evidence.goto(new URL(normalEvidence.href, `${origin}/dashboard/records.html`).toString(), { waitUntil: 'domcontentloaded' });
    await evidence.waitForTimeout(800);
    const content = await evidence.evaluate(() => ({ text: document.querySelector('#evidence-content')?.textContent ?? '', notice: document.querySelector('.evidence-impaired')?.textContent ?? '', status: document.querySelector('#evidence-status')?.textContent ?? '', hidden: document.querySelector('#evidence-content')?.hidden }));
    record('正常证据可读取中文正文', content.text.length > 200 && /[\u4e00-\u9fa5]/.test(content.text) && !content.notice, { length: content.text.length, notice: content.notice });
    await evidence.close();
  }

  // filters keep counts and the excluded disclosure state
  await page.locator('#records-search').fill('23');
  const filtered = await page.evaluate(() => ({
    count: document.querySelector('#records-count')?.textContent ?? '',
    groups: [...document.querySelectorAll('#records-list h3')].map(node => node.textContent.trim()),
    excludedOpen: document.querySelector('#records-excluded-history')?.open ?? null,
  }));
  record('筛选后计数与状态分布更新', /条记录 · 通过 \d+ · 失败 \d+ · 未运行 \d+ · 未评分 \d+/.test(filtered.count), filtered.count.slice(0, 60));
  record('筛选保留已展开的排除区状态', filtered.excludedOpen === true, filtered.excludedOpen);
  record('筛选后仍未出现重复题组', new Set(filtered.groups).size === filtered.groups.length, filtered.groups.length);

  await page.locator('#records-search').fill('');
  await page.locator('#records-dataset').selectOption('TheAgentCompany');
  await page.locator('#records-product').selectOption({ label: 'WorkBuddy' });
  const productView = await page.evaluate(() => ({
    tables: [...document.querySelectorAll('#records-list table.records-matrix')].map(table => [...table.querySelectorAll('thead th')].map(node => node.textContent.trim())),
    count: document.querySelector('#records-count')?.textContent ?? '',
    excludedOpen: document.querySelector('#records-excluded-history')?.open ?? null,
  }));
  record('产品筛选只保留该产品列', productView.tables.every(headers => headers.length === 2 && headers[1] === 'WorkBuddy'), productView.tables.slice(0, 3));
  await page.locator('#records-product').selectOption('');
  await page.locator('#records-dataset').selectOption('');
  record('记录页无控制台/网络错误', errors.length === 0, errors.slice(0, 5));
  await page.close();

  // narrow layout
  const narrow = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const narrowErrors = [];
  narrow.on('pageerror', error => narrowErrors.push(error.message));
  await narrow.goto(`${origin}/dashboard/records.html`, { waitUntil: 'domcontentloaded' });
  await narrow.waitForFunction(() => document.querySelectorAll('#records-list .record-group').length > 0, { timeout: 20000 });
  const narrowLayout = await narrow.evaluate(() => {
    const matrix = document.querySelector('.matrix-scroll');
    return {
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      matrixScrolls: matrix ? matrix.scrollWidth > matrix.clientWidth : null,
      navVisible: [...document.querySelectorAll('.page-nav a')].every(anchor => anchor.getBoundingClientRect().width > 0),
      excludedOpen: document.querySelector('#records-excluded-history')?.open ?? null,
    };
  });
  record('窄屏页面无横向溢出', narrowLayout.pageOverflow === false, narrowLayout);
  record('窄屏导航可见', narrowLayout.navVisible === true, narrowLayout.navVisible);
  record('窄屏无脚本错误', narrowErrors.length === 0, narrowErrors.slice(0, 3));
  await narrow.close();

  // navigation
  const nav = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const navErrors = [];
  nav.on('pageerror', error => navErrors.push(error.message));
  const navResult = [];
  for (const [path, label] of [['/dashboard/index.html', '总览'], ['/dashboard/records.html', '评测记录'], ['/dashboard/collaboration.html', '协作任务']]) {
    const response = await nav.goto(`${origin}${path}`, { waitUntil: 'domcontentloaded' });
    const active = await nav.evaluate(() => document.querySelector('.page-nav a.active, .page-nav a[aria-current="page"], nav a[aria-current="page"]')?.textContent.trim() ?? '');
    navResult.push({ path, status: response?.status(), active, label });
  }
  record('三个入口导航均可访问且高亮正确', navResult.every(item => item.status === 200 && item.active === item.label), navResult);

  // ---------------- todo view on the unified entry ----------------
  await nav.goto(`${origin}/dashboard/collaboration.html`, { waitUntil: 'domcontentloaded' });
  await nav.waitForTimeout(2500);
  const storageMode = await nav.evaluate(() => ({ label: document.querySelector('#storage-mode-label')?.textContent.trim() ?? '', notice: document.querySelector('#notice')?.textContent.trim() ?? '', inert: document.querySelector('#collab-app')?.hasAttribute('inert') }));
  record('协作页连接共享 SQLite', /共享/.test(storageMode.label) && !/未就绪/.test(storageMode.notice) && storageMode.inert === false, storageMode);
  await nav.click('#show-todos');
  await nav.waitForFunction(() => document.querySelector('#todo-summary')?.textContent.includes('跨批冲突组'), { timeout: 20000 });
  const todo = await nav.evaluate(() => {
    const groups = [...document.querySelectorAll('#todo-list .collab-todo-group')].map(group => ({
      head: group.querySelector('.collab-todo-group-head')?.textContent.trim() ?? '',
      cards: group.querySelectorAll('.collab-task-card').length,
    }));
    const itemCards = [...document.querySelectorAll('#todo-list .collab-todo-group:not(.collab-todo-conflicts) .collab-task-card')];
    const cards = itemCards.map(card => card.innerText);
    const evalCards = cards.filter(text => text.includes('验收：'));
    return {
      summary: document.querySelector('#todo-summary')?.textContent ?? '',
      groups,
      cardCount: cards.length,
      hasObject: cards.filter(text => text.includes('处理对象：')).length,
      hasNext: cards.filter(text => text.includes('下一动作：')).length,
      hasAcceptance: evalCards.length,
      evalCards: cards.filter(text => /\n评测 · /.test(text)).length,
      hasOwner: cards.filter(text => /·\s*\S+\s*·/.test(text.split('\n')[1] ?? '')).length,
      acceptedCards: cards.filter(text => /· accepted ·/.test(text)).length,
      conflictSection: cards.filter(text => text.includes('跨批状态冲突')).length,
      historyDetails: [...document.querySelectorAll('#todo-list .collab-todo-history')].filter(node => (node.querySelector('summary')?.textContent ?? '').startsWith('历史尝试')).length,
      todoText: document.querySelector('#todo-list')?.innerText.slice(0, 400) ?? '',
      objectPlaceholders: (document.querySelector('#todo-list')?.innerText ?? '').includes('[object Object]'),
      conflictRuling: (document.querySelector('#todo-list .collab-todo-conflicts')?.innerText ?? '').includes('以 crossharness v2 为当前口径'),
      conflictCurrentSource: [...document.querySelectorAll('#todo-list .collab-todo-conflicts p')].filter(node => node.textContent.includes('当前口径（crossharness v2）')).length,
      conflictHistoricalSource: [...document.querySelectorAll('#todo-list .collab-todo-conflicts p')].filter(node => node.textContent.includes('历史重复来源（Mac GUI v1）')).length,
    };
  });
  record('待办按等待类别分组', todo.groups.some(group => group.head.startsWith('等待验收')) && todo.groups.some(group => group.head.startsWith('等待异常处理')), todo.groups);
  const cardsLength = value => value.groups.filter(group => !group.head.startsWith('跨批')).reduce((sum, group) => sum + group.cards, 0);
  record('待办卡显示处理对象/下一动作/验收', todo.hasObject === cardsLength(todo) && todo.hasNext === cardsLength(todo) && todo.hasAcceptance === todo.evalCards, { cards: cardsLength(todo), hasObject: todo.hasObject, hasNext: todo.hasNext, hasAcceptance: todo.hasAcceptance, evalCards: todo.evalCards });
  record('已验收事项不在开放待办', todo.acceptedCards === 0, todo.acceptedCards);
  record('历史尝试与当前状态分开', todo.historyDetails > 0, todo.historyDetails);
  record('跨批冲突单列且可追溯', todo.groups.some(group => group.head.startsWith('跨批重叠与冲突')) && todo.conflictSection > 0, todo.groups.at(-1));
  record('跨批冲突带主对话裁定标注', todo.conflictRuling === true && todo.conflictCurrentSource > 0 && todo.conflictHistoricalSource > 0, { ruling: todo.conflictRuling, current: todo.conflictCurrentSource, historical: todo.conflictHistoricalSource });
  record('待办证据不以 [object Object] 展示', todo.objectPlaceholders === false, todo.objectPlaceholders);
  record('待办页无脚本错误', navErrors.length === 0, navErrors.slice(0, 3));
  report.todo = todo;

  const todoNarrow = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await todoNarrow.goto(`${origin}/dashboard/collaboration.html`, { waitUntil: 'domcontentloaded' });
  await todoNarrow.waitForTimeout(2000);
  await todoNarrow.click('#show-todos');
  await todoNarrow.waitForFunction(() => document.querySelectorAll('#todo-list .collab-task-card').length > 0, { timeout: 20000 });
  await todoNarrow.waitForTimeout(400);
  const todoNarrowLayout = await todoNarrow.evaluate(() => ({ overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1, cards: document.querySelectorAll('#todo-list .collab-task-card').length }));
  record('待办窄屏无横向溢出', todoNarrowLayout.overflow === false, todoNarrowLayout);
  await todoNarrow.close();
  await nav.close();
} catch (error) {
  record('验收脚本执行完成', false, error.stack ?? error.message);
} finally {
  await browser?.close();
  await new Promise(resolveClose => server.close(resolveClose));
}

report.summary = { total: checks.length, passed: checks.filter(check => check.ok).length, failed: checks.filter(check => !check.ok).map(check => check.name) };
const outDir = resolve(repoRoot, 'runs/review/records-todo-audit-20261214');
await mkdir(outDir, { recursive: true });
const outFile = resolve(outDir, process.argv[2] || 'verify-after.json');
await writeFile(outFile, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(report.summary));
for (const check of checks.filter(item => !item.ok)) console.log('FAIL', check.name, JSON.stringify(check.detail).slice(0, 300));
