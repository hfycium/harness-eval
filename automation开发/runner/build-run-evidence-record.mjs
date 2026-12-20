import {createHash} from 'node:crypto';
import {mkdir,readFile,realpath,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const COLLECTOR_VERSION='1.5.0';
const SELF=fileURLToPath(import.meta.url);
const sha=b=>createHash('sha256').update(b).digest('hex');
const readJson=async p=>JSON.parse(await readFile(p,'utf8'));
const unknown=(source=null)=>({status:'unknown',value:null,source});
const within=(root,p)=>p===root||p.startsWith(root+path.sep);
const present=(v,source=null)=>v===undefined||v===null||v===''?unknown(source):{status:'observed',value:v,source};
const getInstance=task=>task.instance_id??task.test_case_index??(/(?:tc|case)[-_ ]?(\d+)$/i.exec(task.case_id??'')?.[1]??null);
async function summarizeEvents(root,refs){
  const sources=refs.filter(r=>r.status==='observed'&&r.path.toLowerCase().endsWith('.jsonl'));if(!sources.length)return {status:'unknown',events:[],usage:{status:'unknown',records:[],aggregation:'none'}};
  const events=[],usage=[],calls=[],results=[],finals=[];
  for(const ref of sources){const content=await readFile(path.join(root,ref.path),'utf8');for(const [i,line] of content.split(/\r?\n/).entries()){
    if(!line.trim())continue;let e;try{e=JSON.parse(line);}catch{events.push({line:i+1,status:'invalid_json'});continue;}
    const type=e.event_type??e.type??e.event??'unknown',callId=e.callId??e.call_id??e.item?.id??null;
    events.push({path:ref.path,line:i+1,type,call_id:callId,tool_name:e.tool_name??e.tool??e.name??e.item?.type??null,timestamp:e.timestamp??e.at??null,line_sha256:sha(Buffer.from(line))});
    if(type==='tool_call'||type==='function_call'||(type==='item.started'&&e.item?.type==='command_execution'))calls.push({path:ref.path,line:i+1,id:e.callId??e.call_id??e.item?.id??null,name:e.tool_name??e.tool??e.name??e.item?.type??null});
    if(type==='tool_result'||type==='function_call_result'||(type==='item.completed'&&e.item?.type==='command_execution'))results.push({path:ref.path,line:i+1,id:e.callId??e.call_id??e.item?.id??null,name:e.tool_name??e.tool??e.name??e.item?.type??null});
    if(e.role==='assistant'&&Array.isArray(e.tool_calls))for(const c of e.tool_calls)calls.push({path:ref.path,line:i+1,id:c.id??null,name:c.function?.name??null});
    if(e.role==='tool'&&e.tool_call_id)results.push({path:ref.path,line:i+1,id:e.tool_call_id,name:e.name??null});
    if((type==='final'||type==='final_response'||(type==='item.completed'&&e.item?.type==='agent_message')||(type==='message'&&e.role==='assistant')||(e.role==='assistant'&&typeof e.content==='string'&&!e.tool_calls)))finals.push({path:ref.path,line:i+1,event_type:type,line_sha256:sha(Buffer.from(line))});
    if(e.usage)usage.push({line:i+1,phase:e.phase??null,turn:e.turn??null,step:e.step??null,request_id:e.requestId??e.request_id??null,message_id:e.messageId??e.message_id??null,values:e.usage,reported_scope:e.usage_scope??'unknown',source:{path:ref.path,line:i+1,sha256:sha(Buffer.from(line))}});
  }}
  const dshStepUsage=usage.length>0&&usage.every(x=>Number.isInteger(x.step));
  const seen=new Set(),duplicateCallIds=[];for(const e of events){if(!e.call_id)continue;if(seen.has(e.call_id))duplicateCallIds.push(e.call_id);else seen.add(e.call_id);}
  const callMap=new Map(),pairs=[],unpairedCalls=[],orphanResults=[];
  for(const c of calls){if(!c.id||callMap.has(c.id)){unpairedCalls.push({path:c.path,line:c.line,id:c.id,reason:c.id?'duplicate_call_id':'missing_call_id'});continue;}callMap.set(c.id,c);}
  const paired=new Set();for(const r of results){const c=callMap.get(r.id);if(!r.id||!c||paired.has(r.id)){orphanResults.push({path:r.path,line:r.line,id:r.id,reason:!r.id?'missing_result_id':!c?'unmatched_result':'duplicate_result'});continue;}paired.add(r.id);pairs.push({call_id:r.id,tool_name:c.name??r.name,call_path:c.path,call_line:c.line,result_path:r.path,result_line:r.line});}
  for(const c of calls)if(c.id&&callMap.get(c.id)===c&&!paired.has(c.id))unpairedCalls.push({line:c.line,id:c.id,reason:'missing_result'});
  let monotonic={totalTokens:null,cacheReadTokens:null};
  if(dshStepUsage){for(const key of Object.keys(monotonic)){const vals=usage.map(x=>x.values?.[key]).filter(Number.isFinite);monotonic[key]=vals.length>1?vals.every((v,i)=>i===0||v>=vals[i-1]):null;}}
  return {status:'observed',events,final_responses:finals,duplicate_call_ids:[...new Set(duplicateCallIds)],tool_pairing:{pairs,unpaired_calls:unpairedCalls,orphan_results:orphanResults},usage:{status:usage.length?'observed':'unknown',records:usage,aggregation:'none',dsh_sequence_observation:dshStepUsage?{records:usage.length,monotonic}:null}};
}
async function summarizeYuanbao(root,refs){
  const ref=refs.find(r=>r.path==='yuanbao-web-events.json'&&r.status==='observed');if(!ref)return [];
  const source=JSON.parse(await readFile(path.join(root,ref.path),'utf8'));
  return (source.observations??[]).map((o,i)=>({path:ref.path,index:i+1,event:o.event??'unknown',status:o.status??'unknown',timestamp:o.timestamp??null,source:o.source??null,detail_keys:Object.keys(o).filter(k=>!['event','status','timestamp','source'].includes(k))}));
}
async function summarizeWorkbuddy(root,refs){
  const ref=refs.find(r=>r.path.endsWith('client-trace/manifest.json')&&r.status==='observed');if(!ref)return null;
  const m=await readJson(path.join(root,ref.path));return {capture_status:m.capture_status??'unknown',source_capture_completeness:m.source_capture_completeness??'unknown',source_session_id:m.source_session_id??null,tool_calls:m.tool_calls??null,paired_tool_results:m.paired_tool_results??null,unpaired_tool_calls:m.unpaired_tool_calls??null,raw_session_copied:m.raw_session_copied??null,manifest_ref:ref.path,manifest_sha256:ref.sha256,missing:m.missing??[]};
}

export async function buildRecord({runDir,outputDir,scoreFile=null,sessionCandidates=[]}){
  const root=await realpath(runDir),out=path.resolve(outputDir),parent=await realpath(path.dirname(out)),target=path.join(parent,path.basename(out));
  if(within(root,target)||within(target,root))throw Error('output must be separate from source run');
  const [runBytes,traceBytes,caseBytes]=await Promise.all(['run.json','trace.json','case.json'].map(f=>readFile(path.join(root,f))));
  const run=JSON.parse(runBytes),trace=JSON.parse(traceBytes),task=JSON.parse(caseBytes),caseHash=sha(caseBytes);
  if(!run.run_id||run.run_id!==trace.run_id||run.task?.case_id!==task.case_id||trace.task?.case_id!==task.case_id||run.task?.case_sha256!==caseHash||trace.task?.case_sha256!==caseHash)throw Error('run identity or actual case.json SHA-256 mismatch');
  const instanceId=getInstance(task),product=run.product?.product_id??null;
  const expected=new Map((run.evidence??[]).filter(e=>e.path&&e.sha256).map(e=>[e.path,e.sha256]));
  for(const a of run.artifacts??[])if(a.evidence_path&&a.sha256)expected.set(a.evidence_path,a.sha256);
  for(const input of run.task?.inputs??[])if(input.path&&input.sha256)expected.set(input.path,input.sha256);
  if(run.submission?.actual_prompt_ref&&run.task?.prompt_sha256)expected.set(run.submission.actual_prompt_ref,run.task.prompt_sha256);
  const refs=[];
  const paths=['run.json','trace.json','case.json','events.jsonl',...(run.task?.inputs??[]).map(i=>i.path),...(run.submission?.actual_prompt_ref?[run.submission.actual_prompt_ref]:[]),...(run.evidence??[]).map(e=>e.path),...(run.artifacts??[]).map(a=>a.evidence_path).filter(Boolean)];
  for(const f of [...new Set(paths)]){
    const p=path.resolve(root,f);if(!within(root,p)){refs.push({path:f,status:'blocked',sha256:null,declared_sha256:expected.get(f)??null});continue;}
    try{const real=await realpath(p);if(!within(root,real))throw Error('outside');const actual=sha(await readFile(real)),declared=expected.get(f)??null;refs.push({path:f,status:declared&&declared!==actual?'hash_mismatch':'observed',sha256:actual,declared_sha256:declared});}catch{refs.push({path:f,status:'missing',sha256:null,declared_sha256:expected.get(f)??null});}
  }
  const eventSummary=await summarizeEvents(root,refs);
  const uiObservations=product==='yuanbao-web'?await summarizeYuanbao(root,refs):[];
  const workbuddyCapture=product==='workbuddy'?await summarizeWorkbuddy(root,refs):null;
  const outputArtifact=(run.artifacts??[]).find(a=>a.evidence_path),outputRef=refs.find(r=>r.path===outputArtifact?.evidence_path);
  let scoring={status:'unknown',reason:'no score file supplied'};
  if(scoreFile){
    const scorePath=await realpath(scoreFile),scoreBytes=await readFile(scorePath),raw=JSON.parse(scoreBytes),checks={run_id:raw.run_id===run.run_id,case_id:raw.case_id===task.case_id,instance_id:instanceId!==null&&String(raw.test_case_index??raw.instance_id??'')===String(instanceId),output_sha256:!!outputArtifact?.sha256&&raw.output?.sha256===outputArtifact.sha256&&outputRef?.status==='observed'};
    const evaluator=raw.evaluator??{};const evaluatorVersion=evaluator.revision??raw.evaluator_revision??raw.evaluator_version??null;
    const trustworthy=Object.values(checks).every(Boolean)&&['passed','failed','blocked'].includes(raw.status);
    scoring={status:raw.status??'unknown',trusted:trustworthy,score_file:{path:scorePath,sha256:sha(scoreBytes)},raw_score:raw.raw_score??raw.score??raw.benchmark_score??null,report_score:raw.report_score??raw.task_score??null,local_checks:raw.local_checks??raw.local_check??raw.checks??null,reason:raw.reason??null,identity_checks:checks,output:{path:raw.output?.path??raw.answer?.path??null,sha256:raw.output?.sha256??raw.answer?.sha256??null,run_artifact_sha256:outputArtifact?.sha256??null,artifact_evidence_status:outputRef?.status??'unknown'},evaluator:{version:evaluatorVersion,sha256:evaluator.sha256??raw.evaluator_sha256??null},mismatch_reasons:Object.entries(checks).filter(([,ok])=>!ok).map(([k])=>k)};
  }
  const requested=run.model_condition?.requested_model??run.product?.model??null;
  const requestedEffort=run.model_condition?.requested_reasoning_effort??run.model_condition?.reasoning_effort??run.product?.reasoning_effort??null;
  const actualModel=run.model_condition?.actual_model??run.execution?.actual_model??trace.model_condition?.actual_model??null;
  const record={
    schema_version:'1.0.0',collector:{name:'build-run-evidence-record',version:COLLECTOR_VERSION,code_sha256:sha(await readFile(SELF)),generated_at:new Date().toISOString()},
    identity:{case_id:task.case_id,instance_id:instanceId,run_id:run.run_id,scope:run.scope??run.run_scope??task.scope??'unknown',product_id:product,session_id:sessionCandidates.length>1?{status:'ambiguous',value:null,candidates:sessionCandidates.length}:present(run.session_id,'run.json')},
    task:{case_sha256:caseHash,declared_case_sha256:run.task.case_sha256,inputs:(run.task?.inputs??[]).map(i=>({...i,evidence_status:refs.find(r=>r.path===i.path)?.status??'unknown',actual_sha256:refs.find(r=>r.path===i.path)?.sha256??null})),actual_prompt:{...present(run.submission?.actual_prompt_ref,'run.json'),evidence_status:refs.find(r=>r.path===run.submission?.actual_prompt_ref)?.status??'unknown'},prompt_sha256:run.task?.prompt_sha256??null},
    product:{entry:present(run.product?.entry_id,'run.json'),version:present(run.product?.product_version,run.product?.version_evidence??null),requested_model:present(requested,run.model_condition?'run.json:model_condition':'run.json:product'),requested_reasoning_effort:present(requestedEffort,'run.json:model_condition'),actual_model:present(actualModel,run.model_condition?.actual_model?'run.json:model_condition':'unknown'),environment:run.environment??null,isolation:run.isolation??run.environment?.permissions??null},
    timing:{started:present(run.timing?.started_at,'run.json'),submitted:present(run.submission?.submitted_at,run.submission?.evidence_refs??null),ended:present(run.timing?.ended_at,'run.json'),recovered:present(run.artifact_collection?.completed_at,run.artifacts??null)},
    trace:{coverage:trace.coverage??trace.trace_coverage??workbuddyCapture?.capture_status??'unknown',events:refs.filter(r=>/events|stdout|stderr|session|trace/i.test(r.path)),parsed_event_index:eventSummary.events,ui_observations:uiObservations,workbuddy_capture:workbuddyCapture,parser_status:eventSummary.status,duplicate_call_ids:eventSummary.duplicate_call_ids??[],tool_pairing:eventSummary.tool_pairing??null,tool_calls:trace.tool_calls??null,tool_results:trace.tool_results??null,final_response:trace.final_response??eventSummary.final_responses??[],missing:trace.missing??run.missing??[]},
    usage:{records:eventSummary.usage.records,raw:trace.usage??run.usage??null,source:trace.usage_source??run.usage_source??(eventSummary.usage.records.length?'events.jsonl':'unknown'),scope:trace.usage_scope??run.usage_scope??'unknown',aggregation:'none',semantics_observation:eventSummary.usage.dsh_sequence_observation},
    artifacts:(run.artifacts??[]).map(a=>({path:a.path??null,evidence_path:a.evidence_path??null,declared_sha256:a.sha256??null,actual_sha256:refs.find(r=>r.path===a.evidence_path)?.sha256??null,status:refs.find(r=>r.path===a.evidence_path)?.status??a.collection_status??'unknown'})),
    scoring,verification:run.verification??null,exceptions:run.execution?.error??null,operator_actions:run.operator_actions??[],unknowns:[...(run.missing??[]),...(trace.missing??[])],evidence_files:refs
  };
  await mkdir(target);await writeFile(path.join(target,'run-evidence-record.json'),JSON.stringify(record,null,2)+'\n',{flag:'wx'});return record;
}

async function main(){const a=process.argv.slice(2),get=k=>{const i=a.indexOf(k);return i<0?null:a[i+1]};if(!get('--run-dir')||!get('--output-dir'))throw Error('Usage: node build-run-evidence-record.mjs --run-dir <run> --output-dir <new-dir> [--score <score.json>]');const r=await buildRecord({runDir:get('--run-dir'),outputDir:get('--output-dir'),scoreFile:get('--score')});console.log(JSON.stringify({run_id:r.identity.run_id,output_dir:path.resolve(get('--output-dir')),score_status:r.scoring.status,score_trusted:r.scoring.trusted??false}));}
if(process.argv[1]&&path.resolve(process.argv[1])===SELF)main().catch(e=>{console.error(e.message);process.exitCode=1;});
