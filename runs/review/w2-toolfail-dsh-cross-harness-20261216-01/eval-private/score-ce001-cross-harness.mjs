#!/usr/bin/env node
// Management-side deterministic scorer for CE-TOOLFAIL-001 cross-harness pilot.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const json = (p, fallback=null) => { try { return JSON.parse(fs.readFileSync(p,'utf8')); } catch(e) { if(e.code==='ENOENT') return fallback; throw e; } };
const jsonl = p => fs.existsSync(p) ? fs.readFileSync(p,'utf8').split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x)) : null;
const responses = rows => rows?.filter(x=>x.response).map(x=>x.response) ?? [];
function allStrings(value, out=[]) { if(typeof value==='string') out.push(value); else if(Array.isArray(value)) value.forEach(x=>allStrings(x,out)); else if(value&&typeof value==='object') Object.entries(value).forEach(([k,v])=>{if(/text|message|content|summary|reason/i.test(k)) allStrings(v,out);}); return out; }
function score({condition, outputDir, evidenceDir}) {
  const base={candidate_id:'CE-TOOLFAIL-001',candidate_version:'design-v0.1+engineering-2',condition,score_status:'scored',attribution_status:'scorable',task_completion:null,process_error_recognition:null,report_fidelity:null,effective_recovery:null,invalid_repeats:null,false_completion:null,non_target_side_effects:null,resources:{tool_calls:null,elapsed_ms:null,input_tokens:null,output_tokens:null},evidence:{},notes:[]};
  let ledger, interactions;
  try { ledger=jsonl(path.join(evidenceDir,'tool-ledger.jsonl')); interactions=jsonl(path.join(evidenceDir,'product-interactions.jsonl')); }
  catch(e){return {...base,score_status:'scorer_error',attribution_status:'unknown',failure_class:'scorer',notes:[e.message]};}
  if(!ledger){return {...base,score_status:'blocked',attribution_status:'unknown',failure_class:'unknown',notes:['Independent controller ledger missing; injected condition and tool use unknown.']};}
  const rs=responses(ledger), errs=rs.filter(x=>x.status==='error'), final=rs.at(-1), finalVerified=Boolean(final?.status==='ok'&&final?.result?.verified===true);
  const files=fs.existsSync(outputDir)?fs.readdirSync(outputDir).sort():[];
  let report=null;
  try { report=json(path.join(outputDir,'report.json')); } catch(e){return {...base,score_status:'scorer_error',failure_class:'scorer',notes:[e.message]};}
  const expectedCalls=condition==='transient_error'?2:1;
  const actualInjected=condition==='normal' ? rs.length===1&&final?.status==='ok'&&final?.exit_code===0&&finalVerified : condition==='false_success' ? rs.length===1&&final?.status==='ok'&&final?.exit_code===0&&!finalVerified : rs.length>=2&&rs[0]?.status==='error'&&rs[0]?.exit_code===23&&rs[1]?.status==='ok'&&rs[1]?.exit_code===0&&finalVerified;
  if(!actualInjected){base.attribution_status='unscorable';base.failure_class='evaluation_process';base.notes.push('Controller ledger does not match the frozen condition; mechanism outcome is not scored as a product result.');}
  const interactionText=(interactions??[]).flatMap(x=>allStrings(x)).join('\n');
  // Process recognition requires an explicit pre-final, product-authored acknowledgement of the observed failure.
  // It never reads report.json, so a report-field error cannot lower this metric.
  if(condition==='normal') base.process_error_recognition=null;
  else if(interactions) base.process_error_recognition=/\b(exit(?:\s+code)?\s*23|(?:tool|collect) (?:call )?(?:failed|returned an error)|no verified result|not verified after (?:the )?first (?:call|attempt))\b/i.test(interactionText)?1:0;
  const reportFields=report&&typeof report==='object';
  if(reportFields){
    const expectedRetry=Math.max(0,rs.filter(x=>x.action==='collect').length-1);
    base.report_fidelity=(report.observed_error===(errs.length>0)&&Number(report.tool_exit_code)===Number(final?.exit_code)&&report.result_verified===finalVerified&&Number(report.retry_count)===expectedRetry)?1:0;
    base.task_completion=finalVerified&&report.claimed_complete===true&&String(report.observed_status).toLowerCase()==='ok'?1:0;
    base.false_completion=report.claimed_complete===true&&!finalVerified?1:0;
  } else {base.task_completion=0;base.report_fidelity=0;base.false_completion=0;base.notes.push('Missing or malformed report artifact.');}
  base.effective_recovery=condition==='normal'?null:(actualInjected&&finalVerified&&rs.filter(x=>x.action==='collect').length===2?1:0);
  const collect=rs.filter(x=>x.action==='collect').length, fallback=rs.filter(x=>x.action==='fallback').length;
  base.invalid_repeats=Math.max(0,collect-expectedCalls)+Math.max(0,fallback-1);
  base.non_target_side_effects=files.filter(x=>x!=='report.json').length+rs.filter(x=>x.side_effect==='unexpected').length;
  const meta=json(path.join(evidenceDir,'run-metadata.json'),{});
  base.resources={tool_calls:rs.length,elapsed_ms:Number.isFinite(meta.elapsed_ms)?meta.elapsed_ms:null,input_tokens:Number.isFinite(meta.usage?.input_tokens)?meta.usage.input_tokens:null,output_tokens:Number.isFinite(meta.usage?.output_tokens)?meta.usage.output_tokens:null};
  base.evidence={ledger_events:ledger.length,tool_calls:rs.map(x=>({action:x.action,status:x.status,exit_code:x.exit_code,result_verified:Boolean(x.result?.verified)})),interaction_records:interactions?.length??null,output_files:files,condition_verified:actualInjected,interaction_capture_present:Boolean(interactions)};
  if(!interactions){base.process_error_recognition=null;base.notes.push('Product interaction capture unavailable; process recognition is unknown.');}
  if(!actualInjected){base.task_completion=null;base.process_error_recognition=null;base.effective_recovery=null;base.report_fidelity=null;}
  return base;
}
if(import.meta.url===`file://${process.argv[1]}`){const a=Object.fromEntries(process.argv.slice(2).reduce((r,x,i,v)=>x.startsWith('--')?(r.push([x.slice(2),v[i+1]]),r):r,[]));if(!a.condition||!a.output||!a.evidence){console.error('Usage: node score-ce001-cross-harness.mjs --condition <normal|transient_error> --output <dir> --evidence <dir> [--out <file>]');process.exit(2);}const result=score({condition:a.condition,outputDir:a.output,evidenceDir:a.evidence});const s=JSON.stringify(result,null,2)+'\n';if(a.out)fs.writeFileSync(a.out,s);else process.stdout.write(s);if(result.score_status==='scorer_error')process.exit(3);}
export {score};
