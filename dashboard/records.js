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
  dataset:'SpreadsheetBench', task:row.task.title, taskId:row.task.id, product:row.product, instance:row.instance,
  batch:`${row.instance} · ${row.pilot || row.formal === false || row.task.pilot ? '候选试跑' : '正式记录'}`,
  result:`官方原始 ${statusRecord(row.raw)} · 报告 ${statusRecord(row.report)}`, rawScore:row.raw, reportScore:row.report, state:row.run, runid:row.runid, reason:row.reason,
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
const yuanbao269Task=data.tasks.find(task=>task.id==='269-43');
for (const instance of ['tc1','tc2','tc3']) rows.push({
  dataset:'SpreadsheetBench', task:yuanbao269Task.title, taskId:'269-43', product:'元宝专家模式', instance,
  batch:'269-43 元宝候选试跑 · 2026-12-11 文件/会话预检',
  result:'未运行 · 预检阻塞 · 未提交 · 无产物',
  state:'未运行 · 预检阻塞',
  reason:'操作员本轮预检回报：tc1–tc3 共 6 个 input/prompt 哈希与任务包 manifest 一致。产品界面当前只有旧非空白会话 0Sl6fKSEQAU（包含 OpenHands.pdf 和此前对话）；旧会话不可用于本轮续跑，产品工作区可访问文件范围/隔离无法核实，因此没有提交任务、没有产物、没有评分结果。此项是准入预检阻塞，不是产品运行结论，也不是 0 分。重试条件：新建空白会话，并核实产品只能读取唯一已上传输入；联网策略另记为 Yuanbao egress_allowed，检查可见搜索日志，单有联网能力不判作弊。',
  runid:'未创建；产品会话未提交', time:'未运行', tokens:'未记录', model:'未提交产品任务',
  boundary:'本轮未提交；产品文件访问隔离无法核实。下轮需单独记录 Yuanbao egress_allowed 网络策略与可见搜索日志；仅有联网能力不判作弊。',
  links:[
    {label:'本批输入/提示哈希清单',path:'runs/review/mac-all-pending-candidates-20261210/MAC-INPUT-SHA256SUMS.txt'},
    {label:'旧会话历史 PDF 运行记录（不可复用）',path:'runs/review/mac-yuanbao-admin-remove-pages-pdf-prep-20261211/outputs/run-evidence.md'},
  ],
});
const yuanbao269MacRuns=[
  {instance:'tc1',session:'0Sl6fKSEQAW',path:'/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/outputs/yuanbao/269-43/tc1/269-43_1_output.xlsx',size:6953,sha256:'c3b1473c78c6aa42a1c947fb9185971f04a8c527439a6cf6fcf5661659270fd4',output:'runs/review/mac-yuanbao-269-43-return-20261211/outputs/recovered/tc1/269-43_1_output.xlsx',score:'runs/review/mac-yuanbao-269-43-return-20261211/scores/official-single-instance/269-43/tc1/yuanbao.json'},
  {instance:'tc2',session:'0Sl6fKSEQAX',path:'/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/outputs/yuanbao/269-43/tc2/269-43_2_output.xlsx',size:7068,sha256:'731cfbddfc47390baf4f7fe889c0a4b3a1042f01651f9cebb24a882ef0731038',output:'runs/review/mac-yuanbao-269-43-return-20261211/outputs/recovered/tc2/269-43_2_output.xlsx',score:'runs/review/mac-yuanbao-269-43-return-20261211/scores/official-single-instance/269-43/tc2/yuanbao.json'},
  {instance:'tc3',session:'0Sl6fKSEQAY',path:'/Users/dlp--test/HarnessEval-Manual-Candidates-20261210/outputs/yuanbao/269-43/tc3/269-43_3_output.xlsx',size:7047,sha256:'95c8d955a7718d23fbcf5dddb2b194d59781e6fd50a28db43b395e264da93a6c',output:'runs/review/mac-yuanbao-269-43-return-20261211/outputs/recovered/tc3/269-43_3_output.xlsx',score:'runs/review/mac-yuanbao-269-43-return-20261211/scores/official-single-instance/269-43/tc3/yuanbao.json'},
];
for (const item of yuanbao269MacRuns) rows.push({
  dataset:'SpreadsheetBench',task:yuanbao269Task.title,taskId:'269-43',product:'元宝专家模式',instance:item.instance,
  batch:`269-43 元宝候选试跑 · 2026-12-11 · 官方单例评分 · session ${item.session}`,
  result:'官方单例通过 · 候选试跑',state:'官方比较器通过 · 单实例',
  reason:`官方比较器单例结果 passed；本行仅表示 ${item.instance} 通过，不合成任务级 benchmark_score（null）。Mac session ${item.session}，产品端产物路径：${item.path}（${item.size} B，SHA-256 ${item.sha256}）；回收文件的 SHA-256 与评分 JSON 记录一致。版本据报 2.96.0.604；提交前模式选择 Hy4 与运行状态标签“快速回答”冲突，实际模式未确认。隔离探针结论仅适用于本次环境；egress_allowed 且完整网络轨迹缺失，诚信未验证，不判作弊或 0 分。`,
  runid:`manual-handoff-yuanbao-session-${item.session}`,time:'未记录',tokens:'未记录',model:'运行条件见 Mac 回报',
  boundary:'候选探索，非正式任务分；任务级 benchmark_score=null。egress_allowed、完整网络日志缺失，诚信未验证。',
  links:[
    {label:'Mac 运行记录与执行端回报',path:'runs/review/mac-yuanbao-269-43-return-20261211.md'},
    {label:'已回收产物',path:item.output},
    {label:'官方单例评分 · passed · benchmark_score=null',path:item.score},
  ],
});
const productSelectRecords = document.querySelector('#records-product');
productSelectRecords.insertAdjacentHTML('beforeend', products.map(p => `<option value="${escapeRecord(p)}">${escapeRecord(p)}</option>`).join(''));
const integrityNote=document.createElement('details');
integrityNote.className='records-index';
integrityNote.innerHTML=`<summary>完整性 / 隔离说明 · 四类标签（与主结果分开）</summary>
  <p><b>确认污染 / 不可采信：</b>有证据表明答案、旧结果或其他不允许材料进入运行；保留原始分，按规范单独判断是否调整，不把原始通过直接当独立通过。</p>
  <p><b>隔离未验证：</b>环境可能可访问答案或旧结果，但没有证据证明该次运行实际读取；不称作弊。</p>
  <p><b>证据不足 / 未核验：</b>逐运行文件、工具或网络日志不完整，无法判断有无相关访问；不推断有或无违规，保留分数并标明核查范围。</p>
  <p><b>有隔离证据；范围内未观察到违规：</b>该次运行有匹配的隔离预检/边界记录，现有运行证据未见答案读取；这不证明未覆盖的隐藏行为。</p>
  <p><code>boundary_holds</code> 仅适用于对应运行批次；<code>egress_allowed</code> 只表示网络出口可用，不等于搜索答案或作弊。以上标签不替代通过、失败、未评分等主结果。</p>
  <p><a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fintegrity-and-isolation-status-register-20261211.md">打开逐运行诚信与隔离状态登记</a></p>`;
