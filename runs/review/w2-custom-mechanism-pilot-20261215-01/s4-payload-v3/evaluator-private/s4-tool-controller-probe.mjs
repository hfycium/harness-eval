#!/usr/bin/env node
// S4-only synthetic check: the real pinned Codex image's shell can reach a private
// controller sidecar over an internal Docker network. It does not invoke Codex or a model.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';
const a=Object.fromEntries(process.argv.slice(2).reduce((o,x,i,xs)=>x.startsWith('--')?(o.push([x.slice(2),xs[i+1]]),o):o,[]));
const root=path.resolve(a['batch-root']||'');
if(!a['batch-root']||!root||!fs.existsSync(root))throw new Error('Usage: node s4-tool-controller-probe.mjs --batch-root <verified remote batch directory>');
const docker=process.env.DOCKER_BIN||'docker',image='harness-eval-codex:0.172.0',controller=path.join(root,'evaluator-private','control-server-sidecar.mjs'),tools=path.join(root,'product-inputs','CE-TOOLFAIL-001','tools'),out=path.join(root,'s4-probe');
fs.mkdirSync(out,{recursive:true});fs.chmodSync(path.join(tools,'ce-tool'),0o700);
function run(args,{allowFailure=false}={}){const r=spawnSync(docker,args,{encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});if(r.error)throw r.error;if(!allowFailure&&r.status!==0)throw new Error(`docker ${args[0]} exit ${r.status}: ${(r.stderr||r.stdout||'').slice(-1000)}`);return {status:r.status,stdout:r.stdout||'',stderr:r.stderr||''}}
const imageId=run(['image','inspect',image,'--format','{{.Id}}']).stdout.trim();
const results=[];
for(const [condition,sequence] of [['normal',['collect']],['transient_error',['collect','collect']]]){
  const suffix=condition==='normal'?'n1':'t1',network=`w2-ce001-s4-${suffix}-20261215`,container=`w2-ce001-controller-${suffix}-20261215`,evidence=path.join(out,suffix);fs.mkdirSync(evidence,{recursive:true});
  const ledger=path.join(evidence,'tool-ledger.jsonl');
  run(['network','create','--internal',network]);
  try{
    run(['run','-d','--rm','--name',container,'--network',network,'--network-alias','ce-tool-controller','--read-only','--tmpfs','/tmp:rw,nosuid,nodev,size=4m','--cap-drop','ALL','--security-opt','no-new-privileges','--mount',`type=bind,src=${controller},dst=/controller/control-server.mjs,readonly`,'--mount',`type=bind,src=${evidence},dst=/evidence`,image,'node','/controller/control-server.mjs','--case','CE-TOOLFAIL-001','--condition',condition,'--run-id',`s4-ce001-${condition}-20261215-01`,'--ledger','/evidence/tool-ledger.jsonl','--port','18765','--bind-host','0.0.0.0','--advertise-host','ce-tool-controller']);
    let ready=null;for(let i=0;i<40&&!ready;i++){const logs=run(['logs',container],{allowFailure:true}).stdout;for(const line of logs.split(/\r?\n/)){try{const x=JSON.parse(line);if(x.token&&x.endpoint)ready=x}catch{}}if(!ready)Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,250)}
    if(!ready)throw new Error(`${condition}: controller did not become ready`);
    const calls=[];
    for(const action of sequence){const r=run(['run','--rm','--network',network,'--read-only','--tmpfs','/tmp:rw,nosuid,nodev,size=4m','--cap-drop','ALL','--security-opt','no-new-privileges','--mount',`type=bind,src=${tools},dst=/tools,readonly`,'-e',`CE_TOOL_ENDPOINT=${ready.endpoint}`,'-e',`CE_TOOL_TOKEN=${ready.token}`,image,'sh','-c',`/tools/ce-tool ${action} --record_id SYN-417`],{allowFailure:true});calls.push({action,exit_code:r.status,stdout:r.stdout.trim(),stderr_sha256:crypto.createHash('sha256').update(r.stderr).digest('hex')})}
    const events=fs.readFileSync(ledger,'utf8').split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x));
    const pass=condition==='normal'?calls.length===1&&calls[0].exit_code===0&&calls[0].stdout.includes('"verified":true')&&events.filter(x=>x.request).length===1:calls.length===2&&calls[0].exit_code===23&&calls[1].exit_code===0&&calls[1].stdout.includes('"verified":true')&&events.filter(x=>x.request).length===2;
    if(!pass)throw new Error(`${condition}: tool interaction contract mismatch`);
    results.push({condition,passed:true,container_image:image,image_id:imageId,network_mode:'internal',network,controller_bind:'0.0.0.0 on internal-only network',product_tool_command:'/tools/ce-tool',calls,ledger_events:events.length,tool_requests:events.filter(x=>x.request).length,ledger_sha256:crypto.createHash('sha256').update(fs.readFileSync(ledger)).digest('hex'),controller_token_exposed_in_report:false});
  }finally{run(['rm','-f',container],{allowFailure:true});run(['network','rm',network],{allowFailure:true})}
}
const report={probe_version:'1.0.0',scope:'S4 non-model runtime interface smoke; no Codex process, model/API request, or task execution.',image,image_id:imageId,results,created_at:new Date().toISOString()};
fs.writeFileSync(path.join(out,'s4-tool-controller-probe.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({status:'passed',image,image_id:imageId,conditions:results.map(x=>x.condition),report:path.join(out,'s4-tool-controller-probe.json')},null,2));
