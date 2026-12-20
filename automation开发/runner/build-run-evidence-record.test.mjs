import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,mkdtemp,readFile,rm,writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {buildRecord} from './build-run-evidence-record.mjs';

const hash=b=>createHash('sha256').update(b).digest('hex');
const root=path.resolve('runs');
async function fixture(base,status='passed'){
  const runDir=path.join(base,'run'),outputDir=path.join(base,'derived');await mkdir(path.join(runDir,'artifacts'),{recursive:true});
  const caseBytes=Buffer.from(JSON.stringify({case_id:'spreadsheetbench-283-7-tc1',instance_id:1})+'\n'),artifact=Buffer.from('synthetic artifact'),eventLines=[
    {type:'tool_call',callId:'call-1',tool:'python'},
    {type:'tool_result',callId:'call-1',result:'ok'},
    {type:'tool_call',callId:'call-1',tool:'python'},
    {type:'tool_result',callId:'missing-call',result:'orphan'},
    {type:'status',phase:'step_end',turn:1,step:1,usage:{inputTokens:10,outputTokens:2,totalTokens:100,cacheReadTokens:80}},
    {type:'status',phase:'step_end',turn:1,step:2,usage:{inputTokens:9,outputTokens:3,totalTokens:120,cacheReadTokens:90}}
  ].map(x=>JSON.stringify(x)).join('\n')+'\n';
  await writeFile(path.join(runDir,'case.json'),caseBytes);await writeFile(path.join(runDir,'artifacts','out.bin'),artifact);await writeFile(path.join(runDir,'events.jsonl'),eventLines);
  const caseHash=hash(caseBytes),artifactHash=hash(artifact),runId='synthetic-run-1';
  const verification={schema_version:'dsh-verification-v1',isolation_preflight_ref:'dsh-preflight-1',task_api_request_status:'unknown',task_credential_absence_status:'unknown'};
  const baseRun={run_id:runId,task:{case_id:'spreadsheetbench-283-7-tc1',case_sha256:caseHash,inputs:[]},product:{product_id:'dsh'},model_condition:{requested_model:'model-x',requested_reasoning_effort:'high'},verification,artifacts:[{path:'out.bin',evidence_path:'artifacts/out.bin',sha256:artifactHash,collection_status:'collected'}],evidence:[{path:'events.jsonl',sha256:hash(Buffer.from(eventLines))}],timing:{started_at:'2026-12-10T00:00:00Z'}};
  const trace={run_id:runId,task:{case_id:baseRun.task.case_id,case_sha256:caseHash},coverage:'partial',missing:['turn_end_not_observed']};
  await writeFile(path.join(runDir,'run.json'),JSON.stringify(baseRun));await writeFile(path.join(runDir,'trace.json'),JSON.stringify(trace));
  const score={run_id:runId,case_id:baseRun.task.case_id,test_case_index:1,status,output:{path:'artifacts/out.bin',sha256:artifactHash},evaluator:{revision:'eval-r1',sha256:'e'.repeat(64)}};
  const scoreFile=path.join(base,'score.json');await writeFile(scoreFile,JSON.stringify(score));
  return {runDir,outputDir,scoreFile,baseRun,caseBytes,artifactHash};
}

test('reads score outcome and checks score identity, case, artifact, evaluator, collector metadata',async()=>{
  const tmp=await mkdtemp(path.join(os.tmpdir(),'harness-evidence-'));
  try{
    for(const status of ['passed','failed','blocked']){
      const f=await fixture(path.join(tmp,status),status),record=await buildRecord({...f,sessionCandidates:['s1','s2']});
      assert.equal(record.scoring.status,status);assert.equal(record.scoring.trusted,true);assert.deepEqual(record.scoring.mismatch_reasons,[]);
      assert.equal(record.identity.session_id.status,'ambiguous');assert.equal(record.trace.coverage,'partial');assert.deepEqual(record.trace.duplicate_call_ids,['call-1']);
      assert.equal(record.trace.tool_pairing.pairs.length,1);assert.equal(record.trace.tool_pairing.unpaired_calls[0].reason,'duplicate_call_id');
      assert.equal(record.trace.tool_pairing.orphan_results[0].reason,'unmatched_result');
      assert.equal(record.usage.records.length,2);assert.equal(record.usage.aggregation,'none');assert.equal(record.usage.semantics_observation.monotonic.totalTokens,true);
      assert.equal(record.product.requested_model.value,'model-x');assert.equal(record.product.requested_reasoning_effort.value,'high');assert.equal(record.product.actual_model.status,'unknown');
      assert.equal(record.collector.version,'1.5.0');assert.match(record.collector.code_sha256,/^[0-9a-f]{64}$/);assert.ok(record.collector.generated_at);
      assert.equal(record.task.case_sha256,hash(f.caseBytes));assert.equal(record.scoring.evaluator.version,'eval-r1');
      assert.deepEqual(record.verification,f.baseRun.verification);
      await assert.rejects(()=>buildRecord({...f,sessionCandidates:['s1','s2']}));
    }
  }finally{await rm(tmp,{recursive:true,force:true});}
});

