const escapeRecord = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusRecord = value => ({passed:'通过',failed:'失败',unknown:'未知',uncollected:'未回收'})[value] ?? value ?? '未记录';
function recordHref(path) {
  if (!path) return '';
  if (path.toLowerCase().endsWith('.md')) {
    if (!['docs/','runs/review/','cases/public/'].some(root => path.startsWith(root)) || /(credential|secret|token|private|session)/i.test(path)) return '';
    return `./evidence.html?from=records&path=${encodeURIComponent(path)}`;
  }
  return `../${path}`;
}
function linksForRecord(links) {
  const unique = new Map(links.filter(item => item.path && !item.path.endsWith('/') && recordHref(item.path)).map(item => [item.path, item]));
  return [...unique.values()].map(item => `<a href="${escapeRecord(recordHref(item.path))}">${escapeRecord(item.label)}</a>`).join('');
}
const rows = records().filter(row => !row.staged).map(row => ({
  dataset:'SpreadsheetBench', task:row.task.title, product:row.product, instance:row.instance,
  batch:`${row.instance} · ${row.pilot || row.formal === false || row.task.pilot ? '候选试跑' : '正式记录'}`,
  result:`官方原始 ${statusRecord(row.raw)} · 报告 ${statusRecord(row.report)}`, state:row.run, runid:row.runid, reason:row.reason,
  time:row.time, tokens:row.tokens, model:row.model, boundary:row.boundary,
  links:[{label:'评分记录',path:row.evidence},{label:'运行记录',path:row.runEvidence},{label:'产物',path:row.outputEvidence},{label:'归档',path:row.historyEvidence},{label:'题目来源',path:row.task.source}],
}));
for (const task of workflowCatalog.theagentcompany) {
  for (const [product, result] of Object.entries(task.productResults ?? {})) {
    for (const entry of result.entries ?? []) rows.push({dataset:'TheAgentCompany',task:task.title,product,batch:entry.batch,
      result:entry.score ? `${entry.score.label} ${entry.score.value} · ${entry.score.scope}` : entry.headline,
      state:result.label,reason:entry.note,runid:'见运行记录',time:'见运行记录',tokens:'见运行记录',model:'见题目运行条件与来源',boundary:'见题目运行记录',
      links:[...(entry.evidence ?? []),{label:'题目来源',path:task.source}]});
  }
}
const productSelectRecords = document.querySelector('#records-product');
productSelectRecords.insertAdjacentHTML('beforeend', products.map(p => `<option value="${escapeRecord(p)}">${escapeRecord(p)}</option>`).join(''));
function compactState(row) {
  if (/未启动|未运行|未提交/.test(String(row.state ?? ''))) return '未运行';
  if (/未回收|Error|NoSuchKey/i.test(`${row.result} ${row.reason}`)) return '交付异常';
  if (/通过/.test(String(row.result ?? ''))) return '通过';
  if (/失败/.test(String(row.result ?? ''))) return '失败';
  return row.state || '有记录';
}
function renderCell(row) {
  const state = compactState(row);
  const kind = row.batch?.includes('候选试跑') ? '候选试跑' : row.dataset === 'SpreadsheetBench' ? '正式记录' : '';
  return `<details class="matrix-run"><summary><span class="matrix-state">${escapeRecord(state)}</span>${kind ? `<span class="matrix-kind">${kind}</span>` : ''}</summary>
    <div class="matrix-detail"><b>${escapeRecord(row.result || '结果未记录')}</b>
      <p>${escapeRecord(row.reason || '归因未记录')}</p>
      <dl><dt>状态</dt><dd>${escapeRecord(row.state || '未记录')}</dd><dt>批次</dt><dd>${escapeRecord(row.batch || '未记录')}</dd>
      <dt>Run ID</dt><dd>${escapeRecord(row.runid || '未记录')}</dd><dt>耗时</dt><dd>${escapeRecord(row.time || '未记录')}</dd>
      <dt>Token</dt><dd>${escapeRecord(row.tokens || '未记录')}</dd><dt>模型 / 边界</dt><dd>${escapeRecord(row.model || '未记录')} · ${escapeRecord(row.boundary || '未记录')}</dd></dl>
      <div class="record-links">${linksForRecord(row.links) || '证据未记录'}</div></div></details>`;
}
function renderTaskMatrix(taskRows, visibleProducts) {
  const isSpreadsheet = taskRows[0]?.dataset === 'SpreadsheetBench';
  const rowKeys = [...new Set(taskRows.map(r => isSpreadsheet ? (r.instance || r.batch) : r.batch || '运行记录'))];
  const cells = rowKeys.map(key => {
    const label = isSpreadsheet ? key : key;
    const rowCells = visibleProducts.map(product => {
      const cellRows = taskRows.filter(r => r.product === product && (isSpreadsheet ? (r.instance || r.batch) : (r.batch || '运行记录')) === key);
      return `<td>${cellRows.length ? cellRows.map(renderCell).join('') : '<span class="matrix-empty">—</span>'}</td>`;
    }).join('');
    return `<tr><th scope="row">${escapeRecord(label)}</th>${rowCells}</tr>`;
  }).join('');
  return `<div class="matrix-scroll"><table class="records-matrix"><thead><tr><th scope="col">${isSpreadsheet ? '实例' : '运行 / 阶段'}</th>${visibleProducts.map(p => `<th scope="col">${escapeRecord(p)}</th>`).join('')}</tr></thead><tbody>${cells}</tbody></table></div>`;
}
function renderRecords() {
  const dataset=document.querySelector('#records-dataset').value;
  const product=productSelectRecords.value;
  const query=document.querySelector('#records-search').value.trim().toLowerCase();
  const found=rows.filter(r => (!dataset || r.dataset===dataset) && (!product || r.product===product) && (!query || [r.task,r.product,r.batch,r.runid,r.result,r.state].some(v => String(v ?? '').toLowerCase().includes(query))));
  document.querySelector('#records-count').textContent=`${found.length} 条记录 · 按题目横向比较产品；展开单元格查看归因与证据`;
  const visibleProducts = product ? [product] : products;
  const grouped = new Map();
  for (const row of found) {
    const key = `${row.dataset}¦${row.task}`;
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key).push(row);
  }
  document.querySelector('#records-list').innerHTML=[...grouped.entries()].map(([key, taskRows]) => {
    const [dataset, task] = key.split('¦');
    return `<article class="record-group"><header class="record-group-heading"><div><span class="eyebrow">${escapeRecord(dataset)}</span><h3>${escapeRecord(task)}</h3></div><span class="matrix-run-count">${taskRows.length} 条</span></header>${renderTaskMatrix(taskRows, visibleProducts)}</article>`;
  }).join('') || '<p class="empty">没有匹配的记录。</p>';
}
try { const saved=JSON.parse(sessionStorage.getItem('harnessRecordsFilters') ?? '{}'); for(const [id,value] of Object.entries(saved)) {const node=document.querySelector(id);if(node)node.value=value;} } catch { /* filters are optional */ }
for (const selector of ['#records-dataset','#records-product','#records-search']) document.querySelector(selector).addEventListener('input', () => {
  try { sessionStorage.setItem('harnessRecordsFilters', JSON.stringify(Object.fromEntries(['#records-dataset','#records-product','#records-search'].map(id => [id,document.querySelector(id).value])))); } catch { /* optional */ }
  renderRecords();
});
renderRecords();
fetch('./evidence-index.json', {cache:'no-store'}).then(r => { if (!r.ok) throw Error('unavailable'); return r.json(); }).then(index => {
  const container=document.querySelector('#records-index');
  const items=Array.isArray(index.records) ? index.records : [];
  container.innerHTML=`<p>${items.length} 条未分类索引；更新时间 ${escapeRecord(index.generated_at ?? '未记录')}。</p><input id="records-index-search" type="search" placeholder="搜索 run ID、题目或产品" aria-label="搜索自动索引"><div id="records-index-list"></div>`;
  const paint=()=>{const q=document.querySelector('#records-index-search').value.trim().toLowerCase();const matches=items.filter(r=>[r.run_id,r.task_id,r.case_id,r.product_id].some(v=>String(v??'').toLowerCase().includes(q)));document.querySelector('#records-index-list').innerHTML=matches.map(r=>{const src=(r.sources??[]).find(s=>s.path==='run.json');const href=src && r.source_run_path ? `../${r.source_run_path}/${src.path}` : '';return `<div class="index-record"><span>${escapeRecord(r.run_id ?? 'run ID 未知')} · ${escapeRecord(r.task_id ?? r.case_id ?? '题目未知')} · ${escapeRecord(r.product_id ?? '产品未知')}</span>${href ? `<a href="${escapeRecord(href)}">运行记录</a>` : '<span>来源未记录</span>'}</div>`}).join('') || '<p>没有匹配记录。</p>';};
  document.querySelector('#records-index-search').addEventListener('input',paint);paint();
}).catch(()=>{document.querySelector('#records-index').textContent='索引未加载；请从仓库根目录启动本地服务。';});
