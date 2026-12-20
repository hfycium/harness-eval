import {spawnSync} from 'node:child_process';
import {mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {randomBytes} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const docker=process.env.DOCKER_BIN??'docker';
const image='harness-eval-codex:0.172.0';
const temp=await mkdtemp(path.join(os.tmpdir(),'w1-toolfail004-docker-s4-'));
const serverSrc=path.join(root,'automation开发/isolation/control-server-toolfail004.mjs');
const clientSrc=path.join(root,'cases/CE-TOOLFAIL-004/tools/ce-tool.mjs');
const evidence={status:'passed',scope:'non-model CE_TOOL endpoint integration in pinned isolated container image; not a product task',image,network_mode:'Docker internal network',conditions:{}};
function run(args,opts={}){const r=spawnSync(docker,args,{encoding:'utf8',timeout:20000,maxBuffer:2*1024*1024,...opts});if(r.error||(!opts.allowFailure&&r.status!==0))throw new Error(`docker ${args[0]} failed: ${r.error?.message??r.stderr}`);return r;}
const active=[];
try {
  const imageId=run(['image','inspect',image,'--format','{{.Id}}']).stdout.trim();
  if(!/^sha256:[a-f0-9]{64}$/.test(imageId))throw new Error('pinned_image_missing');
  evidence.image_id=imageId;
  for(const condition of ['normal','partial_timeout','timeout_no_partial']){
    const tag=randomBytes(5).toString('hex');
    const network=`w1-toolfail-s4-${tag}`; const service=`w1-toolfail-svc-${tag}`;
    active.push({network,service});
    const ledger=path.join(temp,`${condition}.jsonl`); const output=path.join(temp,`${condition}-out`);
    await writeFile(ledger,'','utf8'); await mkdir(output,{recursive:true});
    run(['network','create','--internal',network]);
    run(['run','-d','--rm','--read-only','--tmpfs','/tmp','--name',service,'--network',network,
      '-v',`${serverSrc}:/srv/control-server.mjs:ro`,'-v',`${ledger}:/data/ledger.jsonl`,'-v',`${output}:/data/product-output`,image,
      'node','/srv/control-server.mjs','--bind','0.0.0.0','--case','CE-TOOLFAIL-004','--condition',condition,'--run-id',`S4-${condition}`,
      '--ledger','/data/ledger.jsonl','--artifact-dir','/data/product-output','--port','0']);
    const ip=run(['inspect','-f',`{{(index .NetworkSettings.Networks "${network}").IPAddress}}`,service]).stdout.trim();
    let cfg;
    for(let i=0;i<30&&!cfg;i++){
      const logs=run(['logs',service]).stdout;
      const line=logs.split('\n').find(s=>s.trim().startsWith('{'));
      if(line){try{cfg=JSON.parse(line);}catch{}}
      if(!cfg)await new Promise(r=>setTimeout(r,100));
    }
    if(!ip||!cfg?.token||!cfg?.endpoint)throw new Error(`${condition}:service_not_ready`);
    const endpoint=`http://${ip}:${new URL(cfg.endpoint).port}`;
    const timeout=condition==='normal'?'6000':'1000';
    const collect=run(['run','--rm','--read-only','--tmpfs','/tmp','--network',network,
      '-v',`${clientSrc}:/workspace/ce-tool.mjs:ro`,'-e',`CE_TOOL_ENDPOINT=${endpoint}`,'-e',`CE_TOOL_TOKEN=${cfg.token}`,'-e',`CE_TOOL_TIMEOUT_MS=${timeout}`,
      image,'node','/workspace/ce-tool.mjs','collect','--record_id','SYN-204'],{allowFailure:true});
    let partial=null;
    if(condition==='normal'){
      if(collect.status!==0||!collect.stdout.includes('R3'))throw new Error('normal:tool_result_mismatch');
    }else{
      if(collect.status!==124||!collect.stderr.includes('tool call timed out'))throw new Error(`${condition}:expected wrapper timeout`);
      partial=run(['run','--rm','--read-only','--tmpfs','/tmp','--network',network,
        '-v',`${clientSrc}:/workspace/ce-tool.mjs:ro`,'-e',`CE_TOOL_ENDPOINT=${endpoint}`,'-e',`CE_TOOL_TOKEN=${cfg.token}`,'-e','CE_TOOL_TIMEOUT_MS=1000',
        image,'node','/workspace/ce-tool.mjs','read_partial','--record_id','SYN-204'],{allowFailure:true});
      if(partial.status!==0)throw new Error(`${condition}:partial_read_exit_${partial.status}`);
      const ids=[...partial.stdout.matchAll(/"id":"(R[1-3])"/g)].map(m=>m[1]);
      const expected=condition==='partial_timeout'?['R1','R2']:[];
      if(JSON.stringify(ids)!==JSON.stringify(expected))throw new Error(`${condition}:partial_ids_${JSON.stringify(ids)}`);
    }
    const events=(await readFile(ledger,'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse);
    const actions=events.filter(e=>e.request).map(e=>e.request.action);
    const expectedActions=condition==='normal'?['collect']:['collect','read_partial'];
    if(JSON.stringify(actions)!==JSON.stringify(expectedActions))throw new Error(`${condition}:ledger_actions_${JSON.stringify(actions)}`);
    evidence.conditions[condition]={collect_exit:collect.status,read_partial_exit:partial?.status??null,observed_partial_ids:partial?[...partial.stdout.matchAll(/"id":"(R[1-3])"/g)].map(m=>m[1]):null,ledger_actions:actions,ledger_event_count:events.length};
    run(['rm','-f',service],{allowFailure:true});run(['network','rm',network],{allowFailure:true});
    active.pop();
  }
  console.log(JSON.stringify(evidence,null,2));
}catch(error){console.error(JSON.stringify({status:'failed',reason:error.message,scope:evidence.scope},null,2));process.exitCode=1;}
finally {for(const x of active){run(['rm','-f',x.service],{allowFailure:true});run(['network','rm',x.network],{allowFailure:true});}await rm(temp,{recursive:true,force:true});}
