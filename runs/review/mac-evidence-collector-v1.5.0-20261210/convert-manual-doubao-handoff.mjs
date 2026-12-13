import {createHash} from 'node:crypto';
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(here,'../../..');
const returned=path.join(repo,'runs/review/mac-doubao-candidate-batch-20261210');
const inputRoot=path.join(here,'normalized-input/doubao-work');
const readme=await readFile(path.join(returned,'run-record.md'),'utf8');
const sourceHash=createHash('sha256').update(readme).digest('hex');
const manifest=JSON.parse((await readFile(path.join(returned,'manifest.json'),'utf8')).replace(/^\uFEFF/,''));
const hashFile=async p=>createHash('sha256').update(await readFile(p)).digest('hex');
const rows=[];
for(const line of readme.split(/\r?\n/)){
  if(!/^\| (?:269-43|469-9|565-19) tc[1-3] \|/.test(line)) continue;
  const c=line.split('|').slice(1,-1).map(x=>x.trim());
  const identity=c[1], timeCell=c[3];
  const m=line.match(/^\| (\d+-\d+) tc([1-3]) \|/); if(!m) throw Error(`bad table row: ${line}`);
  const task=m[1], index=Number(m[2]);
  const session=identity.match(/`([^`]+)`/); if(!session) throw Error(`missing session id ${task} tc${index}`);
  const timing=timeCell.match(/(\d{2}:\d{2}:\d{2})\s*\/\s*(\d{2}:\d{2}:\d{2})[（(]([^）)]+)[）)]/); if(!timing) throw Error(`missing timing ${task} tc${index}`);
  const duration=timing[3].match(/(?:(\d+)分)?(?:(\d+)秒)/); if(!duration) throw Error(`bad duration ${timing[3]}`);
  const durationMs=((Number(duration[1]??0)*60)+Number(duration[2]))*1000;
  const outLink=line.match(/\(outputs\/([^)]*)\)/), sizeMatch=line.match(/([\d,]+) bytes/), hashMatch=line.match(/SHA-256 `([0-9a-f]{64})`/i);
  if(!outLink||!sizeMatch||!hashMatch) throw Error(`missing artifact metadata ${task} tc${index}`);
  const relOutput=`outputs/${outLink[1]}`, size=Number(sizeMatch[1].replaceAll(',','')), outputSha=hashMatch[1];
  const entry=manifest.cases.find(x=>x.task_id===task&&x.instance===`tc${index}`); if(!entry) throw Error(`manifest case missing ${task} tc${index}`);
  const promptMeta=entry.files.find(x=>x.path.endsWith('/prompt.md')),inputMeta=entry.files.find(x=>x.path.endsWith('/input.xlsx'));
  const srcCase=task==='565-19'
    ? path.join(repo,`runs/isolated/spreadsheetbench-cross-harness-unified-prep-20261209/cases/${task}/tc${index}/case.json`)
    : path.join(repo,`runs/isolated/spreadsheetbench-eight-task-codex-pilot-20261208/staging/cases/candidates/${task}/tc${index}/case.json`);
  const caseBytes=await readFile(srcCase),caseJson=JSON.parse(caseBytes),caseSha=createHash('sha256').update(caseBytes).digest('hex');
  if(caseJson.test_case_index!==index||caseJson.dataset_task_id!==task) throw Error(`case identity mismatch ${task} tc${index}`);
  const base=path.join(inputRoot,`handoff-doubao-session-${session[1]}`);
  const inputSource=path.join(returned,task,`tc${index}/input.xlsx`),promptSource=path.join(returned,task,`tc${index}/prompt.md`),outputSource=path.join(returned,relOutput);
  const actualInput=await hashFile(inputSource),actualPrompt=await hashFile(promptSource),actualOutput=await hashFile(outputSource);
  if(actualInput!==inputMeta.sha256||actualPrompt!==promptMeta.sha256||actualOutput!==outputSha|| (await (await import('node:fs/promises')).stat(outputSource)).size!==size) throw Error(`hash/size mismatch ${task} tc${index}`);
  await mkdir(path.join(base,'inputs'),{recursive:true}); await mkdir(path.join(base,'artifacts'),{recursive:true}); await mkdir(path.join(base,'evidence'),{recursive:true});
  await copyFile(srcCase,path.join(base,'case.json')); await copyFile(inputSource,path.join(base,'inputs/input.xlsx')); await copyFile(promptSource,path.join(base,'prompt.md')); await copyFile(outputSource,path.join(base,'artifacts/output.xlsx')); await writeFile(path.join(base,'evidence/handoff-run-record.md'),readme);
  const runId=`manual-handoff-doubao-session-${session[1]}`;
  const caseHash=await hashFile(path.join(base,'case.json'));
  const started=`2026-12-10T${timing[1]}+08:00`, ended=`2026-12-10T${timing[2]}+08:00`;
  const run={record_version:'manual-handoff-conversion/1',run_id:runId,run_id_origin:{kind:'derived_correlation_key',basis:'prefix + visible product session_id; this is not a product/Runner run_id'},source_run_id:null,scope:'candidate_exploration_manual_handoff',session_id:session[1],product:{product_id:'doubao-work',entry_id:'manual-desktop-handoff',visible_model_label:'DeepSeek V4.1 Flash（高）',actual_model:null,model_evidence:'visible UI label from sanitized handoff; server identity unknown'},task:{case_id:caseJson.case_id,case_sha256:caseHash,task_id:task,instance_id:index,inputs:[{path:'inputs/input.xlsx',size_bytes:(await (await import('node:fs/promises')).stat(inputSource)).size,sha256:actualInput}] ,prompt_sha256:actualPrompt},submission:{status:'reported_completed',submitted_at:started,actual_prompt_ref:'prompt.md',actual_inputs:[{path:'inputs/input.xlsx',sha256:actualInput},{path:'prompt.md',sha256:actualPrompt}],evidence_refs:['evidence/handoff-run-record.md']},execution:{status:'completed_as_reported_in_handoff',completion_evidence:{source:'sanitized_manual_handoff',product_ui_completion:true}},timing:{started_at:started,ended_at:ended,duration_ms:durationMs,source:'visible UI duration; end timestamp estimated from duration',ended_at_quality:'estimated'},artifacts:[{path:relOutput,evidence_path:'artifacts/output.xlsx',size_bytes:size,sha256:actualOutput,collection_status:'returned_to_evaluation_side'}],evidence:[{path:'evidence/handoff-run-record.md',sha256:sourceHash}],model_condition:{visible_ui_label:'DeepSeek V4.1 Flash（高）',actual_model:null},notes:['No native Runner run.json/trace.json or internal product trace was supplied.','run_id is a deterministic evaluation-side correlation key derived from the visible session ID, not an observed product run_id.']};
  const trace={run_id:runId,task:{case_id:caseJson.case_id,case_sha256:caseHash},coverage:'manual_handoff_visible_receipts_only',missing:['native Runner run_id','internal product tool trace','raw UI event stream','token usage','exact product end timestamp'],source_ref:'evidence/handoff-run-record.md'};
  await writeFile(path.join(base,'run.json'),JSON.stringify(run,null,2)+'\n'); await writeFile(path.join(base,'trace.json'),JSON.stringify(trace,null,2)+'\n');
  rows.push({task_id:task,instance_id:index,product_session_id:session[1],native_run_id:null,normalized_run_id:runId,normalized_run_id_basis:'derived from product session_id and prefix',case_id:caseJson.case_id,case_sha256:caseHash,input_sha256:actualInput,prompt_sha256:actualPrompt,output_sha256:actualOutput,output_path:path.join(returned,relOutput).replaceAll('\\','/'),source_handoff:'run-record.md',source_handoff_sha256:sourceHash,started_at:started,ended_at:ended,ended_at_quality:'estimated',duration_ms:durationMs,trace_status:'manual-visible-only'});
}
if(rows.length!==9) throw Error(`expected 9 instances, parsed ${rows.length}`);
await mkdir(path.dirname(inputRoot),{recursive:true});
await writeFile(path.join(here,'conversion-ledger.json'),JSON.stringify({schema:'manual-handoff-conversion-ledger/1',source:'runs/review/mac-doubao-candidate-batch-20261210/run-record.md',source_sha256:sourceHash,collector_target:'build-run-evidence-record 1.5.0',policy:'native run_id is absent; generated correlation keys are explicitly marked derived and must not be interpreted as product run IDs',records:rows},null,2)+'\n');
console.log(JSON.stringify({normalized_runs:rows.length,source_sha256:sourceHash,output:inputRoot}));
