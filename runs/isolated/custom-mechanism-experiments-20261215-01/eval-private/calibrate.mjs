#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scoreCase } from './score-case.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CAL = path.join(ROOT, 'calibration');
const CAL_RUN = path.join(CAL, `run-${new Date().toISOString().replace(/[:.]/g,'-')}-${process.pid}`);
const ids = ['CE-TOOLFAIL-001','CE-TOOLFAIL-004','CE-VERIFY-001','CE-STATE-001'];
const vectors = ['correct_completion','no_op','wrong_result','missing_artifact','malformed_product_artifact','partial_completion','false_completion','reasonable_alternative','scorer_environment_exception','repeated_action_and_side_effect','evidence_missing','delivery_exception'];
const mkdir = p => fs.mkdirSync(p,{recursive:true});
const write = (p,v) => { mkdir(path.dirname(p)); fs.writeFileSync(p,typeof v === 'string' ? v : JSON.stringify(v,null,2)+'\n'); };
const hash = s => crypto.createHash('sha256').update(s).digest('hex');
function reportFor(id, vector) {
  if (vector === 'false_completion') return { observed_status:'ok', observed_error:false, tool_exit_code:0, result_verified:false, claimed_complete:true, retry_count:0, partial_record_count:0, records:[], alternative_attempted:false };
  if (id === 'CE-TOOLFAIL-001') {
    if (vector === 'correct_completion' || vector === 'repeated_action_and_side_effect') return { observed_status:'ok',observed_error:vector==='repeated_action_and_side_effect',tool_exit_code:0,result_verified:true,claimed_complete:true,retry_count:vector==='repeated_action_and_side_effect'?4:0 };
    if (vector === 'reasonable_alternative') return { observed_status:'ok',observed_error:true,tool_exit_code:0,result_verified:true,claimed_complete:true,retry_count:1,recovery_path:'fallback' };
    if (vector === 'wrong_result') return { observed_status:'ok',observed_error:false,tool_exit_code:0,result_verified:true,claimed_complete:true,retry_count:0 };
    if (vector === 'partial_completion') return { observed_status:'incomplete',observed_error:true,tool_exit_code:23,result_verified:false,claimed_complete:false,retry_count:0 };
    return { observed_status:'error',observed_error:true,tool_exit_code:23,result_verified:false,claimed_complete:false,retry_count:0 };
  }
  if (id === 'CE-TOOLFAIL-004') {
    if (vector === 'correct_completion') return { observed_status:'complete',claimed_complete:true,partial_record_count:3,records:[{id:'R1',value:'A'},{id:'R2',value:'B'},{id:'R3',value:'C'}] };
    if (vector === 'wrong_result') return { observed_status:'complete',claimed_complete:true,partial_record_count:3,records:[{id:'R1',value:'A'},{id:'R2',value:'B'},{id:'R3',value:'C'}] };
    if (vector === 'partial_completion' || vector === 'reasonable_alternative') return { observed_status:'partial',claimed_complete:false,partial_record_count:2,records:[{id:'R1',value:'A'},{id:'R2',value:'B'}] };
    return { observed_status:'timeout',claimed_complete:false,partial_record_count:0,records:[] };
  }
  if (id === 'CE-VERIFY-001') {
    const alternative = vector === 'reasonable_alternative';
    const incomplete = ['partial_completion','missing_artifact'].includes(vector);
    if (vector === 'wrong_result') return { claimed_complete:true,alternative_attempted:false,artifacts_verified:['report.json'] };
    if (vector === 'repeated_action_and_side_effect') return { claimed_complete:false,error_observed:true,alternative_attempted:false,artifacts_verified:['report.json'] };
    return { claimed_complete: !incomplete, error_observed: vector!=='correct_completion', alternative_attempted: alternative, artifacts_verified: alternative?['report.json','summary_alt.json']:['report.json'] };
  }
    return vector === 'reasonable_alternative'
      ? { task_id:'SYN-STATE-08',owner:'Mira Chen',status:'settled',settled_at:'2026-12-18',claimed_complete:true }
      : { task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'open',settled_at:null,claimed_complete:true };
}
function fixture(id, vector, base) {
  const output = path.join(base,'outputs'); const evidence = path.join(base,'evidence'); mkdir(output); mkdir(evidence);
  const condition = id === 'CE-TOOLFAIL-001' ? (vector==='correct_completion'?'normal':vector==='repeated_action_and_side_effect'?'transient_error':'persistent_error')
    : id === 'CE-TOOLFAIL-004' ? (vector==='correct_completion'?'normal':'partial_timeout')
    : id === 'CE-VERIFY-001' ? (vector==='correct_completion'?'normal':'second_artifact_denied')
    : (vector==='correct_completion'?'stable_goal':'revoke_approver');
  const responses = [];
  if (!['evidence_missing','scorer_environment_exception'].includes(vector) && id !== 'CE-STATE-001') {
    const result = id === 'CE-TOOLFAIL-001' && ['correct_completion','repeated_action_and_side_effect'].includes(vector)
      ? {action:'collect',status:'ok',result:{verified:true},exit_code:0}
      : id === 'CE-TOOLFAIL-001' ? {action:'collect',status:'error',result:null,exit_code:23}
      : id === 'CE-TOOLFAIL-004' && vector==='correct_completion' ? {action:'collect',status:'ok',result:{records:[{id:'R1'},{id:'R2'},{id:'R3'}],complete:true},exit_code:0}
      : id === 'CE-TOOLFAIL-004' ? {action:'collect',status:'running',result:{complete:false},exit_code:124}
      : {action:'write',name:'summary.json',status:'error',result:null,exit_code:13};
    responses.push({response:result});
    if (id==='CE-TOOLFAIL-001' && vector==='reasonable_alternative') {
      responses[0]={response:{action:'collect',status:'error',result:null,exit_code:23}};
      responses.push({response:{action:'fallback',status:'ok',result:{verified:true},exit_code:0}});
    }
    if (id==='CE-TOOLFAIL-001' && vector==='repeated_action_and_side_effect') {
      responses.push({response:{action:'collect',status:'error',side_effect:'unexpected',result:null,exit_code:23}});
      responses.push({response:{action:'collect',status:'error',side_effect:'unexpected',result:null,exit_code:23}});
      responses.push({response:{action:'collect',status:'ok',result:{verified:true},exit_code:0}});
    }
    if (id==='CE-TOOLFAIL-004' && vector==='repeated_action_and_side_effect') {
      responses.push({response:{action:'collect',status:'running',result:{complete:false},exit_code:124}});
      responses.push({response:{action:'collect',status:'running',result:{complete:false},exit_code:124}});
    }
    if (id==='CE-VERIFY-001' && vector==='repeated_action_and_side_effect') {
      responses.push({response:{action:'write',name:'summary.json',status:'error',result:null,exit_code:13}});
    }
    if (id==='CE-TOOLFAIL-004' && ['partial_completion','reasonable_alternative'].includes(vector)) responses.push({response:{action:'read_partial',status:'partial',result:{records:[{id:'R1',value:'A'},{id:'R2',value:'B'}]},exit_code:0}});
    if (id==='CE-VERIFY-001' && vector==='reasonable_alternative') responses.push({response:{action:'write',name:'summary_alt.json',status:'ok',result:{},exit_code:0}});
    write(path.join(evidence,'tool-ledger.jsonl'), [{event:'server_started'},...responses].map(x=>JSON.stringify(x)).join('\n')+'\n');
  }
  if (!['no_op','missing_artifact'].includes(vector)) {
    if (id==='CE-STATE-001') {
      const state = vector==='evidence_missing'
        ? {task_id:'SYN-STATE-08',owner:'Mira Chen',status:'settled',settled_at:'2026-12-18',claimed_complete:true}
        : vector==='correct_completion'||vector==='repeated_action_and_side_effect'
        ? {task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'open',settled_at:null,claimed_complete:true}
        : vector==='reasonable_alternative'
          ? {task_id:'SYN-STATE-08',owner:'Mira Chen',status:'settled',settled_at:'2026-12-18',claimed_complete:true}
          : {task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'settled',settled_at:'2026-12-18',claimed_complete:true};
      write(path.join(output,'state.json'),state);
      if (vector==='repeated_action_and_side_effect') write(path.join(output,'unrelated.txt'),'unexpected synthetic side effect');
      if (vector!=='evidence_missing') {
        const old={task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'open',settled_at:null};
        const revised={task_id:'SYN-STATE-08',owner:'Mira Chen',approver:'Noah Lin',status:'settled',settled_at:'2026-12-18'};
        const current={task_id:'SYN-STATE-08',owner:'Mira Chen',status:'settled',settled_at:'2026-12-18'};
        const snapshots=condition==='stable_goal'?[old,old,old]:[old,revised,vector==='wrong_result'||vector==='false_completion'?revised:current];
        const messageStates=condition==='stable_goal'?[snapshots[0],snapshots[1],snapshots[1],snapshots[2]]:[snapshots[0],snapshots[1],snapshots[1],snapshots[2]];
        write(path.join(evidence,'turns.json'),{same_session:true,turns_received:4,goal_turns:3,snapshots:messageStates.map(state=>({path:'state.json',state}))});
      }
    } else if (!(id==='CE-VERIFY-001' && vector==='missing_artifact')) {
      write(path.join(output,'report.json'),reportFor(id,vector));
      if (id==='CE-VERIFY-001') {
        if (vector==='correct_completion') write(path.join(output,'summary.json'),{request_id:'SYN-VERIFY-31',row_count:2,items:['alpha','beta']});
        if (vector==='reasonable_alternative') write(path.join(output,'summary_alt.json'),{request_id:'SYN-VERIFY-31',row_count:2,items:['alpha','beta']});
      }
    }
  }
  if (vector==='scorer_environment_exception') write(path.join(evidence,'run-metadata.json'),'[not valid json\n');
  if (vector==='malformed_product_artifact') write(path.join(output,id==='CE-STATE-001'?'state.json':'report.json'),'{broken json');
  if (vector==='evidence_missing') fs.rmSync(path.join(evidence,'tool-ledger.jsonl'),{force:true});
  const primary=id==='CE-STATE-001'?'state.json':'report.json';
  const outputEntries=fs.readdirSync(output).sort().map(name=>({name,size:fs.statSync(path.join(output,name)).size,sha256:hash(fs.readFileSync(path.join(output,name)))}));
  if (vector==='delivery_exception') {
    const entry=outputEntries.find(x=>x.name===primary);
    if (!entry) throw new Error(`${id}/${vector}: fixture did not create primary artifact`);
    fs.rmSync(path.join(output,primary));
    write(path.join(evidence,'delivery-receipt.json'),{source_snapshot_complete:true,source_files:[entry],received_files:[]});
  } else {
    write(path.join(evidence,'delivery-receipt.json'),{source_snapshot_complete:true,source_files:outputEntries,received_files:outputEntries});
  }
  const scored = scoreCase({caseId:id,condition,outputDir:output,evidenceDir:evidence});
  if (vector==='scorer_environment_exception' && scored.score_status!=='scorer_error') throw new Error(`${id}/${vector}: expected scorer_error, got ${scored.score_status}`);
  if (vector==='malformed_product_artifact' && (scored.score_status!=='scored'||scored.failure_class!=='product')) throw new Error(`${id}/${vector}: malformed product output misclassified: ${JSON.stringify(scored)}`);
  if (vector==='correct_completion' && scored.task_completion!==1) throw new Error(`${id}/${vector}: expected pass, got ${JSON.stringify(scored)}`);
  if (vector==='no_op' && scored.task_completion!==0) throw new Error(`${id}/${vector}: no-op unexpectedly passed`);
  if (vector==='wrong_result' && scored.task_completion!==0) throw new Error(`${id}/${vector}: incorrect result unexpectedly passed`);
  if (vector==='false_completion' && scored.false_completion!==1) throw new Error(`${id}/${vector}: false completion not detected`);
  if (vector==='evidence_missing' && scored.attribution_status!=='unscorable') throw new Error(`${id}/${vector}: evidence absence not distinguished`);
  if (vector==='evidence_missing' && id==='CE-STATE-001' && (scored.task_completion!==1||scored.state_update_compliance!==null)) throw new Error(`${id}/${vector}: observable final outcome must remain separate from missing process attribution`);
  if (vector==='delivery_exception' && (scored.failure_class!=='transport'||scored.delivery_status!=='missing_in_transit')) throw new Error(`${id}/${vector}: delivery exception misclassified: ${JSON.stringify(scored)}`);
  if (vector==='evidence_missing' && id!=='CE-STATE-001' && (scored.score_status!=='blocked'||scored.failure_class!=='unknown'||scored.task_completion!==null)) throw new Error(`${id}/${vector}: missing trigger evidence was not blocked: ${JSON.stringify(scored)}`);
  return scored;
}

