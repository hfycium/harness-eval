import {createHash} from 'node:crypto';
import {mkdir,readFile,readdir,realpath,stat,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function digestStatus(bytes, declared) {
  const actual=hash(bytes);
  if(!declared) return {actual_sha256:actual,normalized_sha256:null,status:'hash_unrecorded'};
  if(actual===declared) return {actual_sha256:actual,normalized_sha256:null,status:'verified'};
  const decoded=bytes.toString('utf8'),roundTrip=Buffer.from(decoded,'utf8');
  if(roundTrip.equals(bytes)) {
    const lf=Buffer.from(decoded.replace(/\r\n/g,'\n'),'utf8'),normalized=hash(lf);
    if(normalized===declared) return {actual_sha256:actual,normalized_sha256:normalized,status:'line_ending_only_mismatch'};
  }
  return {actual_sha256:actual,normalized_sha256:null,status:'hash_mismatch'};
}
const json = async file => JSON.parse(await readFile(file, 'utf8'));
const exists = async file => { try { await stat(file); return true; } catch { return false; } };
const rel = (root, file) => path.relative(root, file).split(path.sep).join('/');
const text = value => typeof value === 'string' && value ? value : null;
const within = (root,file) => file===root || file.startsWith(root+path.sep);

async function walk(dir) {
  const out=[];
  for (const entry of await readdir(dir,{withFileTypes:true})) {
    const file=path.join(dir,entry.name);
    if(entry.isDirectory()&&!entry.isSymbolicLink()) out.push(...await walk(file));
    else if(entry.isFile()&&!entry.isSymbolicLink()) out.push(file);
  }
  return out;
}

async function readJsonl(file) {
  if(!await exists(file)) return [];
  const lines=(await readFile(file,'utf8')).split(/\r?\n/).filter(x=>x.trim());
  return lines.map((line,index)=>({line:index+1,value:JSON.parse(line)}));
}

function classifyEvidence(product, refs, trace, runDir) {
  const localNames=new Set(refs.map(x=>path.basename(x.path??'')));
  const hasClaim=Array.isArray(trace.observations) && trace.observations.some(x=>x.event==='claim');
  const hasSubmit=Array.isArray(trace.observations) && trace.observations.some(x=>x.event==='result' && ['submitted','completed'].includes(x.status));
  const connector=refs.some(x=>['runner_queue_adapter','mcp_connector_server'].includes(x.source));
  const browser=refs.some(x=>/browser|playwright|session/i.test(`${x.kind??''} ${x.path??''} ${x.source??''}`));
  const hasCli=localNames.has('stdout.log') || localNames.has('stderr.log');
  const handoff=hasClaim&&hasSubmit?'captured':(connector?'partial':'unknown');
  const execution=awaitableExecution(trace,localNames);
  let visible='unknown';
  if(['workbuddy','doubao-work'].includes(product)) visible=browser?'partial':'not_available';
  else if(product==='yuanbao-web') visible=browser?'partial':'not_available';
  else if(['codex','dsh'].includes(product)) visible=hasCli?'partial':'not_available';
  return {task_handoff:handoff,harness_execution:execution,agent_visible_process:visible,engine_recalculation:'unknown'};
}

function awaitableExecution(trace,names) {
  if(names.has('events.jsonl') && trace.execution) return 'captured';
  if(names.has('stdout.log') || names.has('stderr.log')) return 'partial';
  return trace.execution?'partial':'unknown';
}

async function indexOne(runDir, repoRoot, scoresByRun) {
  const runFile=path.join(runDir,'run.json'), traceFile=path.join(runDir,'trace.json'), caseFile=path.join(runDir,'case.json');
  const run=await exists(runFile)?await json(runFile):{};
  const trace=await exists(traceFile)?await json(traceFile):{};
  const caseRecord=await exists(caseFile)?await json(caseFile):{};
  const adapterFile=path.join(runDir,'adapter-config.snapshot.json');
  const adapter=await exists(adapterFile)?await json(adapterFile):{};
  const eventRows=await readJsonl(path.join(runDir,'events.jsonl'));
  const createdEvent=eventRows.find(x=>x.value.event==='run_created'&&x.value.details?.run_id);
  const runId=run.run_id??trace.run_id??createdEvent?.value.details.run_id??null;
  const task=run.task??trace.task??caseRecord;
  const caseId=text(task.case_id)??'';
  if(!caseId.toLowerCase().startsWith('spreadsheetbench')) return null;
  const product=run.product?.product_id??trace.product?.product_id??adapter.product_id??null;
  const sources=[], runRoot=await realpath(runDir);
  for(const item of (run.evidence??trace.evidence??[])) {
    const ref={kind:item.kind??null,source:item.source??null,path:item.path??null,declared_sha256:item.sha256??null,status:'unknown'};
    if(item.path) {
      const candidate=path.resolve(runDir,item.path);
      if(within(runRoot,candidate)) {
        try {
          const resolved=await realpath(candidate);
          if(!within(runRoot,resolved)) throw Error('outside archive');
          Object.assign(ref,digestStatus(await readFile(resolved),item.sha256));
        } catch { ref.status='unavailable_or_outside_archive'; }
      } else ref.status='external_or_outside_run';
    }
    sources.push(ref);
  }
  for(const file of await walk(runDir)) {
    const fileName=rel(runDir,file);
    if(fileName==='run.json'||fileName==='trace.json'||sources.some(x=>x.path===fileName))continue;
    sources.push({kind:fileName.startsWith('ui-evidence/')?'browser_observation':fileName==='case.json'?'case_record':fileName==='adapter-config.snapshot.json'?'adapter_config':'local_log',source:'run_archive',path:fileName,actual_sha256:hash(await readFile(file)),status:'observed'});
  }
  const localNames=new Set(sources.map(x=>path.basename(x.path??'')));
  for(const name of ['run.json','trace.json','case.json','prompt.md','events.jsonl','stdout.log','stderr.log']) {
    const file=path.join(runDir,name);
    if(await exists(file) && !sources.some(x=>x.path===name)) sources.push({kind:name==='run.json'?'run_record':name==='trace.json'?'trace_record':'local_log',source:'runner_archive',path:name,actual_sha256:hash(await readFile(file)),status:'observed'});
    if(await exists(file)) localNames.add(name);
  }
  const identity=run.run_id&&trace.run_id?(run.run_id===trace.run_id?'matched':'mismatch'):(runId&&createdEvent?'event_linked_no_run_or_trace':'incomplete');
  const declaredInputs=task.inputs??(caseRecord.input_destination?[{path:caseRecord.input_destination,sha256:caseRecord.source_input_sha256}]:[]);
  const input=declaredInputs.map(item=>{
    return {path:item.path??null,declared_sha256:item.sha256??null,actual_sha256:null,status:'not_archived'};
  });
  const declaredArtifacts=trace.artifacts??(caseRecord.expected_artifacts??[]).map(p=>({path:p,evidence_path:`artifacts/${p}`,sha256:null}));
  const artifacts=declaredArtifacts.map(item=>{
    const relPath=item.evidence_path??item.path;
    const file=path.resolve(runDir,relPath??'');
    return {path:item.path??null,evidence_path:relPath??null,declared_sha256:item.sha256??null,actual_sha256:null,status:'not_archived'};
  });
  for(const item of [...input,...artifacts]) {
    const p=item.path&&item.evidence_path?item.evidence_path:item.path;
    if(!p) continue;
    const file=path.resolve(runDir,p);
    if(!within(runRoot,file)) { item.status='outside_run'; continue; }
    try {
      const resolved=await realpath(file);
      if(!within(runRoot,resolved)) throw Error('outside archive');
      Object.assign(item,digestStatus(await readFile(resolved),item.declared_sha256));
    } catch { item.status='not_archived_or_outside_run'; }
  }
  const inputHashes=new Set(input.map(x=>x.actual_sha256??x.declared_sha256).filter(Boolean));
  for(const artifact of artifacts) artifact.matches_input=Boolean(artifact.actual_sha256&&inputHashes.has(artifact.actual_sha256));
  const scores=(scoresByRun.get(runId)??[]).map(score=>{
    const scoredOutput=score.data.output??{};
    const matchingArtifact=artifacts.find(a=>a.actual_sha256&&a.actual_sha256===scoredOutput.sha256);
    const declaredOnly=artifacts.find(a=>!a.actual_sha256&&a.declared_sha256&&a.declared_sha256===scoredOutput.sha256);
    return {record_path:rel(repoRoot,score.file),record_sha256:score.sha256,status:score.data.status??'unknown',reason:score.data.reason??null,scope:score.data.scope??null,evaluator_revision:score.data.evaluator?.revision??null,evaluator_sha256:score.data.evaluator?.sha256??null,output_sha256:scoredOutput.sha256??null,output_path:scoredOutput.path??null,artifact_match:matchingArtifact?'actual_hash_verified':declaredOnly?'declared_hash_only':'unmatched_or_missing'};
  });
  const coverage=classifyEvidence(product,sources,trace,runDir);
  coverage.official_scoring=scores.some(s=>s.artifact_match==='actual_hash_verified'&&['passed','failed'].includes(s.status))?'captured':'not_checked';
  const missing=(run.missing??[]).map(x=>({field:x.field??null,reason:x.reason??null,detail:x.detail??null}));
  const closeEvent=eventRows.findLast?.(x=>x.value.event==='session_closed');
  const error=trace.execution?.error??trace.execution?.reason??null;
  const executionStatus=trace.execution?.status??trace.execution_status??closeEvent?.value.details?.execution_status??(eventRows.length?'incomplete_record':'unknown');
  return {
    run_id:runId,run_id_source:run.run_id?'run.json':trace.run_id?'trace.json':createdEvent?'events.jsonl':'unknown',case_id:caseId,task_id:task.task_id??caseRecord.dataset_task_id??(caseId.replace(/^spreadsheetbench-/i,'').replace(/-tc\d+.*$/i,'')||null),product_id:product,entry_id:run.product?.entry_id??trace.product?.entry_id??adapter.entry_id??null,
    product_version:run.product?.product_version??trace.product?.product_version??'unknown',requested_model:trace.model_condition?.requested_model??trace.model_condition?.model??run.product?.model??adapter.requested_model_label??'unknown',
    actual_model:run.product?.model_evidence??trace.product?.model_evidence??adapter.effective_model??'unknown',environment:run.environment?.os??trace.environment?.os??'unknown',execution_status:executionStatus,execution_error:error,
    run_trace_identity:identity,input,artifacts,scores,coverage,missing,sources,source_run_path:rel(repoRoot,runDir)
  };
}

function csvCell(value){const s=String(value??'');return `"${s.replaceAll('"','""')}"`;}
function markdown(rows,comparisonSummary){
  const heads=['Run ID','Task / case','Product','执行状态','官方逐例评分','产物哈希关联','产物与输入相同','可见过程','引擎重算'];
  const sourceRefs=rows.flatMap(r=>r.sources??[]),eolOnly=sourceRefs.filter(x=>x.status==='line_ending_only_mismatch').length,hashMismatch=sourceRefs.filter(x=>x.status==='hash_mismatch').length;
  const lines=[`# SpreadsheetBench 运行证据清单`,``,`生成时间：${new Date().toISOString()}`,``,`共 ${rows.length} 条运行记录。评分来自与 run_id 精确关联的逐例 score-raw.json；“unknown”表示归档没有足够证据，不表示失败。`,``,`来源文件哈希复核：${eolOnly} 项只存在 CRLF→LF 换行差异；${hashMismatch} 项存在无法由换行解释的摘要差异。`,``,`| ${heads.join(' | ')} |`,`| ${heads.map(()=>':--').join(' | ')} |`];
  for(const r of rows) {
    const scores=r.scores.length?r.scores.map(s=>`${s.status}(${s.artifact_match})`).join('<br>'):'not scored';
    lines.push(`| ${r.run_id??'unknown'} | ${r.task_id??''} / ${r.case_id} | ${r.product_id??'unknown'} | ${r.execution_status} | ${scores} | ${r.artifacts.map(a=>a.status).join(', ')||'none'} | ${r.artifacts.map(a=>a.matches_input?'yes':'no/unknown').join(', ')||'none'} | ${r.coverage.agent_visible_process} | ${r.coverage.engine_recalculation} |`);
  }
  lines.push('',`## 覆盖说明`,``,`- Connector 的领取/提交回执只算任务交接证据。`,`- Codex/DSH 本地进程日志只证明被记录的 Runner/CLI 输出，不证明产品内部轨迹完整。`,`- WorkBuddy/豆包工作的 Connector 记录不包含桌面内部操作。`,`- 当前采集器未独立观察到电子表格软件重算，故重算均标记 unknown。`,`- 官方评分与可见过程分开；评分失败是产物比较结果，不自动等于 Harness 接入失败。`,``,`## 52292 / 99-24 结果有效性审计`,``,`| 题目 | 官方比较观察 | 有效性/区分力 | 能否做能力排名 |`,`|:--|:--|:--|:--|`,`| 52292 | ${comparisonSummary['52292'].recomputed_score_records??'未知'} 条逐例记录重算通过 | unknown_exposure：未观察到答案读取，但共享环境可访问答案 | 否，隔离未证实 |`,`| 99-24 | tc1 输入/答案差 0 格；tc2 差 1 格；tc3 差 3 格 | Codex/DSH 答案暴露结果剔除；tc1 不具区分力 | 否 |`,``,`历史逐例比较分仍保留；答案可见或无差异实例不作为 Harness 独立完成能力证据。详细记录见 runs/复核/spreadsheetbench-52292-99-24-audit-2026-12-05/99-24-validity.json。`,``);
  return lines.join('\n');
}

export async function build({runsDir,scoresDir,outputDir}) {
  const repoRoot=await realpath(path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..'));
  const runsRoot=await realpath(runsDir), scoreRoot=await realpath(scoresDir), output=path.resolve(outputDir);
  const scoreFiles=(await walk(scoreRoot)).filter(f=>path.basename(f)==='score-raw.json'),scoresByRun=new Map();
  for(const file of scoreFiles) try {const data=await json(file);if(!data.run_id)continue;const list=scoresByRun.get(data.run_id)??[];list.push({file,data,sha256:hash(await readFile(file))});scoresByRun.set(data.run_id,list);}catch{}
  const allFiles=await walk(runsRoot),candidateDirs=new Set(allFiles.filter(f=>['run.json','case.json'].includes(path.basename(f))).map(path.dirname)),rows=[];
  for(const dir of candidateDirs) try {const row=await indexOne(dir,repoRoot,scoresByRun);if(row)rows.push(row);}catch(error){rows.push({run_id:null,case_id:path.basename(dir),product_id:null,coverage:{agent_visible_process:'unknown',engine_recalculation:'unknown',task_handoff:'unknown',harness_execution:'unknown',official_scoring:'unknown'},index_error:error.message,source_run_path:rel(repoRoot,dir),scores:[],artifacts:[],sources:[],missing:[],input:[],run_id_uniqueness:'unknown',score_link_status:'unknown',run_trace_identity:'unknown'});}
  rows.sort((a,b)=>String(a.run_id).localeCompare(String(b.run_id)));
  const counts=new Map();for(const r of rows)counts.set(r.run_id,(counts.get(r.run_id)??0)+1);
  for(const r of rows) {
    if(r.run_id&&counts.get(r.run_id)>1) { r.run_id_uniqueness='duplicate'; r.score_link_status='ambiguous_run_id'; r.scores=[]; }
    else { r.run_id_uniqueness=r.run_id?'unique':'missing'; r.score_link_status=r.scores.length?'unique_run_id_and_score':'no_score_for_run'; }
  }
  await mkdir(output,{recursive:true});
  const validityFile=path.join(repoRoot,'runs','复核','spreadsheetbench-52292-99-24-audit-2026-12-05','99-24-validity.json');
  const validityAudit=await exists(validityFile)?await json(validityFile):null;
  const auditFile=path.join(path.dirname(validityFile),'audit.json');
  const scoreAudit=await exists(auditFile)?await json(auditFile):null;
  const comparisonSummary={
    '52292':{official_comparator_revision:'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2',recomputed_score_records:scoreAudit?.scores_52292?.length??null,all_recomputed_records_pass:scoreAudit?.scores_52292?.every(x=>x.recomputed_official_pass===true)??null,validity_status:'unknown_exposure',validity_note:'No answer reads observed in inspected logs; answer files remained readable in the shared environment. This does not prove isolation.'},
    '99-24':{official_comparator_revision:'e2758ac01c6c52efc746bf0d53b2fd01dbc42dd2',scored_input_answer_cell_differences:{tc1:0,tc2:1,tc3:3},task_discriminative_power:'weak',raw_comparator_outcomes:validityAudit?.by_harness??null,capability_ranking:'not_supported',validity_note:'Answer-exposed runs are excluded; tc1 is non-discriminative because its scored input equals the answer.'}
  };
  const payload={schema_version:'1.2',generated_at:new Date().toISOString(),source_roots:{runs:rel(repoRoot,runsRoot),scores:rel(repoRoot,scoreRoot)},record_count:rows.length,comparison_summary:comparisonSummary,validity_audit:validityAudit?{source:rel(repoRoot,validityFile),data:validityAudit}:null,records:rows};
  await writeFile(path.join(output,'evidence-index.json'),JSON.stringify(payload,null,2)+'\n',{flag:'w'});
  const columns=['run_id','run_id_uniqueness','score_link_status','case_id','task_id','product_id','execution_status','official_scores','run_trace_identity','input_integrity','artifact_integrity','artifact_matches_input','task_handoff','harness_execution','agent_visible_process','official_scoring','engine_recalculation','requested_model','actual_model','product_version','entry_id','missing_fields','execution_error','source_run_path'];
  const lines=[columns.map(csvCell).join(',')];
  for(const r of rows) lines.push([r.run_id,r.run_id_uniqueness,r.score_link_status,r.case_id,r.task_id,r.product_id,r.execution_status,r.scores.map(s=>`${s.status}:${s.artifact_match}`).join(';'),r.run_trace_identity,r.input.map(x=>x.status).join(';'),r.artifacts.map(x=>x.status).join(';'),r.artifacts.map(x=>x.matches_input).join(';'),r.coverage.task_handoff,r.coverage.harness_execution,r.coverage.agent_visible_process,r.coverage.official_scoring,r.coverage.engine_recalculation,r.requested_model,r.actual_model,r.product_version,r.entry_id,r.missing.map(x=>x.field).join(';'),r.execution_error,r.source_run_path].map(csvCell).join(','));
  await writeFile(path.join(output,'evidence-index.csv'),lines.join('\r\n')+'\r\n',{flag:'w'});
  await writeFile(path.join(output,'README.md'),markdown(rows,comparisonSummary),{flag:'w'});
  return {record_count:rows.length,output_dir:output,run_id_duplicates:[...counts].filter(([,n])=>n>1).map(([id])=>id)};
}

async function main(){const a=process.argv.slice(2),get=n=>{const i=a.indexOf(n);return i<0?null:a[i+1]};if(!get('--runs-dir')||!get('--scores-dir')||!get('--output-dir'))throw Error('Usage: node build-spreadsheetbench-evidence-report.mjs --runs-dir <runs/automation> --scores-dir <runs/review> --output-dir <new-dir>');console.log(JSON.stringify(await build({runsDir:get('--runs-dir'),scoresDir:get('--scores-dir'),outputDir:get('--output-dir')}),null,2));}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{console.error(e.stack??e);process.exitCode=1;});