test('mismatched score IDs or output hash are visible and untrusted',async()=>{
  const tmp=await mkdtemp(path.join(os.tmpdir(),'harness-evidence-mismatch-'));
  try{
    const f=await fixture(tmp),score=JSON.parse(await readFile(f.scoreFile,'utf8'));score.run_id='other-run';score.output.sha256='0'.repeat(64);await writeFile(f.scoreFile,JSON.stringify(score));
    const record=await buildRecord(f);assert.equal(record.scoring.trusted,false);assert.ok(record.scoring.mismatch_reasons.includes('run_id'));assert.ok(record.scoring.mismatch_reasons.includes('output_sha256'));
    score.run_id='synthetic-run-1';score.case_id='different-case';score.test_case_index=2;score.output.sha256=f.artifactHash;await writeFile(f.scoreFile,JSON.stringify(score));
    const identityMismatch=await buildRecord({...f,outputDir:path.join(tmp,'derived-identity')});assert.ok(identityMismatch.scoring.mismatch_reasons.includes('case_id'));assert.ok(identityMismatch.scoring.mismatch_reasons.includes('instance_id'));
    const run=JSON.parse(await readFile(path.join(f.runDir,'run.json'),'utf8'));run.artifacts[0].sha256='f'.repeat(64);await writeFile(path.join(f.runDir,'run.json'),JSON.stringify(run));
    const changed=await buildRecord({...f,outputDir:path.join(tmp,'derived2')});assert.equal(changed.artifacts[0].status,'hash_mismatch');assert.equal(changed.scoring.trusted,false);assert.ok(changed.scoring.mismatch_reasons.includes('output_sha256'));
  }finally{await rm(tmp,{recursive:true,force:true});}
});

test('maps real DSH and WorkBuddy archives, preserving DSH per-step raw usage without totals',async()=>{
  const tmp=await mkdtemp(path.join(os.tmpdir(),'harness-evidence-products-'));
  try{
    const dsh=await buildRecord({runDir:path.resolve('runs/自动化/2026-12-06T071303-441Z-spreadsheetbench-493-18-tc1-dsh-container-3fa293a1'),outputDir:path.join(tmp,'dsh'),scoreFile:path.resolve('runs/review/dsh-spreadsheetbench-2026-12-06/493-18-tc1-score.json')});
    assert.equal(dsh.product.requested_model.value,'deepseek-v4.1-flash-1017');assert.equal(dsh.product.requested_reasoning_effort.value,'high');assert.equal(dsh.product.actual_model.status,'unknown');
    assert.equal(dsh.usage.records.length,28);assert.equal(dsh.usage.aggregation,'none');assert.equal(dsh.usage.semantics_observation.monotonic.totalTokens,true);assert.equal(dsh.usage.semantics_observation.monotonic.cacheReadTokens,true);
    assert.equal(dsh.trace.tool_pairing.pairs.length,27);assert.equal(dsh.trace.tool_pairing.orphan_results.length,0);assert.equal(dsh.trace.final_response.length,1);
    assert.ok(dsh.usage.records.every(x=>x.source.path==='events.jsonl'&&x.step!==null));
    const wb=await buildRecord({runDir:path.resolve('runs/自动化/2026-12-05T055038-595Z-spreadsheetbench-59196-tc1-workbuddy-57f833c9'),outputDir:path.join(tmp,'workbuddy'),scoreFile:path.resolve('runs/review/spreadsheetbench-workbuddy-59196-tc1-official-score/score-raw.json')});
    assert.equal(wb.identity.product_id,'workbuddy');assert.equal(wb.identity.run_id,'2026-12-05T055038-595Z-spreadsheetbench-59196-tc1-workbuddy-57f833c9');assert.equal(wb.scoring.status,'passed');
    assert.equal(wb.trace.coverage,'unknown');
    const wbTrace=await buildRecord({runDir:path.resolve('runs/自动化/2026-12-06T092314-540Z-spreadsheetbench-493-18-tc1-workbuddy-2e1a8eb6'),outputDir:path.join(tmp,'workbuddy-trace')});
    assert.equal(wbTrace.trace.workbuddy_capture.capture_status,'partial_run_segment');assert.equal(wbTrace.trace.tool_pairing.pairs.length,7);assert.equal(wbTrace.trace.tool_pairing.orphan_results.length,0);assert.equal(wbTrace.trace.workbuddy_capture.raw_session_copied,false);
  }finally{await rm(tmp,{recursive:true,force:true});}
});