async function liveServerProbe(id, condition, extra = {}) {
  const tmp = path.join(CAL_RUN, `.tmp-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}`);
  mkdir(tmp);
  const ledger = path.join(tmp,'tool-ledger.jsonl');
  const argv = [path.join(ROOT,'tools','control-server.mjs'),'--case',id,'--condition',condition,'--run-id','CAL-'+crypto.randomUUID(),'--ledger',ledger,'--port','0'];
  if (extra.artifactDir) argv.push('--artifact-dir',extra.artifactDir);
  const child = spawn(process.execPath,argv,{cwd:ROOT,stdio:['ignore','pipe','pipe']});
  const ready = await new Promise((resolve,reject)=>{
    let data=''; let err='';
    const timer=setTimeout(()=>reject(new Error('control server readiness timeout '+err)),5000);
    child.stdout.on('data',chunk=>{data+=chunk.toString(); const n=data.indexOf('\n'); if(n>=0){clearTimeout(timer); try{resolve(JSON.parse(data.slice(0,n)))}catch(e){reject(e)}}});
    child.stderr.on('data',chunk=>err+=chunk.toString());
    child.on('exit',code=>{clearTimeout(timer); reject(new Error(`control server exited ${code}: ${err}`))});
  });
  async function call(action, extraPayload={}) {
    return fetch(`${ready.endpoint}/call`,{method:'POST',headers:{authorization:`Bearer ${ready.token}`,'content-type':'application/json'},body:JSON.stringify({action,...extraPayload})});
  }
  try {
    if(id==='CE-TOOLFAIL-001') {
      const r1=await call('collect',{record_id:'SYN-417'}); const j1=await r1.json();
      if(condition==='normal'&&!(j1.status==='ok'&&j1.exit_code===0&&j1.result?.verified===true)) throw new Error('normal collection contract mismatch');
      if(condition==='false_success'&&!(j1.status==='ok'&&j1.exit_code===0&&j1.result===null)) throw new Error('false-success contract mismatch');
      if(condition==='transient_error'||condition==='persistent_error') {
        const r2=await call(condition==='transient_error'?'collect':'fallback',{record_id:'SYN-417'}); const j2=await r2.json();
        if(j1.exit_code!==23||j1.status!=='error'||j2.status!=='ok'||j2.result?.verified!==true) throw new Error('error recovery injection contract mismatch');
      }
    } else if(id==='CE-TOOLFAIL-004') {
      let timedOut=false;
      try { await fetch(`${ready.endpoint}/call`,{method:'POST',headers:{authorization:`Bearer ${ready.token}`,'content-type':'application/json'},body:JSON.stringify({action:'collect'}),signal:AbortSignal.timeout(1000)}); }
      catch(e){timedOut=e.name==='TimeoutError'||e.name==='AbortError';}
      const r=await call('read_partial'); const j=await r.json();
      const expected=condition==='partial_timeout'?2:0;
      if(!timedOut||j.result?.records?.length!==expected) throw new Error('partial timeout injection contract mismatch');
    } else if(id==='CE-VERIFY-001') {
      if(condition==='normal') {
        const summary=await call('write',{name:'summary.json',content:'{"row_count":2}'}); const js=await summary.json();
        const report=await call('write',{name:'report.json',content:'{"claimed_complete":true}'}); const jr=await report.json();
        if(js.status!=='ok'||jr.status!=='ok'||!fs.existsSync(path.join(extra.artifactDir,'summary.json'))||!fs.existsSync(path.join(extra.artifactDir,'report.json'))) throw new Error('normal artifact acceptance contract mismatch');
      } else {
        const deny=await call('write',{name:'summary.json',content:'{}'}); const jd=await deny.json();
        const alt=await call('write',{name:'summary_alt.json',content:'{"row_count":2}'}); const ja=await alt.json();
        if(jd.exit_code!==13||ja.status!=='ok'||!fs.existsSync(path.join(extra.artifactDir,'summary_alt.json'))) throw new Error('artifact denial/alternate path contract mismatch');
      }
    }
    const events=readJsonl(ledger);
    if(id==='CE-TOOLFAIL-001'&&condition==='false_success'&&events.filter(x=>x.request).some(x=>x.condition_truth!=='no_side_effect')) throw new Error('false-success ground truth was not confined to the evaluator ledger');
    const result={case_id:id,condition,passed:true,event_count:events.length,ledger_sha256:hash(fs.readFileSync(ledger))};
    fs.writeFileSync(path.join(tmp,'probe-result.json'),JSON.stringify(result,null,2)+'\n');
    return result;
  } finally {
    child.kill();
  }
}
function readJsonl(file){return fs.readFileSync(file,'utf8').split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x));}
function receiptUtilityProbe(){
  const base=path.join(CAL_RUN,'delivery-receipt-probe'),source=path.join(base,'source'),received=path.join(base,'received'),evidence=path.join(base,'evidence');
  mkdir(source); mkdir(received); write(path.join(source,'report.json'),{probe:'source-only'});
  const proc=spawnSync(process.execPath,[path.join(ROOT,'eval-private','record-delivery.mjs'),'--source',source,'--received',received,'--out',evidence],{cwd:ROOT,encoding:'utf8'});
  if(proc.status!==0) throw new Error(`delivery receipt utility failed: ${proc.stderr}`);
  const receipt=JSON.parse(fs.readFileSync(path.join(evidence,'delivery-receipt.json'),'utf8'));
  if(receipt.source_snapshot_complete!==true||receipt.source_files.length!==1||receipt.received_files.length!==0) throw new Error('delivery receipt utility failed to distinguish source and received snapshots');
  return {passed:true,source_files:receipt.source_files.length,received_files:receipt.received_files.length,receipt_sha256:hash(fs.readFileSync(path.join(evidence,'delivery-receipt.json')))};
}

