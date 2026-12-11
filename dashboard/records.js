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
  const result=String(row.result??'');
  const detail=`${row.state??''} ${result} ${row.reason??''}`;
  if (/通过/.test(result)) return '通过';
  if (/失败/.test(result)) return '失败';
  if (/未尝试|未运行|未启动/.test(detail)) return '未运行';
  return '未评分';
}

function parseCsv(text) {
  const parsed=[]; let row=[],field='',quoted=false;
  for(let i=0;i<text.length;i++){
    const ch=text[i];
    if(quoted){
      if(ch==='"'&&text[i+1]==='"'){field+='"';i++;}
      else if(ch==='"') quoted=false;
      else field+=ch;
    } else if(ch==='"'&&field==='') quoted=true;
    else if(ch===','){row.push(field);field='';}
    else if(ch==='\n'||ch==='\r'){
      if(ch==='\r'&&text[i+1]==='\n')i++;
      row.push(field);field='';
      if(row.some(value=>value!==''))parsed.push(row);
      row=[];
    } else field+=ch;
  }
  if(field!==''||row.length){row.push(field);parsed.push(row);}
  if(!parsed.length)return[];
  const headers=parsed.shift();
  return parsed.map(values=>Object.fromEntries(headers.map((key,index)=>[key,values[index]??''])));
}

function localBatchPath(value) {
  const remoteRoot='/Users/dlp--test/Documents/Codex/2026-12-10/mac-harnesseval-manual-candidates-20261210-mac/outputs/';
  const relative=value.startsWith(remoteRoot)?value.slice(remoteRoot.length):value.startsWith('outputs/')?value.slice('outputs/'.length):'';
  return relative?`runs/review/mac-pending-batch-log-20261211/recovered/outputs/${relative}`:'';
}

