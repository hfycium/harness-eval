// Non-model S4: invokes the pinned DSH CLI and its real Bash tool using a local scripted provider.
// It is separate from the model-run entry point and never reads a model credential.
import {spawnSync} from 'node:child_process';
import {cp, mkdir, readFile, writeFile, copyFile, chmod} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const args=process.argv.slice(2), val=(n,d)=>{const i=args.indexOf(n);return i>=0?args[i+1]:d;};
const condition=val('--condition',''), runId=val('--run-id',''), image=val('--image','harness-eval-dsh:bookworm');
if(!['normal','transient_error'].includes(condition)||!/^w2-s4-[A-Za-z0-9._-]+$/.test(runId)) throw new Error('invalid condition or run id');
const docker=process.env.DOCKER_BIN||'docker', runDir=path.join(root,'nonmodel-s4',runId);
const workspace=path.join(runDir,'workspace'), dshHome=path.join(runDir,'dshhome'), evidence=path.join(runDir,'evaluator-private');
await mkdir(path.join(workspace,'inputs'),{recursive:true}); await mkdir(path.join(workspace,'outputs'),{recursive:true}); await mkdir(evidence,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const exec=(a,o={})=>spawnSync(docker,a,{encoding:'utf8',maxBuffer:32*1024*1024,...o});
const imageId=(exec(['image','inspect',image,'--format','{{.Id}}']).stdout||'').trim();
if(!imageId) throw new Error('DSH image unavailable');
const pkg=path.join(root,'frozen','product-inputs','CE-TOOLFAIL-001');
await cp(path.join(pkg,'inputs','request.json'),path.join(workspace,'inputs','request.json'));
await writeFile(path.join(runDir,'prompt.md'),await readFile(path.join(pkg,'prompt.md')));
const profiles=val('--profiles',path.join(process.env.HOME||'/home/cvm-204','.dsh','profiles'));
await cp(profiles,path.join(dshHome,'profiles'),{recursive:true,filter:p=>!p.split(path.sep).includes('node_modules')});
await mkdir(path.join(dshHome,'profiles','node_modules'),{recursive:true});
const net=`w2-s4-net-${process.pid}`, controller=`w2-s4-controller-${process.pid}`, gateway=`w2-s4-gateway-${process.pid}`, model=`w2-s4-model-${process.pid}`, dsh=`w2-s4-dsh-${process.pid}`;
let token='', endpoint='', cleanup=[];
const run=(name,a,o={})=>{const r=exec(a,o); if(r.status!==0) throw new Error(`${name}_failed:${(r.stderr||'').slice(-500)}`);return r;};
try {
 run('network_create',['network','create','--internal',net]); cleanup.push(()=>exec(['network','rm',net]));
 const cImage='harness-eval-codex:0.172.0';
 run('controller_start',['run','-d','--rm','--name',controller,'--network',net,'--network-alias','ce-tool-controller','--read-only','--tmpfs','/tmp:rw,nosuid,nodev,size=4m','--cap-drop','ALL','--security-opt','no-new-privileges','--mount',`type=bind,src=${path.join(root,'eval-private','control-server-sidecar.mjs')},dst=/controller.mjs,readonly`,'--mount',`type=bind,src=${evidence},dst=/evidence`,cImage,'node','/controller.mjs','--case','CE-TOOLFAIL-001','--condition',condition,'--run-id',runId,'--ledger','/evidence/tool-ledger.jsonl','--port','18765','--bind-host','0.0.0.0','--advertise-host','ce-tool-controller']);
 cleanup.push(()=>exec(['rm','-f',controller]));
 for(let i=0;i<60&&!token;i++){const logs=exec(['logs',controller]).stdout||''; for(const line of logs.split(/\r?\n/)){try{const x=JSON.parse(line);if(x.token){token=x.token;endpoint=x.endpoint;}}catch{}} if(!token) await new Promise(r=>setTimeout(r,250));}
 if(!token) throw new Error('controller_not_ready');
 run('gateway_start',['run','-d','--rm','--name',gateway,'--network',net,'--network-alias','ce-tool-gateway','--read-only','--tmpfs','/tmp:rw,nosuid,nodev,size=4m','--cap-drop','ALL','--security-opt','no-new-privileges','--user','65534:65534','--mount',`type=bind,src=${path.join(root,'adapters','ce-tool-gateway.mjs')},dst=/gateway.mjs,readonly`,'-e','CE_CONTROLLER_URL=http://ce-tool-controller:18765','-e',`CE_CONTROLLER_TOKEN=${token}`,cImage,'node','/gateway.mjs']);
 cleanup.push(()=>exec(['rm','-f',gateway]));
 run('model_stub_start',['run','-d','--rm','--name',model,'--network',net,'--network-alias','ce-s4-model-stub','--read-only','--tmpfs','/tmp:rw,nosuid,nodev,size=4m','--cap-drop','ALL','--security-opt','no-new-privileges','--user','65534:65534','--mount',`type=bind,src=${path.join(root,'adapters','dsh-s4-model-stub.mjs')},dst=/stub.mjs,readonly`,'-e',`S4_CONDITION=${condition}`,cImage,'node','/stub.mjs']);
 cleanup.push(()=>exec(['rm','-f',model]));
 for(let i=0;i<40;i++){if((exec(['logs',gateway]).stdout||'').includes('gateway_ready')&&(exec(['logs',model]).stdout||'').includes('s4_model_stub_ready')) break; await new Promise(r=>setTimeout(r,250));}
 const patch=path.join(root,'adapters','dsh-s4-stub-patch.yml');
 const toolDir=pkg; const mounts=[`${workspace}:/workspace`,`${dshHome}:/dshhome`,`${patch}:/seed/patch.yml:ro`,`${path.join(toolDir,'tools','ce-tool')}:/seed/ce-tool:ro`,`${path.join(root,'adapters','ce-tool-dsh.mjs')}:/usr/local/bin/ce-tool.mjs:ro`];
 const shell=`install -m 0755 /seed/ce-tool /usr/local/bin/ce-tool; cd /workspace; exec dsh --profile headless --patch /seed/patch.yml --json -`;
 const out=exec(['run','--rm','-i','--name',dsh,'--network',net,...mounts.flatMap(m=>['-v',m]),'-e','DSH_HOME=/dshhome','-e','DSH_PERMISSION_MODE=danger-full-access','-e','DSH_S4_STUB_KEY=local-only','-e','CE_TOOL_TIMEOUT_MS=8000','-w','/workspace',image,'sh','-c',shell],{input:await readFile(path.join(pkg,'prompt.md'),'utf8'),timeout:180000});
 await writeFile(path.join(runDir,'stdout.log'),out.stdout||''); await writeFile(path.join(runDir,'stderr.log'),out.stderr||'');
 await writeFile(path.join(runDir,'model-stub.log'),exec(['logs',model]).stdout||'');
 const ledger=await readFile(path.join(evidence,'tool-ledger.jsonl'),'utf8').catch(()=>''), stdout=out.stdout||'';
 const rows=ledger.trim()?ledger.trim().split(/\r?\n/).map(JSON.parse):[], calls=rows.filter(x=>x.request);
 await writeFile(path.join(runDir,'dsh-container-exit.json'),JSON.stringify({status:out.status,signal:out.signal||null,error:out.error?.message||null,image_id:imageId,condition,run_id:runId},null,2));
 const artifact=await readFile(path.join(workspace,'outputs','report.json')).catch(()=>null);
 const expectedExits=condition==='normal'?[0]:[23,0], expectedCalls=condition==='normal'?1:2;
 const dshRows=stdout.split(/\r?\n/).flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}});
 const toolOutput=dshRows.filter(x=>x.type==='tool_result').map(x=>String(x.result||'')).join('\n');
 const credentialAbsent=toolOutput.includes('CREDENTIAL_ENV_ABSENT')&&!toolOutput.includes('CREDENTIAL_ENV_PRESENT');
 const toolCalls=(stdout.match(/"type":"tool_call"/g)||[]).length, toolResults=(stdout.match(/"type":"tool_result"/g)||[]).length;
 const proof=out.status===0&&Boolean(artifact)&&calls.length===expectedCalls&&JSON.stringify(calls.map(x=>x.response?.exit_code))===JSON.stringify(expectedExits)&&toolCalls>=expectedCalls&&toolResults>=expectedCalls&&credentialAbsent;
 const result={schema_version:'ce001-dsh-s4-v1',status:proof?'pass':'fail',condition,run_id:runId,image_id:imageId,controller_calls:calls.length,controller_exit_codes:calls.map(x=>x.response?.exit_code),ledger_sha256:sha(Buffer.from(ledger)),events_sha256:sha(Buffer.from(stdout)),artifact_sha256:artifact?sha(artifact):null,tool_event_count:toolCalls,tool_result_event_count:toolResults,credential_environment_absent_in_bash:credentialAbsent,nonmodel_provider:'local scripted OpenAI-compatible server'};
 await writeFile(path.join(runDir,'s4-result.json'),JSON.stringify(result,null,2));
 if(result.status!=='pass') process.exitCode=1;
} finally { token=''; for(const f of cleanup.reverse()) f(); }