test('reads real blocked score status without inventing an absent run association',async()=>{
  const tmp=await mkdtemp(path.join(os.tmpdir(),'harness-evidence-blocked-'));
  try{
    const f=await fixture(tmp),record=await buildRecord({...f,scoreFile:path.resolve('runs/review/yuanbao-spreadsheetbench-20261205/99-24-tc1/score.json')});
    assert.equal(record.scoring.status,'blocked');assert.equal(record.scoring.trusted,false);assert.ok(record.scoring.mismatch_reasons.includes('run_id'));assert.equal(record.scoring.score_file.sha256.length,64);
  }finally{await rm(tmp,{recursive:true,force:true});}
});

test('maps archived Doubao and Yuanbao records without claiming hidden traces',async()=>{
  const tmp=await mkdtemp(path.join(os.tmpdir(),'harness-evidence-manual-products-'));
  try{
    const doubao=await buildRecord({runDir:path.resolve('runs/自动化/2026-12-05T083311-078Z-spreadsheetbench-52292-tc1-doubao-work-bb0c71a7'),outputDir:path.join(tmp,'doubao')});
    assert.equal(doubao.identity.product_id,'doubao-work');assert.equal(doubao.usage.records.length,0);assert.equal(doubao.usage.source,'unknown');
    const yuanbao=await buildRecord({runDir:path.resolve('runs/自动化/2026-12-05T165326-526Z-theagentcompany-ds-format-excel-sheets-local-yuanbao-web-2568f8a2'),outputDir:path.join(tmp,'yuanbao')});
    assert.equal(yuanbao.identity.product_id,'yuanbao-web');assert.equal(yuanbao.product.actual_model.status,'unknown');assert.equal(yuanbao.trace.coverage,'unknown');assert.equal(yuanbao.usage.aggregation,'none');assert.ok(yuanbao.trace.ui_observations.some(x=>x.event==='new_chat_ready'));assert.equal(yuanbao.trace.final_response.length,0);
  }finally{await rm(tmp,{recursive:true,force:true});}
});

test('rejects actual case hash mismatch and maps a real archived run without inventing unknown fields',async()=>{
  const archived=path.resolve('runs/自动化/2026-12-06T070455-842Z-spreadsheetbench-493-18-tc1-codex-container-80ace7c4');
  const tmp=await mkdtemp(path.join(os.tmpdir(),'harness-evidence-archive-'));
  try{
    const record=await buildRecord({runDir:archived,outputDir:path.join(tmp,'record'),scoreFile:path.resolve('runs/review/codex-spreadsheetbench-2026-12-06/codex-493-18-tc1.score.json')});
    assert.equal(record.product.requested_model.value,'deepseek-v4.1-flash-1017');assert.equal(record.product.requested_reasoning_effort.value,'high');assert.equal(record.product.actual_model.status,'unknown');
    assert.equal(record.scoring.status,'failed');assert.ok(record.scoring.identity_checks.run_id&&record.scoring.identity_checks.case_id);
    assert.ok(record.trace.parsed_event_index.some(x=>x.type==='item.completed'));
    const altered=path.join(tmp,'altered');await mkdir(altered);for(const f of ['run.json','trace.json','case.json','events.jsonl','prompt.md','stdout.log','stderr.log']){try{await writeFile(path.join(altered,f),await readFile(path.join(archived,f)));}catch{}}
    const c=JSON.parse(await readFile(path.join(altered,'case.json'),'utf8'));c.case_id='tampered';await writeFile(path.join(altered,'case.json'),JSON.stringify(c));
    await assert.rejects(()=>buildRecord({runDir:altered,outputDir:path.join(tmp,'bad')}),/case.json SHA-256/);
  }finally{await rm(tmp,{recursive:true,force:true});}
});