function addMacBatchRecords(csvText) {
  const taskAliases={'vendor-quote':'admin-get-best-vendor-quote','stock-analysis':'ds-stock-analysis-slides'};
  const rawRows=parseCsv(csvText);
  let completed=0,stopped=0,submitted=0,unattempted=0;
  for(const source of rawRows){
    const isSpreadsheet=source.benchmark==='SpreadsheetBench';
    const [rawTaskId,instance]=String(source.instance??'').split('/');
    const taskId=isSpreadsheet?rawTaskId:taskAliases[rawTaskId];
    const task=isSpreadsheet?data.tasks.find(item=>item.id===taskId):workflowCatalog.theagentcompany.find(item=>item.id===taskId);
    if(!task)continue;
    let state,result;
    if(source.status==='completed'){
      completed++;
      state='候选运行完成 · 未评分';
      result='已完成候选运行 · 未评分';
    } else if(source.status==='submitted_not_completed_stopped'){
      stopped++;
      state='已中止 · 产物排除';
      result='已提交后停止 · 不评分';
    } else if(source.status==='submitted'){
      submitted++;
      state='已提交未完成';
      result='已提交，完成状态未确认 · 不评分';
    } else {
      unattempted++;
      state='未尝试';
      result='未运行 · 不评分';
    }
    const product=source.product==='元宝'?'元宝专家模式':source.product;
    const links=[{label:'Mac 批次运行记录（CSV）',path:'runs/review/mac-pending-batch-log-20261211/run-log.csv'}];
    const artifactPaths=source.status==='completed'?String(source.artifact_path??'').split(/\s*;\s*/).filter(Boolean):[];
    const hashParts=String(source.artifact_sha256??'').split(/\s*;\s*/).filter(Boolean);
    const hashByName=new Map(hashParts.filter(value=>value.includes('=')).map(value=>{const at=value.lastIndexOf('=');return[value.slice(0,at),value.slice(at+1)];}));
    const sizeParts=String(source.artifact_size_bytes??'').split(/\s*;\s*/).filter(Boolean);
    const sizeByName=new Map(sizeParts.filter(value=>value.includes('=')).map(value=>{const at=value.lastIndexOf('=');return[value.slice(0,at),value.slice(at+1)];}));
    let linkedArtifacts=0;
    for(const artifact of artifactPaths){
      const path=localBatchPath(artifact);
      if(!path)continue;
      const name=artifact.split('/').pop();
      const hash=hashByName.get(name)||(artifactPaths.length===1&&/^[a-f0-9]{64}$/i.test(source.artifact_sha256)?source.artifact_sha256:'');
      const size=sizeByName.get(name)||(artifactPaths.length===1&&!String(source.artifact_size_bytes??'').includes('=')?source.artifact_size_bytes:'');
      links.push({label:`产物 ${name}${size?` · ${size} B`:''}${hash?` · SHA-256 ${hash}`:''}`,path});
      linkedArtifacts++;
    }
    const replyPath=localBatchPath(String(source.visible_reply??''));
    if(replyPath)links.push({label:'产品可见回复记录',path:replyPath});
    let detail=source.blocker||'';
    if(!detail){
      const reply=String(source.visible_reply??'');
      detail=replyPath?'产品可见回复已单独归档。':reply||'本批按候选探索记录；未运行评分器。';
    }
    if(source.session_title_or_id)detail+=`${detail?' ':''}会话/标题：${source.session_title_or_id}。`;
    rows.push({
      dataset:source.benchmark,
      task:task.title,
      taskId:task.id,
      product,
      instance:isSpreadsheet?instance:rawTaskId,
      sourceInstance:isSpreadsheet?rawTaskId+'/'+instance:rawTaskId,
      batch:'Mac 候选试跑 · 不计分',
      result:source.status==='completed'&&linkedArtifacts===0?'界面完成 · 产物回收未核实 · 未评分':result,
      state,
      runid:'产品原生 run_id 未记录',
      reason:detail,
      time:source.ui_elapsed||'未记录',
      tokens:'未记录',
      model:source.model||'未记录',
      boundary:'隔离未验证；本批仅归档可见界面与文件证据，不代表完整内部轨迹。',
      links,
    });
  }
  return {count:rawRows.length,completed,stopped,submitted,unattempted};
}
function applyMacBatchReview(review) {
  let linked=0;
  for (const item of review.items ?? []) {
    const row=rows.find(candidate => candidate.batch==='Mac 候选试跑 · 不计分' && candidate.dataset===item.dataset && candidate.taskId===item.task_id && candidate.product===item.product &&
      (item.dataset==='SpreadsheetBench' ? candidate.instance===item.instance : candidate.sourceInstance===item.source_instance));
    if (!row) continue;
    linked++;
    row.links.push({label:`${item.score_label} · ${item.score_status}`,path:item.score_path});
    if (item.dataset==='SpreadsheetBench') {
      row.result=`官方单例比较${item.score_status==='passed'?'通过':'失败'} · 候选结果`;
      row.state='已评分 · 候选单例；非正式任务分';
      row.reason=`产物哈希已与运行记录对应。固定官方比较器单例结果为 ${item.score_status}；单例结果不生成任务级分数。${row.reason ? ` ${row.reason}` : ''}`;
    } else if (item.task_id==='admin-get-best-vendor-quote') {
      row.result=item.score_status==='ambiguous'?'条件检查有歧义，题目排除':'本地条件检查失败；题目排除';
      row.state=`已完成 · ${item.score_label} · 非官方分`;
      row.reason=`规格口径存在歧义，WorkBuddy 结果在容量下限/精确规格两种解释下分别通过/失败；豆包 CSV 逗号字段格式不合格。${row.reason ? ` ${row.reason}` : ''}`;
    } else {
      row.result='本地结构检查失败 · 语义与视觉审阅未完成';
      row.state='已做确定性结构检查 · 非官方分';
      row.reason=`CSV 表头和行内容未匹配冻结输入；PPTX 结构项通过，但语义与视觉质量仍需人工审阅，不能形成总分。${row.reason ? ` ${row.reason}` : ''}`;
    }
  }
  for (const item of review.holds ?? []) {
    const row=rows.find(candidate => candidate.batch==='Mac 候选试跑 · 不计分' && candidate.dataset===item.dataset && candidate.taskId===item.task_id && candidate.product===item.product &&
      candidate.instance===item.instance);
    if (!row) continue;
    linked++;
    row.result='未评分 · 比较器口径待解决';
    row.state='产物已回收 · 暂缓评分';
    row.reason=item.reason;
    row.links.push({label:'评分暂缓依据',path:review.report_path});
  }
  for (const row of rows.filter(candidate => candidate.batch==='Mac 候选试跑 · 不计分')) {
    row.links.push({label:'本批评分与异常归因',path:review.report_path});
  }
  return linked;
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
      return `<td>${cellRows.length ? cellRows.map(renderCell).join('') : '<span class="matrix-empty">无本实例关联记录</span>'}</td>`;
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
const macBatchNotice=document.querySelector('#mac-batch-summary');
fetch('../runs/review/mac-pending-batch-log-20261211/run-log.csv',{cache:'no-store'})
  .then(response=>{if(!response.ok)throw Error('batch log unavailable');return response.text();})
  .then(csv=>{
    const counts=addMacBatchRecords(csv);
    return fetch('../runs/review/mac-pending-batch-log-20261211/post-run-review.json',{cache:'no-store'})
      .then(response=>{if(!response.ok)throw Error('post-run review unavailable');return response.json();})
      .then(review=>{
        const linked=applyMacBatchReview(review);
        if(macBatchNotice)macBatchNotice.textContent=`Mac 候选批次：${counts.count} 项；${linked} 项已关联评分/检查，${counts.stopped} 中止已归因，${counts.submitted} 待确认，${counts.unattempted} 未尝试。`;
        renderRecords();
      });
  })
  .catch(()=>{if(macBatchNotice)macBatchNotice.textContent='Mac 候选批次状态未加载；请从仓库根目录启动本地服务。';});
fetch('./evidence-index.json', {cache:'no-store'}).then(r => { if (!r.ok) throw Error('unavailable'); return r.json(); }).then(index => {
  const container=document.querySelector('#records-index');
  const items=Array.isArray(index.records) ? index.records : [];
  container.innerHTML=`<p>${items.length} 条未分类索引；更新时间 ${escapeRecord(index.generated_at ?? '未记录')}。</p><input id="records-index-search" type="search" placeholder="搜索 run ID、题目或产品" aria-label="搜索自动索引"><div id="records-index-list"></div>`;
  const paint=()=>{const q=document.querySelector('#records-index-search').value.trim().toLowerCase();const matches=items.filter(r=>[r.run_id,r.task_id,r.case_id,r.product_id].some(v=>String(v??'').toLowerCase().includes(q)));document.querySelector('#records-index-list').innerHTML=matches.map(r=>{const src=(r.sources??[]).find(s=>s.path==='run.json');const href=src && r.source_run_path ? `../${r.source_run_path}/${src.path}` : '';return `<div class="index-record"><span>${escapeRecord(r.run_id ?? 'run ID 未知')} · ${escapeRecord(r.task_id ?? r.case_id ?? '题目未知')} · ${escapeRecord(r.product_id ?? '产品未知')}</span>${href ? `<a href="${escapeRecord(href)}">运行记录</a>` : '<span>来源未记录</span>'}</div>`}).join('') || '<p>没有匹配记录。</p>';};
  document.querySelector('#records-index-search').addEventListener('input',paint);paint();
}).catch(()=>{document.querySelector('#records-index').textContent='索引未加载；请从仓库根目录启动本地服务。';});