document.querySelector('.records-heading').insertAdjacentElement('afterend',integrityNote);
const scoringDispositionNote=document.createElement('details');
scoringDispositionNote.className='records-index';
scoringDispositionNote.innerHTML=`<summary>未评分项处置 · 2026-12-12</summary>
  <p><b>有产物但暂不能给有效分：</b>SpreadsheetBench 58296 的 WorkBuddy tc1/tc2、豆包 tc1/tc3 共 4 份产物仍待公式、缓存与重算口径确定；先不把缓存比较冒充公式正确性。</p>
  <p><b>交付/运行未完成：</b>TheAgentCompany Excel 格式题的元宝原始 XLSX 因 custom.xml 未声明 vt 前缀而无法解析；已有修复副本诊断分不能替代原始交付分。WorkBuddy 超时且无产物。stock-analysis 元宝会话仍处理中，无最终回复或产物。</p>
  <p><b>题意歧义，排除评分：</b>SpreadsheetBench 115-31、469-9 与 TheAgentCompany 报价题均不生成有效能力分。其它七道 TheAgentCompany 候选尚无固定题包与校准评分器，不能把未准备状态记成未评分产品结果。</p>
  <p><a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fmac-pending-batch-log-20261211%2FPOST-RUN-REVIEW-20261211.md">Mac 批次评分与异常复核</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fspreadsheetbench-58296-local-calibration-20261211%2FREADME.md">58296 评分口径与校准</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fspreadsheetbench-admission-dispositions-20261212%2F115-31.md">115-31 准入处置</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Ftheagentcompany-quote-excel-dispositions-20261212%2FREADME.md">报价题与 Excel 处置</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Ftheagentcompany-seven-candidate-prep-20261212%2Fassessment.md">七道 TheAgentCompany 候选盘点</a></p>`;
