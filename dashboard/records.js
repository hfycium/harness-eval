const escapeRecord = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const statusRecord = value => ({passed:'通过',failed:'失败',unknown:'未知',uncollected:'未回收'})[value] ?? value ?? '未记录';
function taskExplicitlyExcluded(task) {
  if (typeof task?.comparisonDisposition === 'string') return task.comparisonDisposition === 'excluded';
  if (task?.scope === 'excluded' || task?.scope === 'candidate') return task.scope === 'excluded';
  if (typeof task?.excluded === 'boolean') return task.excluded;
  return task?.selectionTag === '移出核心';
}
function taskRecordForRow(row) {
  if (!row.taskId) return null;
  return data.tasks.find(task=>task.id===row.taskId)
    ?? workflowCatalog.theagentcompany.find(task=>task.id===row.taskId)
    ?? null;
}
function rowTaskExplicitlyExcluded(row) {
  return row.taskExcluded === true || taskExplicitlyExcluded(taskRecordForRow(row));
}
const mainStatuses=['通过','失败','未运行','未评分'];
const placeholderRunIds=new Set(['无','无（当前版本未提交）','未关联']);
function runIdText(value) {
  const text=String(value ?? '').trim();
  // Values that describe the absence of a run are not run identifiers.
  const placeholder=!text || placeholderRunIds.has(text) || /未记录|未创建|未关联|未提供/.test(text) || /^无[（(]/.test(text);
  return placeholder ? '未创建 / 未记录' : text;
}
function statusFromScore(value) {
  return value==='passed' ? '通过' : value==='failed' ? '失败' : null;
}
function localOutcome(score) {
  const match=String(score ?? '').match(/(\d+)\s*\/\s*(\d+)/);
  return match ? (Number(match[1])>=Number(match[2]) ? '通过' : '失败') : null;
}
function rowText(row) {
  return `${row.state ?? ''} ${row.result ?? ''} ${row.reason ?? ''}`;
}
// One main status per record: 通过 / 失败 / 未运行 / 未评分.
// 未运行 = 没有发生产品提交；未评分 = 有运行/产物但没有有效分数。
function primaryStatus(row) {
  if (row.integrityKind==='confirmed' && row.rawScore) return Number(row.reportedScore)===0 ? '失败' : (statusFromScore(row.rawScore) ?? '未评分');
  if (row.localScore!=null) { const outcome=localOutcome(row.localScore); if (outcome) return outcome; }
  if (row.rawScore && row.rawScore!=='unknown') { const outcome=statusFromScore(row.rawScore); if (outcome) return outcome; }
  if (row.outcomeKind==='submitted_unknown' || row.outcomeKind==='artifact_blocked' || row.outcomeKind==='ambiguous_excluded') return '未评分';
  const state=String(row.state ?? '');
  // Explicit "no product run" states win over incidental mentions of 未评分 in the notes.
  if (/not run|未运行|未提交|未创建|未尝试|预检阻塞|凭据阻塞|excluded from batch|current version excluded|MISSING_CREDENTIAL/i.test(state)
    && !/已提交|submitted\s*\/\s*(stopped|incomplete)/i.test(state)) return '未运行';
  const text=rowText(row);
  if (/已提交|中止|stopped|incomplete|处理中|未完成|待核|待复核|阻塞|未评分/.test(text)) return '未评分';
  if (/未尝试|未提交|未创建|未运行|预检|MISSING_CREDENTIAL/.test(text)) return '未运行';
  return row.taskStatusOnly ? '未运行' : '未评分';
}
// Anomalies and scope qualifiers are additional information, never the main status.
function statusQualifiers(row) {
  const labels=[];
  if (row.localScore!=null) labels.push(`本地 ${row.localScore}（非官方）`);
  if (row.historicalScore) labels.push(`历史本地分 ${row.historicalScore}（过程记录 · 非官方）`);
  if (row.diagnostic) labels.push(`规范化副本诊断 ${row.diagnostic.value}（normalized_copy_diagnostic · 非正式分）`);
  if (row.recalcCandidate) labels.push(`${row.recalcCandidate.label} ${row.recalcCandidate.value}（非官方 · 独立复核待完成）`);
  if (row.normalizedCopyDiagnostic) labels.push(`规范化副本诊断 ${row.normalizedCopyDiagnostic.value}（normalized_copy_diagnostic · 非正式分）`);
  if (row.integrityKind==='confirmed') labels.push('确认污染');
  else if (row.integrityKind==='unverified') labels.push('诚信未验证');
  if (row.attributionKind==='ambiguous_task' || row.outcomeKind==='ambiguous_excluded') labels.push('题面歧义 · 不作能力比较');
  if (row.outcomeKind==='artifact_blocked') labels.push('原件产物格式阻塞');
  if (row.outcomeKind==='repair_copy_pass') labels.push('修复副本');
  if (row.outcomeKind==='submitted_unknown') labels.push('已提交 · 完成状态未知');
  if (/中止|stopped/i.test(rowText(row))) labels.push('执行已中止');
  if (row.rankingExcluded) labels.push('不入能力排名 · 仅过程记录');
  if (row.historicalPreflight) labels.push('历史预检 · 未提交');
  if (row.taskId==='160-6' && /artifact not auto-collected/i.test(String(row.state??''))) labels.push('未自动回收：文件名合同不一致（非内容失败）');
  if (row.supersededScore) labels.push('同实例已有评分运行');
  else if (row.superseded) labels.push('较早批次 · 后续已有运行记录');
  return [...new Set(labels)];
}
function statusClass(status) {
  return status==='通过' ? 'pass' : status==='失败' ? 'fail' : status==='未评分' ? 'warn' : 'na';
}
function recordHref(path) {
  if (!path) return '';
  if (path.toLowerCase().endsWith('.md')) {
    if (!['docs/','runs/review/','cases/public/'].some(root => path.startsWith(root)) || /(credential|secret|token|private|session)/i.test(path)) return '';
    return `./evidence.html?from=records&path=${encodeURIComponent(path)}`;
  }
  return `../${path}`;
}
function linksForRecord(links, impairedPaths) {
  const impaired=new Set(impairedPaths ?? []);
  const unique = new Map(links.filter(item => item.path && !item.path.endsWith('/') && recordHref(item.path)).map(item => [item.path, item]));
  return [...unique.values()].map(item => `<a href="${escapeRecord(recordHref(item.path))}"${impaired.has(item.path)?' class="link-impaired" title="该文件在生成时中文被替换为问号，原文无法恢复"':''}>${escapeRecord(item.label)}${impaired.has(item.path)?'（中文已乱码）':''}</a>`).join('');
}
const rows = records().filter(row => !row.staged).map(row => ({
  dataset:row.task.dataset ?? 'SpreadsheetBench', task:row.task.title, taskId:row.task.id, product:row.product, instance:row.instance,
  taskExcluded:taskExplicitlyExcluded(row.task),
  taskExclusionNote:row.task.selectionNote,
  pilot:Boolean(row.pilot || row.formal === false || row.task.pilot),
  batch:`${row.instance} · ${row.pilot || row.formal === false || row.task.pilot ? '候选试跑' : '正式记录'}`,
  result:row.resultOverride||`官方原始 ${statusRecord(row.raw)} · 报告 ${statusRecord(row.report)}`, rawScore:row.raw, reportScore:row.report, state:row.run, runid:runIdText(row.runid), reason:row.reason,
  outcomeKind:row.outcomeKind,
  runEvidence:row.runEvidence, outputEvidence:row.outputEvidence,
  impairedEvidence:row.impairedEvidence,
  normalizedCopyDiagnostic:row.normalizedCopyDiagnostic,
  time:row.time, tokens:row.tokens, model:row.model, boundary:row.boundary,
  links:[{label:'评分记录',path:row.evidence},{label:'运行记录',path:row.runEvidence},{label:'输入',path:row.inputEvidence},{label:'产品输入包',path:row.inputPackageEvidence},{label:'提示',path:row.promptEvidence},{label:'产物',path:row.outputEvidence},{label:'归档',path:row.historyEvidence},{label:'本地补充检查',path:row.headerEvidence},{label:'修复副本评分',path:row.repairEvidence},{label:'规范化副本诊断（normalized_copy_diagnostic · 非正式分）',path:row.normalizedCopyDiagnostic?.scorePath},{label:'规范化修复记录（原件/副本哈希、规范化器哈希）',path:row.normalizedCopyDiagnostic?.repairPath},{label:'题目来源',path:row.task.source}],
}));
for (const task of workflowCatalog.theagentcompany) {
  for (const [product, result] of Object.entries(task.productResults ?? {})) {
    for (const entry of result.entries ?? []) {
      // The workflow catalog stores the authoritative run id only in the evidence path
      // (<batch>/<run_id>/run.json); surface it so runs stay distinguishable per batch.
      const runJsonPath=(entry.evidence ?? []).map(link => String(link.path ?? '')).find(path => /\/run\.json$/.test(path));
      const derivedRunId=runJsonPath ? decodeURIComponent(runJsonPath).split('/').slice(-2)[0] : (entry.localRunId ? `local-run:${entry.localRunId}` : entry.sessionId ? `session:${entry.sessionId}` : entry.runIdStatus==='unarchived' ? '未归档（原始 run_id/session_id 未记录）' : '见运行记录');
      const rawLocalScore=entry.score?.historical ? undefined : (entry.score?.value ?? entry.headline?.match(/^质量检查 (\d+\/\d+)$/)?.[1]);
      // "未评分 · blocked" / "未通过" are status words, not local scores; keep them out of the score tag.
      const localScore=rawLocalScore && !/未评分|未通过/.test(String(rawLocalScore)) ? rawLocalScore : undefined;
      rows.push({dataset:'TheAgentCompany',task:task.title,taskId:task.id,taskExcluded:taskExplicitlyExcluded(task),product,batch:entry.batch,
        localScore,
        historicalScore:entry.score?.historical ? entry.score.value : undefined,
        diagnostic:entry.diagnostic ? {...entry.diagnostic} : undefined,
        result:entry.score ? `${entry.score.label} ${entry.score.value} · ${entry.score.scope}` : entry.headline,
        state:entry.score ? result.label : (entry.headline || result.label),reason:entry.note,runid:derivedRunId,time:'见运行记录',tokens:'见运行记录',model:'见题目运行条件与来源',boundary:'见题目运行记录',
        links:[...(entry.evidence ?? []),{label:'题目来源',path:task.source}]});
    }
  }
}
for (const task of workflowCatalog.theagentcompany) {
  const hasLinkedRun=Object.values(task.productResults ?? {}).some(result=>(result.entries ?? []).length>0);
  if (hasLinkedRun) continue;
  for (const product of products) rows.push({
    dataset:'TheAgentCompany',task:task.title,taskId:task.id,taskExcluded:taskExplicitlyExcluded(task),product,batch:'题目准备状态（非运行记录）',taskStatusOnly:true,
    result:'无关联运行记录',state:'题目准备状态 / 无关联运行记录',
    reason:`当前记录页没有关联到 ${product} 的运行。此格只展示题目级准备状态，不代表已提交运行或产品失败。${task.casePreparation?.runtimeBlocker ?? task.status ?? '下一步待核对题目准备状态。'}`,
    runid:'未关联',time:'未记录',tokens:'未记录',model:'未提交产品任务',boundary:'无本题运行边界记录',
    links:[...(task.evidence ?? []),...(task.source?[{label:'题目与准备来源',path:task.source}]:[])],
  });
}
const yuanbao269Task=data.tasks.find(task=>task.id==='269-43');
for (const instance of ['tc1','tc2','tc3']) rows.push({
  dataset:'SpreadsheetBench', task:yuanbao269Task.title, taskId:'269-43', product:'元宝专家模式', instance,
  batch:'269-43 元宝候选试跑 · 2026-12-11 文件/会话预检',historicalPreflight:true,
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
  rawScore:'passed',reportScore:'unknown',pilot:true,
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
scoringDispositionNote.innerHTML=`<summary>未评分项处置 · 2026-12-15 更新</summary>
  <p><b>有产物但仅本地重算候选：</b>SpreadsheetBench 58296 的 WorkBuddy tc1、豆包 tc1、豆包 tc3 本地重算候选通过（8/8）；WorkBuddy tc2 本地重算候选失败（7/8），原因是产物把输入 E4 由 44008 改为 43983，同一公式在冻结输入上重算 8/8，属输入改写、不是公式错误，不记作弊或 0。均为「本地重算候选（非官方，独立复核待完成）」，官方 benchmark 分仍为 null，题目仍在排除区，不生成五款任务级分；scorer v0.3 冻结前须完成独立盲审。</p>
  <p><b>交付/运行未完成：</b>TheAgentCompany Excel 格式题的元宝原始 XLSX 因 custom.xml 未声明 vt 前缀而格式异常，原件不评分；修复副本不替代原件。WorkBuddy 等待 900 秒后队列仍未领取，提交/附件未确认，归因 unknown，不是产品执行失败。stock-analysis 元宝已关联 session 0SmdzW07yR3；Mac 记录截至 2026-12-11 23:06:34 仍处理中且无最终回复/产物，当前 UI 未能复核，故记已提交未完成、当前状态 unknown，不记未尝试。<a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fmac-yuanbao-stock-analysis-followup-20261212.md">查看会话对账记录</a></p>
  <p><b>题意歧义，排除评分：</b>SpreadsheetBench 115-31、469-9 与 TheAgentCompany 报价题均不生成有效能力分。七道 TheAgentCompany 候选中，SQLite、查找会议表格和收集会议反馈已完成本地合成题包校准，待工作站试跑。其余四道仍在准备。</p>
  <p><a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fmac-pending-batch-log-20261211%2FPOST-RUN-REVIEW-20261211.md">Mac 批次评分与异常复核</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fspreadsheetbench-58296-scorer-v02-20261212%2FREADME.md">58296 最新静态校准与产物复核</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Ftheagentcompany-excel-stock-anomaly-review-20261212%2FREADME.md">Excel 与股票分析异常归因</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fstock-analysis-scorer-v02-20261212%2FREADME.md">股票分析 scorer v0.2 与人工复核</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fstock-analysis-codex-manual-review-20261212.md">Codex 图表与讲稿复核</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Fspreadsheetbench-admission-dispositions-20261212%2F115-31.md">115-31 准入处置</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Ftheagentcompany-quote-excel-dispositions-20261212%2FREADME.md">报价题与 Excel 处置</a> · <a href="./evidence.html?from=records&amp;path=runs%2Freview%2Ftheagentcompany-seven-candidate-prep-20261212%2Fassessment.md">七道 TheAgentCompany 候选盘点</a></p>`;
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
    const reportedSessionId=String(source.session_title_or_id??'').match(/chrome:\/\/doubaowork-chat\/chat\/(\d+)/)?.[1] ?? null;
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
    const laterYuanbaoMatrixRow=isSpreadsheet&&product==='元宝专家模式'&&rows.find(candidate=>candidate.dataset==='SpreadsheetBench'&&candidate.taskId===task.id&&candidate.product===product&&candidate.instance===instance&&candidate.runEvidence==='runs/review/mac-yuanbao-pending-matrix-return-20261211-01/run-record.md');
    if(laterYuanbaoMatrixRow&&source.status!=='completed'){
      if(!laterYuanbaoMatrixRow.links.some(link=>link.path==='runs/review/mac-pending-batch-log-20261211/run-log.csv'))laterYuanbaoMatrixRow.links.push({label:'较早批次未尝试记录（后续运行已回收）',path:'runs/review/mac-pending-batch-log-20261211/run-log.csv'});
      continue;
    }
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
    const existingSpreadsheetRow=isSpreadsheet&&rows.find(candidate=>candidate.dataset==='SpreadsheetBench'&&candidate.taskId===task.id&&candidate.product===product&&candidate.instance===instance&&candidate.runEvidence==='runs/review/mac-pending-batch-log-20261211/README.md');
    if(existingSpreadsheetRow){
      for(const link of links){if(!existingSpreadsheetRow.links.some(item=>item.path===link.path))existingSpreadsheetRow.links.push(link);}
      if(source.status==='completed'&&existingSpreadsheetRow.rawScore==='unknown'&&!existingSpreadsheetRow.state?.includes('已中止')){
        existingSpreadsheetRow.reason=`${existingSpreadsheetRow.reason??''} Mac 批次 CSV 记录该实例已完成并回收产物；固定评分仍以已关联评分 JSON 为准。`;
      } else if(source.status!=='completed') {
        existingSpreadsheetRow.reason=`${existingSpreadsheetRow.reason??''} 同一批次 CSV 对账：${state}。`;
      }
      continue;
    }
    rows.push({
      dataset:source.benchmark,
      task:task.title,
      taskId:task.id,
      product,
      instance:isSpreadsheet?instance:rawTaskId,
      sourceInstance:isSpreadsheet?rawTaskId+'/'+instance:rawTaskId,
      batch:'Mac 候选试跑 · 回传后本机评分',
      pilot:true,
      result:source.status==='completed'&&linkedArtifacts===0?'界面完成 · 产物回收未核实 · 未评分':result,
      state,
      runid:isSpreadsheet?'产品原生 run_id 未记录':(reportedSessionId?`session:${reportedSessionId}`:source.status==='completed'?'未归档（产品 session/run ID 未记录）':source.status==='submitted_not_completed_stopped'?'已中止；session ID 未记录':'未运行（未提交）'),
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
// 2026-12-15 ruling: 58296 keeps its original 未评分 status; the local recalculation result is a
// candidate tag with its own evidence, never an official score or a task-level result.
function applyWorker2RecalcRows() {
  const catalog=workflowCatalog.recalc58296 ?? {root:'runs/review/2026-12-14-worker2-anomaly-review/58296-recalc', specs:{}};
  for (const row of rows) {
    if (row.worker2RecalcApplied) continue;
    if (row.dataset!=='SpreadsheetBench' || row.taskId!=='58296') continue;
    const spec=catalog.specs[`${row.product}|${row.instance}`];
    if (!spec) continue;
    row.worker2RecalcApplied=true;
    row.recalcCandidate={label:spec.outcome==='pass'?'本地重算候选通过':'本地重算候选失败', value:spec.value, outcome:spec.outcome};
    const verdict=spec.outcome==='pass'?'本地重算候选通过':'本地重算候选失败';
    row.reason=`${row.reason??''} 2026-12-15 主对话裁定（本地重算候选，非官方，独立复核待完成）：本地 scorer v0.3 候选（LibreOffice 25.8.7.3 全量重算）判定 ${verdict} ${spec.value}。${spec.note} 官方 benchmark 分仍为 null，不覆盖官方分；58296 仍在排除区，只有这四份既有产物，不生成五款任务级分或正式排名；scorer 冻结前须完成 27 个校准样例与四份产物的独立盲审。`;
    row.state=`${row.state??''} · ${verdict}（非官方，独立复核待完成）`;
    row.links=[...(row.links??[]),
      {label:`本地重算记录 · ${verdict} ${spec.value}（scorer v0.3 候选）`,path:`${catalog.root}/records/${spec.file}`},
      {label:'58296 重算口径与校准说明',path:`${catalog.root}/README.md`},
      {label:'58296 复核结论（Worker2）',path:'runs/review/2026-12-14-worker2-anomaly-review/README.md'},
      {label:'2026-12-15 主对话裁定',path:'docs/2026-12-15-评分口径与交付裁定.md'},
    ];
  }
}
function applyMacBatchReview(review) {
  let linked=0;
  for (const item of review.items ?? []) {
    const row=rows.find(candidate => (candidate.batch==='Mac 候选试跑 · 回传后本机评分'||candidate.runEvidence==='runs/review/mac-pending-batch-log-20261211/README.md') && candidate.dataset===item.dataset && candidate.taskId===item.task_id && candidate.product===item.product &&
      (item.dataset==='SpreadsheetBench' ? candidate.instance===item.instance : candidate.sourceInstance===item.source_instance));
    if (!row) continue;
    linked++;
    row.links.push({label:`${item.score_label} · ${item.score_status}`,path:item.score_path});
    if (item.dataset==='SpreadsheetBench') {
      row.rawScore=item.score_status;
      row.reportScore='unknown';
      row.result=`官方单例比较${item.score_status==='passed'?'通过':'失败'} · 候选结果`;
      row.state='已评分 · 候选单例；非正式任务分';
      row.reason=`产物哈希已与运行记录对应。固定官方比较器单例结果为 ${item.score_status}；单例结果不生成任务级分数。${row.reason ? ` ${row.reason}` : ''}`;
      if (item.task_id==='283-7' && item.product==='WorkBuddy') {
        row.links.push({label:'269-43 / 283-7 逐实例复核（来源、哈希、批次）',path:'runs/review/spreadsheetbench-269-43-283-7-admission-audit-20261213/README.md'});
        row.links.push({label:'WorkBuddy 283-7 逐实例机器记录',path:'runs/review/spreadsheetbench-269-43-283-7-admission-audit-20261213/per-instance.json'});
        const provenanceNote=item.instance==='tc2'
          ? '独立复核确认：内容比较通过，但本例处理时输入曾被原位改写并恢复；改写后输入哈希未记录，故来源完整性降级、诚信未验证。'
          : item.instance==='tc3'
            ? '独立复核确认：内容比较通过；本例会话 ID、提示哈希和输入观测哈希未记录，来源完整性无法核实、诚信未验证。'
            : '独立复核确认：内容比较通过且本例输入哈希匹配；会话唯一性及文件边界未验证，诚信未验证。';
        row.reason+=` ${provenanceNote}`;
      }
    } else if (item.task_id==='admin-get-best-vendor-quote') {
      row.result=item.score_status==='ambiguous'?'条件检查有歧义，题目排除':'本地条件检查失败；题目排除';
      row.state=`已完成 · ${item.score_label} · 非官方分`;
      row.reason=`规格口径存在歧义，WorkBuddy 结果在容量下限/精确规格两种解释下分别通过/失败；豆包 CSV 逗号字段格式不合格。${row.reason ? ` ${row.reason}` : ''}`;
    } else if (item.task_id==='ds-stock-analysis-slides' && item.product==='豆包工作') {
      const doubaoLinks=[
        {label:'人工复核 · local 7/8（非官方）',path:'runs/review/mac-pending-batch-log-20261211/manual-review/stock-analysis/doubao-manual-review-20261211.md'},
        {label:'人工复核结构化记录 JSON',path:'runs/review/mac-pending-batch-log-20261211/manual-review/stock-analysis/doubao-manual-review-20261211.json'},
        {label:'本轮复核报告与完整布局限制',path:'runs/review/stock-analysis-scorer-v02-20261212/README.md'},
        {label:'本轮人工复核 JSON',path:'runs/review/stock-analysis-scorer-v02-20261212/doubao-manual-review-20261212.json'},
      ];
      // The workflow catalog already renders this same Mac run with its rubric review; fold the
      // Mac-batch wrapper into that row instead of showing the same run twice.
      const primaryRow=rows.find(candidate => candidate!==row && candidate.taskId===item.task_id && candidate.product===item.product && candidate.dataset===row.dataset && String(candidate.batch??'').includes('本地 rubric 复核'));
      if (primaryRow) {
        for (const link of doubaoLinks) if (!(primaryRow.links??[]).some(existing => existing.path===link.path)) primaryRow.links=[...(primaryRow.links??[]), link];
        row.duplicateOf=primaryRow;
        continue;
      }
      for (const link of doubaoLinks) row.links.push(link);
      // 2026-12-15 ruling: the historical 7/8 is a process record, CSV is blocked on an undefined schema.
      row.localScore=undefined;
      row.historicalScore='7/8';
      row.result='历史过程记录 · CSV 口径未定/阻塞；图表 5/5；讲稿 2/2';
      row.state='历史过程记录 · 本地人工复核 7/8（非官方）· CSV 口径未定/阻塞';
      row.reason=`2026-12-15 主对话裁定：当前版本不进入五款能力排名；CSV 项改记口径未定/阻塞，不作为产品失败项；整页渲染确认豆包五页无裁切、重叠、乱码，未发现新增缺陷；历史本地人工复核 7/8 仅作过程记录，不重算新分。按既有本地 rubric 复核为 7/8（非官方）：CSV 0/1、图表 5/5、讲稿 2/2。五张图的数据在展示精度内与冻结输入相符；讲稿中的“分红再投资收益”和“股东结构更机构化”无法由输入验证，未新增扣分。图表图片已查看，但 PowerPoint COM 无法启动，完整幻灯片布局仍待检查；官方分 null。${row.reason ? ` ${row.reason}` : ''}`;
    } else {
      row.result='CSV local-0.1 结构检查失败；PPTX 与讲稿结构项通过；视觉/语义总评未完成';
      row.state='部分结构检查完成 · 总分未生成 · 官方分 null';
      row.reason=`CSV 表头和行内容未匹配冻结输入；PPTX 五页均有图与文字，讲稿有五段标题。未完成图表正确性、视觉可读性和讲稿语义审阅，因此不合成总分。${row.reason ? ` ${row.reason}` : ''}`;
    }
  }
  for (const item of review.holds ?? []) {
    const row=rows.find(candidate => (candidate.batch==='Mac 候选试跑 · 回传后本机评分'||candidate.runEvidence==='runs/review/mac-pending-batch-log-20261211/README.md') && candidate.dataset===item.dataset && candidate.taskId===item.task_id && candidate.product===item.product &&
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
function renderCell(row, runIndex, runTotal) {
  if (row.taskStatusOnly) return `<div class="matrix-run matrix-run-placeholder"><div class="matrix-run-head"><span class="matrix-placeholder">题目准备状态</span><span class="matrix-kind">无关联运行记录</span></div>
    <div class="matrix-detail"><b>没有关联到该产品的运行记录</b>
      <p>${escapeRecord(row.reason)}</p>
      <dl><dt>Run ID</dt><dd>未创建 / 未关联</dd><dt>耗时</dt><dd>未记录</dd><dt>Token</dt><dd>未记录</dd><dt>下一步</dt><dd>${escapeRecord(row.state)}</dd></dl>
      <div class="record-links">${linksForRecord(row.links, row.impairedEvidence) || '题目准备来源未记录'}</div></div></div>`;
  const status = primaryStatus(row);
  const qualifiers = statusQualifiers(row);
  const stateClass = statusClass(status);
  const kind = row.integrityKind&&!row.rawScore ? '诚信登记' : (row.pilot || row.batch?.includes('候选试跑')) ? '候选试跑' : row.dataset === 'SpreadsheetBench' ? '正式记录' : '运行记录';
  const candidateScore = !row.resultOverride && row.pilot && row.rawScore && row.rawScore !== 'unknown'
    ? `官方单例原始评分：${statusRecord(row.rawScore)} · 候选记录；任务级报告分未生成`
    : null;
  const resultText=row.integrityKind==='confirmed'&&row.rawScore?`原始比较器：${statusRecord(row.rawScore)} · 最终报告分：${row.reportedScore??'未记录'}`:row.result||candidateScore||'结果未记录';
  const reasonText=row.integrityReason?`${row.integrityReason} ${row.integrityExcluded?'该 run 不计入有效批次。':''}`:row.reason||'归因未记录';
  const runLabel = runTotal>1 ? `<span class="matrix-run-index">运行 ${runIndex+1}/${runTotal}</span>` : '';
  const qualifierText = qualifiers.length ? `<span class="matrix-qualifiers">${escapeRecord(qualifiers.join(' · '))}</span>` : '';
  return `<details class="matrix-run"><summary><span class="pill ${stateClass} matrix-state">${escapeRecord(status)}</span>${runLabel}${qualifierText}${kind ? `<span class="matrix-kind">${kind}</span>` : ''}</summary>
    <div class="matrix-detail"><b>${escapeRecord(resultText)}</b>
      <p>${escapeRecord(reasonText)}</p>
      <dl><dt>主状态</dt><dd>${escapeRecord(status)}${qualifiers.length?` · ${escapeRecord(qualifiers.join('；'))}`:''}</dd>
      <dt>状态</dt><dd>${escapeRecord(row.state || '未记录')}</dd><dt>批次</dt><dd>${escapeRecord(row.batch || '未记录')}</dd>
      <dt>Run ID</dt><dd>${escapeRecord(runIdText(row.runid))}</dd><dt>耗时</dt><dd>${escapeRecord(row.time || '未记录')}</dd>
      <dt>Token</dt><dd>${escapeRecord(row.tokens || '未记录')}</dd><dt>模型 / 边界</dt><dd>${escapeRecord(row.model || '未记录')} · ${escapeRecord(row.boundary || '未记录')}</dd></dl>
      <div class="record-links">${linksForRecord(row.links, row.impairedEvidence) || '证据未记录'}</div></div></details>`;
}
function renderTaskMatrix(taskRows, visibleProducts) {
  const isSpreadsheet = taskRows[0]?.dataset === 'SpreadsheetBench';
  // SpreadsheetBench keeps one row per instance. TheAgentCompany tasks are split
  // across product batches, so they share one row instead of one sparse row per batch.
  const rowKeys = isSpreadsheet
    ? [...new Set(taskRows.map(r => r.instance || r.batch))]
    : ['运行记录'];
  const rowLabel = isSpreadsheet ? '实例' : '运行记录';
  const cells = rowKeys.map(key => {
    const rowCells = visibleProducts.map(product => {
      const rank = row => row.historicalPreflight ? 3 : ({'通过':0,'失败':0,'未评分':1,'未运行':2})[primaryStatus(row)] ?? 2;
      const cellRows = taskRows.filter(r => r.product === product && (isSpreadsheet ? (r.instance || r.batch) === key : true))
        .slice().sort((a,b) => rank(a) - rank(b));
      const taskExcluded=taskRows.some(row=>row.taskExcluded);
      const emptyExcluded=taskRows.find(row=>row.excludedCellText)?.excludedCellText ?? '题目已排除<br>不适用';
      if (!cellRows.length) return `<td>${taskExcluded ? `<span class="matrix-empty">${escapeRecord(emptyExcluded)}</span>` : '<span class="matrix-empty" title="缺少关联记录不能证明没有运行">无关联运行记录<br>不能据此判断未运行</span>'}</td>`;
      return `<td>${cellRows.map((row, index) => renderCell(row, index, cellRows.length)).join('')}</td>`;
    }).join('');
    return `<tr><th scope="row">${escapeRecord(isSpreadsheet ? key : rowLabel)}</th>${rowCells}</tr>`;
  }).join('');
  return `<div class="matrix-scroll"><table class="records-matrix"><thead><tr><th scope="col">${rowLabel}</th>${visibleProducts.map(p => `<th scope="col">${escapeRecord(p)}</th>`).join('')}</tr></thead><tbody>${cells}</tbody></table></div>`;
}
function renderRecords() {
  const dataset=document.querySelector('#records-dataset').value;
  const product=productSelectRecords.value;
  const query=document.querySelector('#records-search').value.trim().toLowerCase();
  const found=rows.filter(r => !r.duplicateOf && (!dataset || r.dataset===dataset) && (!product || r.product===product) && (!query || [r.task,r.product,r.batch,r.runid,r.result,r.state,r.instance].some(v => String(v ?? '').toLowerCase().includes(query))));
  const container=document.querySelector('#records-list');
  const excludedWasOpen=container.querySelector('#records-excluded-history')?.open ?? false;
  // Mark older "not run" rows whose instance later gained a real run, so a stale batch
  // state cannot be mistaken for the current one. History is kept, only labelled.
  const identityRuns=new Map();
  for (const row of found) {
    if (row.taskStatusOnly) continue;
    const identity=[row.dataset,row.taskId ?? row.task,row.product,row.instance ?? row.batch].join('¦');
    if (!identityRuns.has(identity)) identityRuns.set(identity, []);
    identityRuns.get(identity).push(row);
  }
  for (const list of identityRuns.values()) {
    if (list.length<2) continue;
    const hasScored=list.some(row => ['通过','失败'].includes(primaryStatus(row)));
    list.forEach((row, index) => {
      if (primaryStatus(row)!=='未运行') return;
      if (hasScored) row.supersededScore=true;
      else if (list.slice(index+1).some(later => primaryStatus(later)!=='未运行')) row.superseded=true;
    });
  }
  const visibleProducts = product ? [product] : products;
  const grouped = new Map();
  for (const row of found) {
    const taskKey=row.taskId ?? `title:${row.task}`;
    const key = `${row.dataset}¦${taskKey}`;
    if (!grouped.has(key)) grouped.set(key, {dataset:row.dataset,taskId:row.taskId,title:row.task,taskExcluded:rowTaskExplicitlyExcluded(row),rows:[]});
    const group=grouped.get(key);
    group.taskExcluded ||= rowTaskExplicitlyExcluded(row);
    group.rows.push(row);
  }
  // A record without a task id still belongs to the same titled task; merge instead of
  // rendering a second group with the same title.
  for (const [key, group] of [...grouped]) {
    if (group.taskId) continue;
    const twin=[...grouped.entries()].find(([otherKey, other]) => otherKey!==key && other.taskId && other.dataset===group.dataset && other.title===group.title);
    if (!twin) continue;
    twin[1].rows.push(...group.rows);
    grouped.delete(key);
  }
  const renderGroup=group => {
    const taskRows=group.rows;
    const displayTitles={'283-7':'283-7 · 矩阵展开（多产品候选）','565-19':'565-19 · John 所在组处理（本地改编候选）'};
    const title=group.taskId ? displayTitles[group.taskId] ?? data.tasks.find(item=>item.id===group.taskId)?.title ?? group.title : group.title;
    const taskRecord=taskRecordForRow({taskId:group.taskId});
    const exclusionReason=group.taskExcluded
      ? taskRecord?.exclusionReason ?? taskRecord?.selectionNote ?? taskRows.find(row=>row.taskExclusionNote)?.taskExclusionNote ?? ''
      : '';
    const rankingNote=taskRecord?.rankingNote ?? '';
    const scoreSets=Array.isArray(taskRecord?.scoreSets) ? taskRecord.scoreSets : [];
    if (taskRecord?.comparisonDisposition==='not_ranked') taskRows.forEach(row=>{ row.rankingExcluded=true; });
    if (taskRecord?.excludedCellText) taskRows.forEach(row=>{ row.excludedCellText=taskRecord.excludedCellText; });
    const rankingNotice=rankingNote
      ? `<div class="record-task-ranking"><p><b>当前版本不进入能力排名</b> · 仅保留可追溯口径</p><p>${escapeRecord(rankingNote)}</p>${scoreSets.length ? `<div class="matrix-scroll"><table class="ranking-scores"><thead><tr><th>口径</th><th>结果</th><th>说明</th></tr></thead><tbody>${scoreSets.map(set=>`<tr><td>${escapeRecord(set.label)}</td><td>${escapeRecord(set.value)}</td><td>${escapeRecord(set.detail)}</td></tr>`).join('')}</tbody></table></div>` : ''}</div>`
      : '';
    const hasLinkedRun=taskRows.some(row=>!row.taskStatusOnly);
    // Tasks with no linked run at all have nothing to compare per product; render one
    // task-level status block instead of a five-column table of identical placeholders.
    const taskBody=hasLinkedRun
      ? renderTaskMatrix(taskRows, visibleProducts)
      : `<div class="record-task-pending"><p><b>五款 Harness 均无关联运行记录</b> · ${escapeRecord(taskRows[0]?.state ?? '题目准备状态')}</p>
        <p>${escapeRecord(taskRows[0]?.reason ?? '题目准备状态未记录。')}</p>
        <div class="record-links">${linksForRecord(taskRows[0]?.links ?? [], taskRows[0]?.impairedEvidence) || '题目准备来源未记录'}</div></div>`;
    return `<article class="record-group"><header class="record-group-heading"><div><span class="eyebrow">${escapeRecord(group.dataset)}</span><h3>${escapeRecord(title)}</h3>${group.taskExcluded ? '<span class="matrix-kind">已排除 · 历史记录仅作参考</span>' : ''}</div><span class="matrix-run-count">${taskRows.length} 条</span></header>${exclusionReason ? `<p class="record-exclusion-reason"><b>题目处置说明：</b>${escapeRecord(exclusionReason)}</p>` : ''}${rankingNotice}${taskBody}</article>`;
  };
  const orderedGroups=[...grouped.values()];
  const normalGroups=orderedGroups.filter(group=>!group.taskExcluded);
  const excludedGroups=orderedGroups.filter(group=>group.taskExcluded);
  const exclusionNotice=excludedGroups.length
    ? `<details id="records-excluded-history" class="records-excluded-history"${excludedWasOpen?' open':''}><summary>已排除题目 · ${excludedGroups.length} 项 · 展开查看历史记录与原因</summary><div class="records-excluded-groups">${excludedGroups.map(renderGroup).join('')}</div></details>`
    : '';
  container.innerHTML=`${normalGroups.map(renderGroup).join('')}${exclusionNotice}` || '<p class="empty">没有匹配的记录。</p>';
  const statusCounts=mainStatuses.map(status => `${status} ${found.filter(row => !row.taskStatusOnly && primaryStatus(row)===status).length}`).join(' · ');
  document.querySelector('#records-count').textContent=`${found.length} 条记录 · ${statusCounts} · 按题目横向比较产品；展开单元格查看归因与证据${excludedGroups.length ? ` · ${excludedGroups.length} 个已排除题组折叠` : ''}`;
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
        applyWorker2RecalcRows();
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
      if(rows.some(candidate=>candidate.dataset==='SpreadsheetBench'&&candidate.taskId===item.task&&candidate.product==='DSH'&&candidate.instance===instance&&candidate.runid===item.run_id))continue;
      rows.push({
        dataset:'SpreadsheetBench',task:task.title,taskId:item.task,product:'DSH',instance,
        rawScore:scoreMatches?status:undefined,reportScore:'unknown',pilot:true,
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

function addCrossHarnessSyntheticReviewRows() {
  const batch='runs/review/theagentcompany-crossharness-synthetic-pilot-20261213/';
  const runs=[
    {taskId:'sde-create-sqlite-database',id:'2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad',check:'盲审核对评分 JSON、固定评分器与输入/产物哈希，支持 12/12；SQLite 产物另有只读复算记录。'},
    {taskId:'ds-find-meeting-spreadsheet',id:'2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e',check:'盲审核对评分 JSON、固定评分器与输入/产物哈希，支持 2/2；目标工作簿哈希和链接符合冻结合同。'},
    {taskId:'admin-ask-for-meeting-feedback',id:'2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09',check:'盲审核对评分 JSON、固定评分器与输入/产物哈希，支持 4/4；XLSX XML、反馈及未回复空白符合合同。'},
  ];
  for (const item of runs) {
    const runPath=`runs/自动化/${item.id}/run.json`;
    const row=rows.find(candidate=>candidate.dataset==='TheAgentCompany'&&candidate.product==='DSH'&&candidate.links?.some(link=>link.path===runPath));
    if (!row) continue;
    row.reason=`${row.reason ?? ''} 独立盲审：${item.check} run.json 汇总另称“无候选提交”，与逐例 run/产物/评分记录矛盾；保留此冲突待核，不改分数或有效性。`;
    row.links.push(
      {label:'DSH 独立盲审与汇总冲突说明',path:`${batch}dsh-independent-review-20261213.md`},
      {label:'候选批次结果汇总',path:`${batch}FINAL-RESULTS.md`},
    );
  }
}
addCrossHarnessSyntheticReviewRows();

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
    if (isBlocked) reasonParts.push('原件 docProps/custom.xml 使用未声明的 vt 前缀，比较器报 unbound prefix 无法解析；回传清单与评分 JSON 中的原件哈希一致，归因为产物格式异常，不是传输损坏。D1:E1 本地表头保留检查通过；这是本地补充检查，不是官方分。2026-12-15 主对话裁定：原件维持 blocked_delivery_defect、不记 0；规范化器生成的副本只作 normalized_copy_diagnostic = passed（副本 SHA-256 d158787d…，规范化器 SHA-256 fccefe6f…），仅诊断、不入正式分、不覆盖原件；批次合计仍为原件 2/3 通过 + 1 blocked，不得写成 3/3。');
    else if (localHeaderPath) reasonParts.push('D1:E1 本地表头保留检查通过；这是本地补充检查，不是官方分。');
    const evidence=[
      {label:'评分与异常归因汇总',path:summaryPath},
      {label:'逐例原始运行记录',path:runRecordPath},
      {label:'回传 SHA-256 清单',path:sumsPath},
      {label:'官方原件单例评分 JSON',path:scorePath},
      {label:'回传原件 XLSX',path:artifactPath},
      ...(localHeaderPath?[{label:'本地 D1:E1 表头检查（非官方分）',path:localHeaderPath}]:[]),
    ];
    const yuanbaoRunId=score?.run_id??`manual-handoff-yuanbao-session-${sessionByCase[caseKey]??'unknown'}`;
    const dynamicRow={
      dataset:'SpreadsheetBench',task:task.title,taskId:spec.taskId,product:'元宝专家模式',instance:spec.instance,
      pilot:true,batch:`元宝 pending-matrix 候选试跑 · 2026-12-11 · ${spec.instance}`,
      result:isBlocked?'原件官方比较器阻塞 · custom.xml 前缀异常':status==='passed'?'官方单例通过 · 候选试跑':`评分待核 · ${status}`,
      state:isBlocked?'原件产物格式阻塞 · 本地表头检查通过':status==='passed'?'官方单例通过 · 非正式任务分':'评分证据待核',
      outcomeKind:isBlocked?'artifact_blocked':status==='passed'?'official_pass':undefined,
      reason:reasonParts.join(' '),runid:yuanbaoRunId,
      time:observedTime[caseKey]??'UI 用时未记录',tokens:'未记录',
      model:'专家模式/Hy4 与运行状态“快速回答”冲突；实际运行模式未确认',
      boundary:'诚信未验证；不据此记 0 或宣称无污染。非正式候选单例；benchmark_score=null。',
      links:evidence,
    };
    const existingYuanbaoRow=rows.find(candidate=>candidate.dataset==='SpreadsheetBench'&&candidate.taskId===spec.taskId&&candidate.product==='元宝专家模式'&&candidate.instance===spec.instance&&candidate.runid===yuanbaoRunId);
    if(existingYuanbaoRow){
      Object.assign(existingYuanbaoRow,dynamicRow);
      existingYuanbaoRow.links=[...new Map([...(existingYuanbaoRow.links??[]),...evidence].map(link=>[link.path,link])).values()];
    }else rows.push(dynamicRow);
    if (isBlocked) {
      const repairScorePath=`${scoreRoot}565-19/tc2/repair/repaired-copy-score.json`;
      const repairOutputPath=`${scoreRoot}565-19/tc2/repair/565-19_2_output-namespace-repair-copy.xlsx`;
      let repairScore=null;
      try { repairScore=await fetch(`../${repairScorePath}`,{cache:'no-store'}).then(readDashboardJson); } catch { /* keep repair copy status unknown */ }
      const repairPassed=repairScore?.status==='passed'&&repairScore?.scope==='single_test_case_result'&&repairScore?.benchmark_score===null;
      rows.push({
        dataset:'SpreadsheetBench',task:task.title,taskId:spec.taskId,product:'元宝专家模式',instance:spec.instance,
        pilot:true,batch:'元宝 tc2 修复副本比较 · 辅助结果（原件另行保留）',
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
    dataset:'TheAgentCompany',task:stockTask.title,taskId:stockTask.id,product:'元宝专家模式',instance:'stock-analysis',
    batch:'元宝候选运行 · 2026-12-11 · 已提交未完成',
    result:'已提交 · 当前状态未知 · 未评分',state:'未回收产物',outcomeKind:'submitted_unknown',
    reason:'2026-12-11 23:06:34 最后观察到处理中。次日未能确认界面状态，回收目录未见产物。先核对原会话。诚信未验证；UI 用时和 token 未记录。专家模式/Hy4 与运行状态“快速回答”存在冲突，实际模式未确认。',
    runid:'0SmdzW07yR3',time:'状态观察至 23:06:34；结束时间与 UI 用时未记录',tokens:'未记录',
    model:'专家模式/Hy4 与运行状态“快速回答”冲突；实际运行模式未确认',
    boundary:'候选运行状态待核，诚信未验证。',
    links:[
      {label:'次日会话核对',path:'runs/review/mac-yuanbao-stock-analysis-followup-20261212.md'},
      {label:'评分与异常状态汇总',path:summaryPath},
      {label:'逐例原始运行记录',path:runRecordPath},
      {label:'回传 SHA-256 清单（仅已存在文件）',path:sumsPath},
    ],
  });
  renderRecords();
}
loadYuanbaoPendingMatrixBatch();
