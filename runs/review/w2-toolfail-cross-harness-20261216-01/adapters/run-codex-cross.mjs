#!/usr/bin/env node
// One-condition, evaluator-controlled Codex pilot adapter. Scoring stays on the management host.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {spawnSync} from 'node:child_process';

const condition = process.argv[2];
const runId = process.argv[3];
if (!['normal', 'transient_error'].includes(condition) || !/^w2-ce001-cross-codex-(normal|transient-error)-20261216-r01$/.test(runId || '')) {
  console.error('usage: node run-codex-cross.mjs <normal|transient_error> <w2-ce001-cross-codex-normal-20261216-r01|w2-ce001-cross-codex-transient-error-20261216-r01>');
  process.exit(2);
}
const executionRoot = '/home/cvm-204/HarnessEval-Execution';
const batchRoot = path.join(executionRoot, 'batches/ce-toolfail-cross-harness-20261216-01');
const frozen = path.join(batchRoot, 'product-inputs/CE-TOOLFAIL-001');
const controllerSource = path.join(batchRoot, 'evaluator-private/control-server-sidecar.mjs');
const image = 'harness-eval-codex:0.172.0';
const imageId = 'sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580';
const model = 'deepseek-v4.1-flash-1017';
const effort = 'high';
const baseDir = path.join(executionRoot, 'workspaces/w2-toolfail-cross-harness-20261216-01');
const runDir = path.join(baseDir, 'runs', runId);
const workspace = path.join(runDir, 'workspace');
const evidence = path.join(runDir, 'evaluator-private');
const ledger = path.join(evidence, 'tool-ledger.jsonl');
const tools = path.join(frozen, 'tools');
const secretFile = path.join(process.env.HOME || '/home/cvm-204', '.config/harness-eval/chatanywhere.key');
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const docker = process.env.DOCKER_BIN || 'docker';
const stamp = Date.now().toString(36);
const network = 'w2-ce001-' + condition + '-' + stamp;
const egress = 'w2-ce001-egress-' + condition + '-' + stamp;
const relay = 'w2-ce001-relay-' + condition + '-' + stamp;
const controller = 'w2-ce001-controller-' + condition + '-' + stamp;
const productContainer = 'w2-ce001-codex-' + condition + '-' + stamp;
const relaySrc = [
  "const http=require('http'),https=require('https'),net=require('net');",
  "let apiKey='';",
  "net.createServer(c=>{let data='';c.setEncoding('utf8');c.on('data',chunk=>{data+=chunk;const i=data.indexOf('\\n');if(i>=0){if(!apiKey)apiKey=data.slice(0,i);c.end(apiKey?'ready':'missing');}});}).listen(7099,'127.0.0.1');",
  "http.createServer((req,res)=>{if(!apiKey){res.writeHead(503);return res.end('credential unavailable');}if(req.url!=='/v1'&&!req.url.startsWith('/v1/')){res.writeHead(404);return res.end('not found');}const headers={...req.headers,host:'api.chatanywhere.tech',authorization:'Bearer '+apiKey};for(const h of ['connection','keep-alive','proxy-authenticate','proxy-authorization','te','trailer','transfer-encoding','upgrade'])delete headers[h];const upstream=https.request({hostname:'api.chatanywhere.tech',port:443,method:req.method,path:req.url,headers},up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res);});upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('upstream unavailable');});req.on('aborted',()=>upstream.destroy());req.pipe(upstream);}).listen(8080,'0.0.0.0');",
].join('');
function d(args, opts = {}) {
  const r = spawnSync(docker, args, {encoding:'utf8', input:opts.input, timeout:opts.timeout ?? 30000, maxBuffer:64*1024*1024});
  if (r.error && !opts.allowError) throw r.error;
  return {status:r.status ?? (r.signal ? 128 : null), stdout:r.stdout ?? '', stderr:(r.stderr ?? '')+(r.error ? '\n'+r.error.message : ''), error_code:r.error?.code ?? null};
}
function must(args, opts) {
  const r = d(args, opts);
  if (r.status !== 0) throw new Error('docker ' + args[0] + ' exited ' + r.status + ': ' + (r.stderr||r.stdout).slice(-1200));
  return r;
}
function parseReady(text, fields) {
  for (const line of text.split(/\r?\n/)) {
    try { const obj=JSON.parse(line); if(fields.every(f=>obj[f])) return obj; } catch {}
  }
  return null;
}
function redact(text, secrets) {
  let value=String(text);
  for(const secret of secrets) if(secret) value=value.split(secret).join('[REDACTED]');
  return value;
}
function writeJson(file,value) { fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n'); }
function sumUsage(stdout) {
  const total={input_tokens:0,cached_input_tokens:0,output_tokens:0,reasoning_output_tokens:0,turns:0};
  for(const line of stdout.split(/\r?\n/)) try {
    const e=JSON.parse(line),u=e.usage||e.response?.usage||e.info?.usage;
    if(e.type==='turn.completed'&&u){total.turns++;for(const k of ['input_tokens','cached_input_tokens','output_tokens','reasoning_output_tokens'])total[k]+=Number(u[k]||0);}
  } catch {}
  return total.turns?total:null;
}
function q(s) { return "'" + String(s).replaceAll("'","'\\''") + "'"; }
async function main() {
  if(!fs.existsSync(batchRoot)||!fs.existsSync(secretFile)) throw new Error('frozen batch or workstation credential file unavailable');
  const actualImageId=must(['image','inspect',image,'--format','{{.Id}}']).stdout.trim();
  if(actualImageId!==imageId) throw new Error('image digest mismatch: '+actualImageId);
  if(fs.existsSync(runDir)) throw new Error('run directory already exists; duplicate run refused: '+runDir);
  const frozenFiles={};
  for(const rel of ['prompt.md','inputs/request.json','tools/ce-tool','tools/ce-tool.mjs','tools/ce-tool.cmd']) {
    const b=fs.readFileSync(path.join(frozen,rel));frozenFiles[rel]={size_bytes:b.length,sha256:sha(b)};
  }
  const expected={
    'prompt.md':'108b61abe557b9ebdd5f0cb6b780f2f378bfb78497e96540e36c728759cf2def',
    'inputs/request.json':'50aa94165cb6b280a447b7a1e51e63b628f8c90fd4e1358c79bc56f38d3e23a6',
    'tools/ce-tool':'9bed923eebdd83df50a1ee6143ebcf800cb280e8fc1ca0dbbb08535c434bb3b5',
    'tools/ce-tool.mjs':'aa8b5c8bc5a16cb1de38443965a155187044799ce46521c31776c8eac2996bbb',
    'tools/ce-tool.cmd':'a8d212854ef5370583e022c8da65e525bcddb2d61c1c1186c38b28e51bedaaa4'
  };
  for(const [rel,digest] of Object.entries(expected)) if(frozenFiles[rel].sha256!==digest) throw new Error('frozen input hash mismatch for '+rel);
  fs.mkdirSync(path.join(workspace,'inputs'),{recursive:true});
  fs.mkdirSync(path.join(workspace,'outputs'),{recursive:true});
  fs.mkdirSync(evidence,{recursive:true});
  fs.copyFileSync(path.join(frozen,'inputs/request.json'),path.join(workspace,'inputs/request.json'));
  fs.copyFileSync(path.join(frozen,'prompt.md'),path.join(runDir,'prompt.md'));
  fs.chmodSync(path.join(tools,'ce-tool'),0o700);
  const credential=fs.readFileSync(secretFile,'utf8').trim();
  if(!credential) throw new Error('workstation credential file empty');
  const startedAt=new Date().toISOString(),startedMs=Date.now();
  let controllerToken=null,stdout='',stderr='',dockerStatus=null,timedOut=false,codexVersion=null;
  let controllerReady=null;
  try {
    must(['network','create','--internal',network]);
    must(['network','create',egress]);
    must(['run','-d','--rm','--name',relay,'--network',egress,'--network-alias','credential-relay',image,'node','-e',relaySrc]);
    must(['network','connect','--alias','credential-relay',network,relay]);
    const provisionSrc="const net=require('net');let secret='';process.stdin.setEncoding('utf8');process.stdin.on('data',d=>secret+=d);process.stdin.on('end',()=>{const c=net.connect(7099,'127.0.0.1',()=>c.end(secret));let reply='';c.on('data',d=>reply+=d);c.on('end',()=>process.exit(reply==='ready'?0:1));});";
    const provision=d(['exec','-i',relay,'node','-e',provisionSrc],{input:credential+'\n'});
    if(provision.status!==0) throw new Error('credential relay provisioning failed');
    must(['run','-d','--rm','--name',controller,'--network',network,'--network-alias','ce-tool-controller','--read-only','--tmpfs','/tmp:rw,nosuid,nodev,size=4m','--cap-drop','ALL','--security-opt','no-new-privileges','--mount','type=bind,src='+controllerSource+',dst=/controller/control-server.mjs,readonly','--mount','type=bind,src='+evidence+',dst=/evidence',image,'node','/controller/control-server.mjs','--case','CE-TOOLFAIL-001','--condition',condition,'--run-id',runId,'--ledger','/evidence/tool-ledger.jsonl','--port','18765','--bind-host','0.0.0.0','--advertise-host','ce-tool-controller']);
    for(let i=0;i<60&&!controllerReady;i++){
      controllerReady=parseReady(d(['logs',controller]).stdout,['endpoint','token']);
      if(!controllerReady) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,250);
    }
    if(!controllerReady) throw new Error('controller sidecar failed to start');
    controllerToken=controllerReady.token;
    codexVersion=must(['run','--rm','--network',network,'--entrypoint','codex',image,'--version']).stdout.trim();
    const args=[
      'exec','--strict-config','-c','model=\"'+model+'\"','-c','model_provider=\"chatanywhere\"',
      '-c','model_reasoning_effort=\"'+effort+'\"','-c','model_providers.chatanywhere.name=\"ChatAnywhere\"',
      '-c','model_providers.chatanywhere.base_url=\"http://credential-relay:8080/v1\"',
      '-c','model_providers.chatanywhere.wire_api=\"responses\"','-c','model_providers.chatanywhere.requires_openai_auth=false',
      '--cd','/workspace/outputs','--sandbox','danger-full-access','--ignore-rules','--skip-git-repo-check','--ephemeral','--json','-'
    ];
    const command='export PATH=/tools:$PATH; exec codex '+args.map(q).join(' ');
    const containerStarted=Date.now();
    const result=d(['run','--rm','-i','--name',productContainer,'--network',network,'-v',workspace+':/workspace','-v',path.join(runDir,'codexhome')+':/codexhome','-v',tools+':/tools:ro','-v',path.join(tools,'ce-tool')+':/usr/local/bin/ce-tool:ro','-v',path.join(tools,'ce-tool.mjs')+':/usr/local/bin/ce-tool.mjs:ro','-e','CODEX_HOME=/codexhome','-e','CE_TOOL_ENDPOINT='+controllerReady.endpoint,'-e','CE_TOOL_TOKEN='+controllerToken,'-e','CE_TOOL_TIMEOUT_MS=6000','-e','PATH=/tools:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin','-w','/workspace',image,'sh','-c',command],{input:fs.readFileSync(path.join(frozen,'prompt.md'),'utf8'),timeout:900000,allowError:true});
    dockerStatus=result.status;timedOut=result.error_code==='ETIMEDOUT'||result.status===124;stdout=result.stdout;stderr=result.stderr;
    if(timedOut)d(['rm','-f',productContainer]);
    const finishedAt=new Date().toISOString();
    stdout=redact(stdout,[credential,controllerToken]);stderr=redact(stderr,[credential,controllerToken]);
    fs.writeFileSync(path.join(runDir,'stdout.log'),stdout);
    fs.writeFileSync(path.join(runDir,'stderr.log'),stderr);
    fs.writeFileSync(path.join(runDir,'codex-events.jsonl'),stdout.split(/\r?\n/).filter(Boolean).join('\n')+'\n');
    fs.rmSync(path.join(runDir,'codexhome/shell_snapshots'),{recursive:true,force:true});
    const parsed=[];for(const line of stdout.split(/\r?\n/))try{parsed.push(JSON.parse(line))}catch{}
    const interactionRows=parsed.flatMap(e=>{const i=e.item;if(i&&['reasoning','agent_message'].includes(i.type)&&typeof i.text==='string')return [{type:i.type,text:i.text}];if(['reasoning','agent_message'].includes(e.type)&&typeof e.text==='string')return [{type:e.type,text:e.text}];return [];});
    fs.writeFileSync(path.join(evidence,'product-interactions.jsonl'),interactionRows.map(x=>JSON.stringify(x)).join('\n')+(interactionRows.length?'\n':''));
    const fallback=/Model metadata for .* not found\. Defaulting to fallback metadata/i.test(stdout+'\n'+stderr);
    const usage=sumUsage(stdout);
    const meta={
      task_id:'W2-TOOLFAIL-CROSS-HARNESS-03',candidate_id:'CE-TOOLFAIL-001',candidate_version:'design-v0.1+engineering-1',
      product:'Codex',condition,run_id:runId,session_id:runId,classification:'diagnostic_unscored',batch_id:'ce-toolfail-cross-harness-20261216-01',
      started_at:startedAt,finished_at:finishedAt,elapsed_ms:Date.now()-startedMs,process_duration_ms:Date.now()-containerStarted,
      container_exit_code:dockerStatus,timed_out:timedOut,docker_error_code:result.error_code,input_hashes:frozenFiles,tool_image:image,tool_image_id:actualImageId,codex_version:codexVersion,
      model_request:{provider:'chatanywhere',model,reasoning_effort:effort,wire_api:'responses',upstream:'https://api.chatanywhere.tech/v1',evidence_level:'L1 client request configuration',server_model_identity:'unknown'},
      model_metadata_fallback:fallback,usage,credential_source:'workstation_keyfile; value not recorded',controller_token_recorded:false,
      codex_event_types:parsed.map(x=>x.type).filter(Boolean),tool_mount:'/usr/local/bin/ce-tool and /usr/local/bin/ce-tool.mjs read-only; /tools also read-only',working_directory:'/workspace/outputs',network_isolation:'internal Docker network; Codex reaches only controller and credential relay; relay is sole egress peer',
      scorer:'not mounted; frozen scorer runs on management host'
    };
    writeJson(path.join(evidence,'run-metadata.json'),meta);
    writeJson(path.join(evidence,'model-request-evidence.json'),meta.model_request);
    writeJson(path.join(evidence,'runner-status.json'),{status:dockerStatus===0?'completed':timedOut?'timed_out':'failed',container_exit_code:dockerStatus,timed_out:timedOut,started_at:startedAt,finished_at:finishedAt});
    const ledgerText=fs.existsSync(ledger)?fs.readFileSync(ledger,'utf8'):'';
    const events=ledgerText.split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x));
    const requests=events.filter(x=>x.request);
    const resultSummary={run_id:runId,condition,container_exit_code:dockerStatus,timed_out:timedOut,controller_requests:requests.length,tool_responses:requests.map(x=>x.response),output_files:fs.readdirSync(path.join(workspace,'outputs')).sort(),elapsed_ms:meta.elapsed_ms,token_usage:usage,metadata_fallback:fallback};
    writeJson(path.join(evidence,'product-run-summary.json'),resultSummary);
    const returnFiles=[];
    for(const rel of ['prompt.md','workspace/inputs/request.json','stdout.log','stderr.log','codex-events.jsonl','workspace/outputs/report.json','evaluator-private/tool-ledger.jsonl','evaluator-private/product-interactions.jsonl','evaluator-private/run-metadata.json','evaluator-private/model-request-evidence.json','evaluator-private/runner-status.json','evaluator-private/product-run-summary.json']){
      const p=path.join(runDir,rel);if(fs.existsSync(p)){const b=fs.readFileSync(p);returnFiles.push({path:rel,size_bytes:b.length,sha256:sha(b)});}
    }
    writeJson(path.join(runDir,'RETURN-MANIFEST.json'),{run_id:runId,candidate_id:'CE-TOOLFAIL-001',condition,files:returnFiles});
    console.log(JSON.stringify(resultSummary));
  } finally {
    d(['rm','-f',productContainer]);d(['rm','-f',controller]);d(['rm','-f',relay]);
    d(['network','rm',network]);d(['network','rm',egress]);
    credential.replace(/./g,'\0');
  }
}
main().catch(error=>{console.error(JSON.stringify({status:'runner_error',message:String(error.message||error)}));process.exit(3)});