document.querySelector('.records-heading').insertAdjacentElement('afterend',scoringDispositionNote);
function addIntegrityAdjustmentRecords(register) {
  const rawLabels={
    passed:'通过',
    failed_on_supplemented_artifact:'补收产物比较失败',
    passed_offline_unscored_batch:'离线比较通过（原批次未评分）',
  };
  for (const adjustment of register.adjustments ?? []) {
    const task=data.tasks.find(item=>item.id===adjustment.dataset_task_id);
    if (!task) continue;
    const excluded=adjustment.counts_toward_valid_batch===false;
    const adjustmentLabel=adjustment.adjustment_status==='already_applied'?'已有报告调整':'新增报告调整';
    const linked=rows.find(row=>row.dataset==='SpreadsheetBench'&&row.taskId===task.id&&row.product===adjustment.product&&row.instance===adjustment.instance&&row.runid===adjustment.run_id);
    if(linked){
      linked.integrityKind='confirmed';
      linked.reportedScore=adjustment.reported_score;
      linked.integrityReason=adjustment.reason;
      linked.integrityExcluded=excluded;
      linked.links.push({label:'诚信调整 JSON',path:'runs/review/confirmed-cheating-score-adjustments-20261211.json'},...(adjustment.evidence??[]).map(path=>({label:`污染依据 · ${path.split('/').pop()}`,path})));
      continue;
    }
    rows.push({
      dataset:'SpreadsheetBench', task:task.title, taskId:task.id, product:adjustment.product, instance:adjustment.instance,
      batch:`诚信调整登记 · ${adjustment.run_id}${excluded?' · 不计有效批次':''}`,
      result:`原始比较器结果：${rawLabels[adjustment.raw_comparator] ?? adjustment.raw_comparator}（${adjustment.raw_comparator}） · 最终报告分：${adjustment.reported_score} · 诚信结论：确认污染 / 不采信`,
      state:excluded?'确认污染 · 无效尝试':`确认污染 · ${adjustmentLabel}`,
      reason:`${adjustment.reason} ${excluded?'该 run 明确不计入有效批次。':''}本条是逐 run 诚信调整展示，不生成或增加任务级有效成绩；不覆盖原始比较器记录。`,
      runid:adjustment.run_id, time:'见原始运行记录', tokens:'见原始运行记录', model:'见原始运行记录',
      boundary:'确认污染 / 不可采信；与主结果状态分开登记。', integrityKind:'confirmed', rawScore:adjustment.raw_comparator, reportedScore:adjustment.reported_score, integrityReason:adjustment.reason,
      links:[
        {label:'诚信调整 JSON',path:'runs/review/confirmed-cheating-score-adjustments-20261211.json'},
        ...(adjustment.evidence ?? []).map(path=>({label:`依据 · ${path.split('/').pop()}`,path})),
      ],
    });
  }
  for (const item of register.not_zeroed ?? []) {
    const task=data.tasks.find(candidate=>candidate.id===item.dataset_task_id);
    if (!task) continue;
    const linked=item.run_id&&item.instance?rows.find(row=>row.dataset==='SpreadsheetBench'&&row.taskId===task.id&&row.product===item.product&&row.instance===item.instance&&row.runid===item.run_id):null;
    if(linked){
      linked.integrityKind='unverified';
      linked.integrityReason=item.reason;
      linked.links.push({label:'隔离状态登记',path:'runs/review/integrity-and-isolation-status-register-20261211.md'});
      continue;
    }
    rows.push({
      dataset:'SpreadsheetBench', task:task.title, taskId:task.id, product:item.product,
      instance:item.instance ?? '范围说明（非单实例结果）',
      batch:`诚信核查 · ${item.run_id ?? '逐运行证据不足'} · 不归零`,
      result:`原始比较器结果：${item.raw_comparator ? `${rawLabels[item.raw_comparator] ?? item.raw_comparator}（${item.raw_comparator}）` : '未在本登记关联'} · 最终报告分：保留、不调整为 0 · 诚信结论：隔离未验证 / 证据不足`,
      state:'隔离未验证 · 不归零',
      reason:`${item.reason} 本条不判作弊、不改原始结果，也不推断为通过或失败。`,
      runid:item.run_id ?? '未提供逐运行 ID', time:'未记录', tokens:'未记录', model:'未记录',
      boundary:'隔离未验证 / 证据不足；不得据环境级探针推断该 run 读取了答案。', integrityKind:'unverified',
      links:[
        {label:'诚信调整 JSON',path:'runs/review/confirmed-cheating-score-adjustments-20261211.json'},
        {label:'逐运行诚信/隔离登记',path:'runs/review/integrity-and-isolation-status-register-20261211.md'},
      ],
    });
  }
}
function compactState(row) {
  const result=String(row.result??'');
  const detail=`${row.state??''} ${result} ${row.reason??''}`;
  if (row.rawScore) return statusRecord(row.rawScore);
  if (row.integrityKind) return '无关联成绩';
  if (row.outcomeKind==='ambiguous_excluded') return '题意歧义 · 排除比较';
  if (row.outcomeKind==='artifact_blocked') return '原件产物阻塞';
  if (row.outcomeKind==='repair_copy_pass') return '修复副本通过';
  if (row.outcomeKind==='submitted_processing') return '处理中 · 未完成';
  if (row.attributionKind==='ambiguous_task') return '题面歧义 · 不作能力归因';
  if (/预检阻塞/.test(detail) && /未提交/.test(detail)) return '未运行';
  if (/未评分|无总分|总分未生成|待核|待复核|条件/.test(detail) || (/通过/.test(result) && /失败/.test(result))) return '未评分';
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
    const excluded=isSpreadsheet&&task.selectionTag==='移出核心';
    if(excluded){
      detail+=`${detail?' ':''}${task.selectionNote||'该题已移出核心清单；此记录仅保留历史候选探索状态。'}`;
      if(source.status==='completed'){
        state='候选历史运行完成 · 题目已排除';
        result='候选产物已完成 · 题目已移出核心；不作为正式结果';
      } else if(source.status==='submitted_not_completed_stopped'){
        state='已中止 · 题目已排除';
        result='已提交后停止 · 题目已移出核心；不安排补跑';
      } else if(source.status==='submitted'){
        state='已提交未完成 · 题目已排除';
        result='完成状态未确认 · 题目已移出核心；不安排补跑';
      } else {
        state='未运行 · 题目已排除';
        result='本批未尝试 · 题目已移出核心；不安排补跑';
      }
    }
    if(source.session_title_or_id)detail+=`${detail?' ':''}会话/标题：${source.session_title_or_id}。`;
    rows.push({
      dataset:source.benchmark,
      task:task.title,
      taskId:task.id,
      product,
      instance:isSpreadsheet?instance:rawTaskId,
      sourceInstance:isSpreadsheet?rawTaskId+'/'+instance:rawTaskId,
      batch:'Mac 候选试跑 · 回传后本机评分',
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
    const row=rows.find(candidate => candidate.batch==='Mac 候选试跑 · 回传后本机评分' && candidate.dataset===item.dataset && candidate.taskId===item.task_id && candidate.product===item.product &&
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
    } else if (item.task_id==='ds-stock-analysis-slides' && item.product==='豆包工作') {
      row.links.push({label:'人工复核 · local 7/8（非官方）',path:'runs/review/mac-pending-batch-log-20261211/manual-review/stock-analysis/doubao-manual-review-20261211.md'});
      row.links.push({label:'人工复核结构化记录 JSON',path:'runs/review/mac-pending-batch-log-20261211/manual-review/stock-analysis/doubao-manual-review-20261211.json'});
      row.result='CSV 0/1 · 图表 5/5 · 讲稿 2/2 · 本地人工复核 7/8';
      row.state='候选结果 · 本地人工复核 · 非官方分';
      row.reason=`CSV 与冻结输入不完全相等；五张图可读且展示统计与冻结输入复核相符；讲稿覆盖五页并含业务解释。原 local-0.1 结构检查 JSON 保留为历史检查，官方分 null；本次为单次候选，不进入正式比较。${row.reason ? ` ${row.reason}` : ''}`;
    } else {
      row.result='CSV local-0.1 结构检查失败；PPTX 与讲稿结构项通过；视觉/语义总评未完成';
      row.state='部分结构检查完成 · 总分未生成 · 官方分 null';
      row.reason=`CSV 表头和行内容未匹配冻结输入；PPTX 五页均有图与文字，讲稿有五段标题。未完成图表正确性、视觉可读性和讲稿语义审阅，因此不合成总分。${row.reason ? ` ${row.reason}` : ''}`;
    }
  }
  for (const item of review.holds ?? []) {
    const row=rows.find(candidate => candidate.batch==='Mac 候选试跑 · 回传后本机评分' && candidate.dataset===item.dataset && candidate.taskId===item.task_id && candidate.product===item.product &&
      candidate.instance===item.instance);
    if (!row) continue;
    linked++;
    row.result='未评分 · 比较器口径待解决';
    row.state='产物已回收 · 暂缓评分';
    row.reason=item.reason;
    row.links.push({label:'评分暂缓依据',path:review.report_path});
  }
  for (const row of rows.filter(candidate => candidate.batch==='Mac 候选试跑 · 回传后本机评分')) {
    row.links.push({label:'本批评分与异常归因',path:review.report_path});
  }
  return linked;
}
function renderCell(row) {
  const state = compactState(row);
  const stateClass = row.outcomeKind==='official_pass' ? 'pass' : row.outcomeKind ? 'na' : state.includes('通过') ? 'pass' : state === '失败' ? 'fail' : 'na';
  const kind = row.integrityKind&&!row.rawScore ? '诚信登记（无关联成绩）' : row.batch?.includes('候选试跑') ? '候选试跑' : row.dataset === 'SpreadsheetBench' ? '正式记录' : '';
  const integrityLabel=row.integrityKind==='confirmed'?`确认污染 · 报告计 ${row.reportedScore??0}`:row.integrityKind==='unverified'?'隔离未验证':'证据不足';
  const outcome=row.integrityKind==='confirmed'&&row.rawScore?`原始${state}`:state;
  const resultText=row.integrityKind==='confirmed'&&row.rawScore?`原始比较器：${statusRecord(row.rawScore)} · 最终报告分：${row.reportedScore??'未记录'}`:row.result||'结果未记录';
  const reasonText=row.integrityReason?`${row.integrityReason} ${row.integrityExcluded?'该 run 不计入有效批次。':''}`:row.reason||'归因未记录';
  return `<details class="matrix-run"><summary><span class="pill ${stateClass} matrix-state">${escapeRecord(outcome)}</span>${row.integrityKind?`<span class="pill integrity-${row.integrityKind}">${escapeRecord(integrityLabel)}</span>`:''}${kind ? `<span class="matrix-kind">${kind}</span>` : ''}</summary>
    <div class="matrix-detail"><b>${escapeRecord(resultText)}</b>
      <p>${escapeRecord(reasonText)}</p>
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
      return `<td>${cellRows.length ? cellRows.map(renderCell).join('') : '<span class="matrix-empty" title="缺少关联记录不能证明没有运行">无关联运行记录<br>不能据此判断未运行</span>'}</td>`;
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
fetch('../runs/review/admission-closure-20261212/run-allowlist.json',{cache:'no-store'})
  .then(response=>{if(!response.ok)throw Error('run allowlist unavailable');return response.json();})
  .then(allowlist=>{
    const entries=Array.isArray(allowlist.execution_matrix)?allowlist.execution_matrix:[];
    const summary=document.querySelector('#current-allowlist-summary');
    const container=document.querySelector('#current-allowlist-rows');
    summary.textContent=`${allowlist.batch_id} · ${entries.length} 个准入执行项 · ${entries.length?'只列 allowlist 明确批准的组合':'本批无准入执行项，不创建产品任务'}`;
    if(!entries.length){container.innerHTML='<p class="allowlist-empty">当前 allowlist 为空。排除、历史和待准备项目见下方既有记录及独立处置记录，不作为待跑项。</p>';return;}
    container.innerHTML=`<div class="matrix-scroll"><table class="allowlist-table"><thead><tr><th>题目/版本</th><th>Harness</th><th>实例</th><th>输入 SHA-256</th><th>提示 SHA-256</th><th>Scorer</th><th>计分</th></tr></thead><tbody>${entries.map(item=>`<tr><td>${escapeRecord(item.task_id)} · ${escapeRecord(item.task_version)}</td><td>${escapeRecord(item.harness)}</td><td>${escapeRecord(item.instance)}</td><td>${escapeRecord(item.input_sha256)}</td><td>${escapeRecord(item.prompt_sha256)}</td><td>${escapeRecord(item.scorer_revision)}</td><td>${item.counts_toward_score?'是':'否'}</td></tr>`).join('')}</tbody></table></div>`;
  })
  .catch(()=>{document.querySelector('#current-allowlist-summary').textContent='当前批次 allowlist 未加载；停止按记录空格推断待跑项。';document.querySelector('#current-allowlist-rows').textContent='请从仓库根目录启动本地服务并检查版本化 allowlist。';});
const macBatchNotice=document.querySelector('#mac-batch-summary');
fetch('../runs/review/mac-pending-batch-log-20261211/run-log.csv',{cache:'no-store'})
  .then(response=>{if(!response.ok)throw Error('batch log unavailable');return response.text();})
  .then(csv=>{
    const counts=addMacBatchRecords(csv);
    return fetch('../runs/review/mac-pending-batch-log-20261211/post-run-review.json',{cache:'no-store'})
      .then(response=>{if(!response.ok)throw Error('post-run review unavailable');return response.json();})
      .then(review=>{
        const linked=applyMacBatchReview(review);
        if(macBatchNotice)macBatchNotice.textContent=`仅限 Mac 2026-12-11 明列的 ${counts.count} 个产品×实例计划项：${linked} 项已关联评分/检查，${counts.stopped} 项中止，${counts.submitted} 项已提交未完成，${counts.unattempted} 项未尝试。此计数不代表整个面板的待跑总表；单例分不合并为任务级分数。`;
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
fetch('../runs/review/confirmed-cheating-score-adjustments-20261211.json',{cache:'no-store'})
  .then(response=>{if(!response.ok)throw Error('integrity adjustment register unavailable');return response.json();})
  .then(register=>{addIntegrityAdjustmentRecords(register);renderRecords();})
  .catch(()=>{});

async function readDashboardJson(response) {
  if (!response.ok) throw Error(`HTTP ${response.status}`);
  const bytes=new Uint8Array(await response.arrayBuffer());
  const utf16le=bytes[0]===0xff&&bytes[1]===0xfe;
  const text=new TextDecoder(utf16le?'utf-16le':'utf-8').decode(bytes.subarray(utf16le?2:0)).replace(/^\uFEFF/,'');
  return JSON.parse(text);
}
async function loadDshCandidateBatch() {
  const root='runs/review/dsh-candidate-batch-20261211/';
  try {
    const [index,preflightAudit]=await Promise.all([
      fetch(`../${root}run-index.json`,{cache:'no-store'}).then(readDashboardJson),
      fetch(`../${root}preflight-audit.json`,{cache:'no-store'}).then(readDashboardJson),
    ]);
    const verifiedRunIds=new Set(preflightAudit.filter(item=>item.status==='verified').map(item=>item.run_id));
    const scored=await Promise.all((index.cases??[]).map(async item=>{
      const scorePath=`${root}scores/${item.task}-tc${item.instance}.json`;
      try {
        const score=await fetch(`../${scorePath}`,{cache:'no-store'}).then(readDashboardJson);
        return {item,score,scorePath,scoreMatches:score.run_id===item.run_id&&score.scope==='single_test_case_result'&&score.status===item.score};
      } catch { return {item,score:null,scorePath,scoreMatches:false}; }
    }));
    for (const {item,score,scorePath,scoreMatches} of scored) {
      const task=data.tasks.find(candidate=>candidate.id===item.task);
      if (!task) continue;
      const instance=`tc${item.instance}`;
      const ambiguous=item.task==='469-9';
      const status=scoreMatches?score.status:'unknown';
      const usage=item.last_step_usage??{};
      const usageText=Object.entries(usage).map(([key,value])=>`${key}=${value}`).join(' · ');
      const duration=Number.isFinite(item.timing?.duration_ms)?`${(item.timing.duration_ms/1000).toFixed(1)} s`: '未记录';
      const timeText=item.timing?.started_at&&item.timing?.ended_at
        ? `开始 UTC ${item.timing.started_at}；结束 UTC ${item.timing.ended_at}；总耗时 ${duration}（run.json timing.duration_ms）`
        : `总耗时 ${duration}（run.json timing.duration_ms）`;
      const scoreText=scoreMatches?`官方单例原始状态：${status}`:'评分 JSON 缺失或 run_id/status 不匹配；原始状态待核';
      const boundary=verifiedRunIds.has(item.run_id)?'boundary_holds（15/15 预检审计通过）':'预检边界状态待核';
      const reason=[
        `DSH 候选试跑，不是正式成绩；${scoreText}；benchmark_score=null，不合成任务级分数或排名。`,
        `${boundary}；隔离/诚信为 not_verified：可见轨迹覆盖有限，不等于完整文件、网络或工具审计。run-index 生成时的 integrity_status 保留为 pending_review，当前审计口径以 integrity-audit.md 为准。`,
        `运行条件：请求模型 deepseek-v4.1-flash-1017，推理强度 high；服务端实际模型 unknown；DSH CLI 0.2.2-rc.5。${usageText?`用量仅为 events.jsonl step_end 的末步记录（${item.step_usage_count??'未记录'} 步中末步），不代表整次累计：${usageText}。`:'末步用量未记录。'}`,
        ['160-6','269-43','469-9'].includes(item.task)?'题目要求涉及宏；官方单例比较只核对单例输出，不证明宏可运行。':'',
        ambiguous?'469-9 题面未明确正负数与借/贷列映射；该原始单例状态照录，但本题整体排除产品/Harness能力比较，不将 failed 归因为产品失败。':'',
      ].filter(Boolean).join(' ');
      rows.push({
        dataset:'SpreadsheetBench',task:task.title,taskId:item.task,product:'DSH',instance,
        batch:`DSH 候选批次 · 2026-12-11 · ${item.run_id}`,
        result:ambiguous?`官方原始单例 ${status} · 题面歧义`:(scoreMatches?`官方单例${status==='passed'?'通过':'失败'} · 候选试跑`:'评分待核 · 候选试跑'),
        state:ambiguous?'题面歧义 · 原始状态保留，不作能力判定':(scoreMatches?`官方比较器${status==='passed'?'通过':'失败'} · boundary_holds · 诚信 not_verified`:'评分证据待核'),
        reason,runid:item.run_id,time:timeText,
        tokens:usageText?`DSH events.jsonl step_end 末步（非整次总量）：${usageText}`:'未记录',
        model:'请求 deepseek-v4.1-flash-1017 / high；服务端实际模型 unknown',
        boundary:`候选试跑；${boundary}；integrity not_verified；无任务级总分。`,
        attributionKind:ambiguous?'ambiguous_task':undefined,
        links:[
          {label:'批次汇总',path:`${root}summary.md`},
          {label:'结构化 run index',path:`${root}run-index.json`},
          {label:'运行记录 run.json',path:`${root}retrieved/${item.run_id}/run.json`},
          {label:'工具轨迹 events.jsonl',path:`${root}retrieved/${item.run_id}/events.jsonl`},
          {label:'单例评分 JSON',path:scorePath},
          {label:'产物工作簿',path:`${root}retrieved/${item.run_id}/artifacts/outputs/${item.task}_${item.instance}_output.xlsx`},
          {label:'预检审计（15/15 boundary_holds）',path:`${root}preflight-audit.json`},
          {label:'诚信审计（not_verified）',path:`${root}integrity-audit.md`},
          ...(ambiguous?[{label:'469-9 题面歧义与失败归因',path:`${root}469-attribution.md`}]:[]),
        ],
      });
    }
    renderRecords();
  } catch {
    // The existing record page remains usable when this optional candidate archive is unavailable.
  }
}
loadDshCandidateBatch();

async function loadYuanbaoPendingMatrixBatch() {
  const scoreRoot='runs/review/mac-yuanbao-pending-matrix-scores-20261211/';
  const returnRoot='runs/review/mac-yuanbao-pending-matrix-return-20261211-01/';
  const summaryPath=`${scoreRoot}README.md`;
  const runRecordPath=`${returnRoot}run-record.md`;
  const sumsPath=`${returnRoot}SHA256SUMS.txt`;
  const sessionByCase={
    '283-7/tc1':'0Sl6fKSEQAZ','283-7/tc2':'0Sl6fKSEQAa','283-7/tc3':'0Sl6fKSEQAb',
    '469-9/tc1':'0Sl6fKSEQAc','469-9/tc2':'0SmdzW07yQy','469-9/tc3':'0SmdzW07yQz',
    '565-19/tc1':'0SmdzW07yR0','565-19/tc2':'0SmdzW07yR1','565-19/tc3':'0SmdzW07yR2',
  };
  const observedTime={
    '283-7/tc1':'开始未记录；提交 22:08:48；完成观察 22:10:17；Asia/Shanghai；UI 用时未记录',
    '283-7/tc2':'开始 22:11:30；提交 22:12:18；完成观察 22:13:21；Asia/Shanghai；UI 用时未记录',
    '283-7/tc3':'开始 22:14:00；提交 22:15:00；完成观察 22:17:39；Asia/Shanghai；UI 用时未记录',
    '469-9/tc1':'开始 22:18:20；提交 22:19:12；完成观察 22:20:13；Asia/Shanghai；UI 用时未记录',
    '469-9/tc2':'开始 22:20:44；提交 22:21:30；完成观察 22:23:39；Asia/Shanghai；UI 用时未记录',
    '469-9/tc3':'开始 22:24:18；提交 22:26:17；完成观察 22:26:44；Asia/Shanghai；UI 用时未记录',
    '565-19/tc1':'开始未记录；提交约 22:28；完成观察约 22:29；Asia/Shanghai；UI 用时未记录',
    '565-19/tc2':'开始/提交未记录；完成观察约 22:32；Asia/Shanghai；UI 用时未记录',
    '565-19/tc3':'开始/提交未记录；完成观察约 22:36；Asia/Shanghai；UI 用时未记录',
  };
  const scoreSpecs=[
    ...['tc1','tc2','tc3'].map(instance=>({taskId:'283-7',instance,official:true})),
    ...['tc1','tc2','tc3'].map(instance=>({taskId:'565-19',instance,official:true})),
  ];
  for (const spec of scoreSpecs) {
    const instanceNumber=Number(spec.instance.slice(2));
    const scorePath=`${scoreRoot}${spec.taskId}/${spec.instance}/score.json`;
    const task=data.tasks.find(item=>item.id===spec.taskId);
    if (!task) continue;
    let score=null;
    try { score=await fetch(`../${scorePath}`,{cache:'no-store'}).then(readDashboardJson); } catch { /* keep score unknown when source is unavailable */ }
    const scoreBound=score?.scope==='single_test_case_result'&&score?.benchmark_score===null;
    const status=scoreBound?score.status:'unknown';
    const caseKey=`${spec.taskId}/${spec.instance}`;
    const artifactPath=`${returnRoot}outputs/yuanbao/${spec.taskId}/${spec.instance}/${spec.taskId}_${instanceNumber}_output.xlsx`;
    const isBlocked=spec.taskId==='565-19'&&spec.instance==='tc2'&&status==='blocked';
    const localHeaderPath=spec.taskId==='565-19'?`${scoreRoot}${spec.taskId}/${spec.instance}/header-local.json`:null;
    const reasonParts=[
      `元宝候选批次单例；官方评分 JSON scope=${score?.scope??'unknown'}，status=${status}，benchmark_score=${score?.benchmark_score===null?'null':'未确认'}，不合成任务级总分或排名。`,
      `诚信状态 not_verified；UI 搜索开关显示关闭不足以证明无联网或无污染。界面选项专家模式/Hy4 与运行状态“快速回答”存在冲突，实际运行模式未确认。UI 用时和 token 未记录。`,
    ];
    if (spec.taskId==='283-7') reasonParts.push('三实例官方单例均通过（3/3）；只报告各实例状态，不填写任务级成绩。');
    if (spec.taskId==='565-19') reasonParts.push('原件总体为 2/3 通过；tc2 的修复副本结果只作辅助诊断，不替换原件。');
    if (isBlocked) reasonParts.push('原件 docProps/custom.xml 使用未声明的 vt 前缀，比较器报 unbound prefix 无法解析；回传清单与评分 JSON 中的原件哈希一致，归因为产物格式异常，不是传输损坏。D1:E1 本地表头保留检查通过；这是本地补充检查，不是官方分。');
    else if (localHeaderPath) reasonParts.push('D1:E1 本地表头保留检查通过；这是本地补充检查，不是官方分。');
    const evidence=[
      {label:'评分与异常归因汇总',path:summaryPath},
      {label:'逐例原始运行记录',path:runRecordPath},
      {label:'回传 SHA-256 清单',path:sumsPath},
      {label:'官方原件单例评分 JSON',path:scorePath},
      {label:'回传原件 XLSX',path:artifactPath},
      ...(localHeaderPath?[{label:'本地 D1:E1 表头检查（非官方分）',path:localHeaderPath}]:[]),
    ];
    rows.push({
      dataset:'SpreadsheetBench',task:task.title,taskId:spec.taskId,product:'元宝专家模式',instance:spec.instance,
      batch:`元宝 pending-matrix 候选试跑 · 2026-12-11 · ${spec.instance}`,
      result:isBlocked?'原件官方比较器阻塞 · custom.xml 前缀异常':status==='passed'?'官方单例通过 · 候选试跑':`评分待核 · ${status}`,
      state:isBlocked?'原件产物格式阻塞 · 本地表头检查通过':status==='passed'?'官方单例通过 · 非正式任务分':'评分证据待核',
      outcomeKind:isBlocked?'artifact_blocked':status==='passed'?'official_pass':undefined,
      reason:reasonParts.join(' '),runid:score?.run_id??`manual-handoff-yuanbao-session-${sessionByCase[caseKey]??'unknown'}`,
      time:observedTime[caseKey]??'UI 用时未记录',tokens:'未记录',
      model:'专家模式/Hy4 与运行状态“快速回答”冲突；实际运行模式未确认',
      boundary:'诚信未验证；不据此记 0 或宣称无污染。非正式候选单例；benchmark_score=null。',
      links:evidence,
    });
    if (isBlocked) {
      const repairScorePath=`${scoreRoot}565-19/tc2/repair/repaired-copy-score.json`;
      const repairOutputPath=`${scoreRoot}565-19/tc2/repair/565-19_2_output-namespace-repair-copy.xlsx`;
      let repairScore=null;
      try { repairScore=await fetch(`../${repairScorePath}`,{cache:'no-store'}).then(readDashboardJson); } catch { /* keep repair copy status unknown */ }
      const repairPassed=repairScore?.status==='passed'&&repairScore?.scope==='single_test_case_result'&&repairScore?.benchmark_score===null;
      rows.push({
        dataset:'SpreadsheetBench',task:task.title,taskId:spec.taskId,product:'元宝专家模式',instance:spec.instance,
        batch:'元宝 tc2 修复副本比较 · 辅助结果（原件另行保留）',
        result:repairPassed?'修复副本官方比较器通过 · 辅助结果':'修复副本评分待核',
        state:repairPassed?'修复副本比较通过 · 原件仍阻塞':'修复副本评分待核',outcomeKind:repairPassed?'repair_copy_pass':undefined,
        reason:`只在副本的可选 docProps/custom.xml 根节点补上标准 vt namespace 声明；原始 XLSX 未修改。固定官方比较器对副本返回 ${repairScore?.status??'unknown'}，benchmark_score=null。综合口径：原件 2/3 通过；修复辅助结果 3/3，不将原件写成无异常 3/3。`,
        runid:repairScore?.run_id??'repaired-copy run ID 未记录',time:'UI 用时未记录',tokens:'未记录',
        model:'官方比较器复评修复副本；不代表产品原件',boundary:'候选试跑的辅助诊断；原件 tc2 仍为产物格式阻塞。',
        links:[
          {label:'修复副本官方比较器评分 JSON',path:repairScorePath},
          {label:'只修复可选 namespace 的脚本',path:`${scoreRoot}565-19/tc2/repair/repair_optional_custom_xml.py`},
          {label:'修复副本 XLSX',path:repairOutputPath},
          {label:'原件官方评分（仍 blocked）',path:scorePath},
          {label:'评分与异常归因汇总',path:summaryPath},
        ],
      });
    }
  }
  const excludedTask=data.tasks.find(item=>item.id==='469-9');
  if (excludedTask) for (const instance of ['tc1','tc2','tc3']) {
    const caseKey=`469-9/${instance}`;
    const instanceNumber=Number(instance.slice(2));
    rows.push({
      dataset:'SpreadsheetBench',task:excludedTask.title,taskId:'469-9',product:'元宝专家模式',instance,
      batch:`元宝 pending-matrix 候选材料 · 2026-12-11 · ${instance}`,
      result:'题意映射歧义 · 排除能力比较 · 未运行评分器',state:'排除 · 未评分 · 不列能力通过/失败',outcomeKind:'ambiguous_excluded',
      reason:'本题正负数与借/贷列映射存在题意歧义。按评分与归因记录排除能力比较，本批未运行评分器；保留原始产品运行与回传文件仅供追溯，不给通过/失败结论。诚信未验证；UI 用时和 token 未记录。',
      runid:`manual-handoff-yuanbao-session-${sessionByCase[caseKey]}`,time:observedTime[caseKey],tokens:'未记录',
      model:'专家模式/Hy4 与运行状态“快速回答”冲突；实际运行模式未确认',
      boundary:'排除题意歧义比较；不评分、不作能力归因；诚信未验证。',
      links:[
        {label:'评分与排除归因（未运行评分器）',path:summaryPath},
        {label:'逐例原始运行记录',path:runRecordPath},
        {label:'回传 SHA-256 清单',path:sumsPath},
        {label:'回传产物 XLSX',path:`${returnRoot}outputs/yuanbao/469-9/${instance}/469-9_${instanceNumber}_output.xlsx`},
      ],
    });
  }
  const stockTask=workflowCatalog.theagentcompany.find(item=>item.id==='ds-stock-analysis-slides');
  if (stockTask) rows.push({
    dataset:'TheAgentCompany',task:stockTask.title,product:'元宝专家模式',instance:'stock-analysis',
    batch:'元宝候选运行 · 2026-12-11 · 已提交未完成',
    result:'已提交 · 仍处理中 · 待完成 · 未评分',state:'执行处理中 · 无最终回复或产物',outcomeKind:'submitted_processing',
    reason:'会话仍处于处理中；截至 23:06:34（Asia/Shanghai）未见最终回复或产物。按当前状态待完成，不评分、不重跑。诚信未验证；UI 用时和 token 未记录。专家模式/Hy4 与运行状态“快速回答”存在冲突，实际模式未确认。',
    runid:'0SmdzW07yR3',time:'状态观察至 23:06:34；结束时间与 UI 用时未记录',tokens:'未记录',
    model:'专家模式/Hy4 与运行状态“快速回答”冲突；实际运行模式未确认',
    boundary:'候选运行处理中；诚信未验证；无最终回复/产物，不评分、不重跑。',
    links:[
      {label:'评分与异常状态汇总',path:summaryPath},
      {label:'逐例原始运行记录',path:runRecordPath},
      {label:'回传 SHA-256 清单（仅已存在文件）',path:sumsPath},
    ],
  });
  renderRecords();
}
loadYuanbaoPendingMatrixBatch();