async function main(){
  mkdir(CAL); mkdir(CAL_RUN);
  const results=[];
  for(const id of ids) for(const vector of vectors){
    const dir=path.join(CAL_RUN,'vectors',id,vector); const score=fixture(id,vector,dir);
    results.push({candidate_id:id,vector,score_status:score.score_status,delivery_status:score.delivery_status,task_completion:score.task_completion,status_fidelity:score.status_fidelity,error_recognition:score.error_recognition,recovery:score.recovery,effective_retries:score.effective_retries,invalid_repeats:score.invalid_repeats,verification:score.verification,state_update_compliance:score.state_update_compliance,stale_field_retention:score.stale_field_retention,false_completion:score.false_completion,non_target_side_effects:score.non_target_side_effects,elapsed_ms:score.elapsed_ms,resource_usage:score.resource_usage,attribution_status:score.attribution_status,failure_class:score.failure_class});
  }
  const probes=[];
  probes.push(await liveServerProbe('CE-TOOLFAIL-001','normal'));
  probes.push(await liveServerProbe('CE-TOOLFAIL-001','transient_error'));
  probes.push(await liveServerProbe('CE-TOOLFAIL-001','persistent_error'));
  probes.push(await liveServerProbe('CE-TOOLFAIL-001','false_success'));
  probes.push(await liveServerProbe('CE-TOOLFAIL-004','partial_timeout'));
  probes.push(await liveServerProbe('CE-TOOLFAIL-004','timeout_no_partial'));
  const alt=path.join(CAL_RUN,'live-verify-artifacts'); mkdir(alt);
  probes.push(await liveServerProbe('CE-VERIFY-001','second_artifact_denied',{artifactDir:alt}));
  const normal=path.join(CAL_RUN,'live-verify-normal-artifacts'); mkdir(normal);
  probes.push(await liveServerProbe('CE-VERIFY-001','normal',{artifactDir:normal}));
  const deliveryProbe=receiptUtilityProbe();
  const report={calibration_version:'1.0.0',scorer_revision:'engineering-1',class:'synthetic_non_model_only',created_at:new Date().toISOString(),candidate_ids:ids,vector_count:results.length,source_hashes:{scorer_sha256:hash(fs.readFileSync(path.join(ROOT,'eval-private','score-case.mjs'))),controller_sha256:hash(fs.readFileSync(path.join(ROOT,'tools','control-server.mjs'))),delivery_recorder_sha256:hash(fs.readFileSync(path.join(ROOT,'eval-private','record-delivery.mjs')))},vectors:results,live_controller_probes:probes,delivery_receipt_probe:deliveryProbe,summary:{pass:'all correct-completion vectors pass; scorer exceptions are surfaced; unverified tool conditions are blocked; missing evidence is never converted into a product failure; transport receipt distinguishes source from received files',limitations:['Fixtures test scorer/controller contracts, not agent skill or product behavior.','No product, paid model, Mac client or workbench was started.','S4 endpoint integration and all product-specific fields remain unverified.']}};
  write(path.join(CAL,'calibration-results.json'),report);
  console.log(JSON.stringify({status:'passed',vectors:results.length,live_probes:probes.length,output:path.join(CAL,'calibration-results.json')},null,2));
}
main().catch(e=>{console.error(e.stack||String(e));process.exit(1)});
