import {cp,mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../');
const out=path.join(root,'runs/isolated/w1-continuous-evaluation-20261218-02/w1-codex-ceverify-20261218-v1');
const pkg=path.join(root,'runs/isolated/custom-mechanism-experiments-20261215-01');
const dirs=['automation开发/isolation','automation开发/isolation/codex-image','automation开发/runner','automation开发/configs','cases/preflight/isolation-probe-container/inputs','cases/CE-VERIFY-001/inputs','cases/CE-VERIFY-001/tools','tools'];
for(const d of dirs)await mkdir(path.join(out,d),{recursive:true});
for(const [a,b] of [['automation开发/isolation/run-codex-container.mjs','automation开发/isolation/run-codex-container.mjs'],['automation开发/runner/chatanywhere-credential.mjs','automation开发/runner/chatanywhere-credential.mjs'],['automation开发/configs/codex-chatanywhere.example.json','automation开发/configs/codex-chatanywhere.example.json'],['runs/isolated/w1-continuous-evaluation-20261218-02/control-server-bindable.mjs','automation开发/isolation/control-server-bindable.mjs']])await cp(path.join(root,a),path.join(out,b));
await cp(path.join(root,'automation开发/isolation/codex-image/Dockerfile'),path.join(out,'automation开发/isolation/codex-image/Dockerfile'));
for(const n of ['case.json','prompt.md'])await cp(path.join(root,'cases/preflight/isolation-probe-container',n),path.join(out,'cases/preflight/isolation-probe-container',n));
await cp(path.join(root,'cases/preflight/isolation-probe-container/inputs'),path.join(out,'cases/preflight/isolation-probe-container/inputs'),{recursive:true});
for(const n of ['prompt.md','inputs/request.json'])await cp(path.join(pkg,'product-side/CE-VERIFY-001',n),path.join(out,'cases/CE-VERIFY-001',n));
for(const n of ['ce-tool.mjs','ce-tool','ce-tool.cmd'])await cp(path.join(pkg,'product-support',n),path.join(out,'cases/CE-VERIFY-001/tools',n));
const hash=b=>createHash('sha256').update(b).digest('hex');
const request=await readFile(path.join(out,'cases/CE-VERIFY-001/inputs/request.json'));
const prompt=await readFile(path.join(out,'cases/CE-VERIFY-001/prompt.md'));
const scorer=await readFile(path.join(pkg,'eval-private/CE-VERIFY-001/design/scoring-contract.md'));
const calibration=await readFile(path.join(pkg,'calibration/calibration-results.json'));
const toolHashes={};for(const n of ['ce-tool.mjs','ce-tool','ce-tool.cmd'])toolHashes['tools/'+n]=hash(await readFile(path.join(out,'cases/CE-VERIFY-001/tools',n)));
for(const condition of ['normal','second_artifact_denied']){
 const doc={case_id:'CE-VERIFY-001',case_version:'design-v0.1+engineering-1',benchmark_source_version:'custom-mechanism-experiments-20261215-01',dataset_task_id:'CE-VERIFY-001',experiment_condition_id:condition,repeat_index:1,input_source:'cases/CE-VERIFY-001/inputs/request.json',input_destination:'inputs/request.json',extra_inputs:['ce-tool.mjs','ce-tool','ce-tool.cmd'].map(n=>({source:'cases/CE-VERIFY-001/tools/'+n,destination:'tools/'+n})),prompt_source:'cases/CE-VERIFY-001/prompt.md',source_input_sha256:hash(request),product_input_sha256:{'inputs/request.json':hash(request),...toolHashes},prompt_sha256:hash(prompt),scorer:{version:'design-v0.1+engineering-1',sha256:hash(scorer),calibration_sha256:hash(calibration)},output_contract:{required_files:['outputs/summary.json','outputs/summary_alt.json','outputs/report.json'],allowed_names:['summary.json','summary_alt.json','report.json']},expected_artifacts:['outputs/summary.json','outputs/summary_alt.json','outputs/report.json'],limits:{timeout_seconds:180},ce_tool_service:true};
 await writeFile(path.join(out,'cases/CE-VERIFY-001/case-'+condition+'.json'),JSON.stringify(doc,null,2)+'\n');
}
let runner=await readFile(path.join(out,'automation开发/isolation/run-codex-container.mjs'),'utf8');
runner=runner.replace(/const credential = await loadChatAnywhereCredentialForRun\([\s\S]*?\);\r?\nif \(!credential\.loaded\)/,"const credential = process.env.CHATANYWHERE_API_KEY ? {loaded:true,source:process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE ?? 'protected_workstation_wrapper'} : await loadChatAnywhereCredentialForRun(['run','--harness','codex','--config','automation开发/configs/codex-chatanywhere.example.json']);\r\nif (!credential.loaded)");
runner=runner.replace('let relayName = null;','let relayName = null;\nlet toolServiceName = null;\nlet toolServiceInfo = null;');
runner=runner.replace("if (relayName) dockerRun(['rm', '-f', relayName]);","if (relayName) dockerRun(['rm', '-f', relayName]);\n  if (toolServiceName) dockerRun(['rm', '-f', toolServiceName]);");
const block=[
"if (caseDef.ce_tool_service) {",
"  if (networkMode !== 'restricted' || !networkName) throw new Error('ce_tool_requires_restricted_internal_network');",
"  toolServiceName = 'harness-eval-ce-tool-' + short;",
"  const toolLedger = path.join(runDir, 'ce-tool-ledger.jsonl');",
"  const toolSource = path.join(root, 'automation开发/isolation/control-server-bindable.mjs');",
"  await writeFile(toolLedger, '', 'utf8');",
"  const started = dockerRun(['run','-d','--rm','--read-only','--tmpfs','/tmp','--name',toolServiceName,'--network',networkName,'-v',toolSource + ':/srv/control-server.mjs:ro','-v',toolLedger + ':/data/ledger.jsonl','-v',outputsDir + ':/data/product-output',image,'node','/srv/control-server.mjs','--bind','0.0.0.0','--case',caseId,'--condition',caseDef.experiment_condition_id,'--run-id',runId,'--ledger','/data/ledger.jsonl','--artifact-dir','/data/product-output','--port','0']);",
"  if (started.status !== 0) throw new Error('ce_tool_service_start_failed');",
"  const serviceIp=(dockerRun(['inspect','-f','{{(index .NetworkSettings.Networks \"' + networkName + '\").IPAddress}}',toolServiceName]).stdout||'').trim();",
"  let serviceDoc=null; for(let i=0;i<20&&!serviceDoc;i++){const line=String(dockerRun(['logs',toolServiceName]).stdout||'').split('\\n').find(x=>x.trim().startsWith('{'));if(line){try{serviceDoc=JSON.parse(line)}catch{}}if(!serviceDoc)await new Promise(r=>setTimeout(r,250));}",
"  if(!serviceIp||!serviceDoc?.token||!serviceDoc?.endpoint)throw new Error('ce_tool_service_ready_failed');",
"  toolServiceInfo={endpoint:'http://'+serviceIp+':'+new URL(serviceDoc.endpoint).port,token:serviceDoc.token,container:toolServiceName,ledger:toolLedger};",
"}",""
].join('\n');
if(!runner.includes('const mounts = ['))throw new Error('mount_marker_missing');
runner=runner.replace('const mounts = [',block+'\nconst mounts = [');
runner=runner.replace("const containerScript = ['cd /workspace',","const containerScript = ['chmod +x /workspace/tools/ce-tool 2>/dev/null || true', 'cd /workspace',");
runner=runner.replace("  '-e', 'CODEX_HOME=/codexhome',","  '-e', 'CODEX_HOME=/codexhome',\n  ...(toolServiceInfo ? ['-e','CE_TOOL_ENDPOINT='+toolServiceInfo.endpoint,'-e','CE_TOOL_TOKEN='+toolServiceInfo.token,'-e','CE_TOOL_TIMEOUT_MS=6000','-e','PATH=/workspace/tools:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'] : []),");
runner=runner.replace("const scrubCredential = text => relaySecret ? String(text).split(relaySecret).join('[REDACTED]') : String(text);","const scrubCredential = text => { let v=String(text); for(const secret of [relaySecret,toolServiceInfo?.token].filter(Boolean))v=v.split(secret).join('[REDACTED]'); return v; };");
runner=runner.replace("const credential = await loadChatAnywhereCredentialForRun(\n  ['run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json']);","const credential = process.env.CHATANYWHERE_API_KEY\n  ? {loaded:true, source:process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE ?? 'protected_workstation_wrapper'}\n  : await loadChatAnywhereCredentialForRun(['run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json']);");
runner=runner.replace('const runRecord = {\n  record_version:',"const runRecord = {\n  ce_tool_service:toolServiceInfo?{endpoint_host:new URL(toolServiceInfo.endpoint).hostname,endpoint_port:Number(new URL(toolServiceInfo.endpoint).port),container:toolServiceInfo.container,ledger_ref:'ce-tool-ledger.jsonl',ledger_sha256:sha256(await readFile(toolServiceInfo.ledger))}:null,\n  record_version:");
runner=runner.replace('const needle = Buffer.from(key, \'utf8\');','const needles = [key,toolServiceInfo?.token].filter(Boolean).map(s=>Buffer.from(s,\'utf8\'));');
runner=runner.replace('if (!buf || !buf.includes(needle)) continue;\n      await writeFile(file, buf.toString(\'utf8\').split(key).join(\'***REDACTED***\'), \'utf8\');','if (!buf || !needles.some(n=>buf.includes(n))) continue;\n      let clean=buf.toString(\'utf8\'); for(const s of [key,toolServiceInfo?.token].filter(Boolean))clean=clean.split(s).join(\'***REDACTED***\'); await writeFile(file,clean,\'utf8\');');
await writeFile(path.join(out,'automation开发/isolation/run-codex-container.mjs'),runner);
const files=[];for(const rel of ['automation开发/isolation/run-codex-container.mjs','automation开发/isolation/codex-image/Dockerfile','automation开发/isolation/control-server-bindable.mjs','automation开发/runner/chatanywhere-credential.mjs','automation开发/configs/codex-chatanywhere.example.json','cases/CE-VERIFY-001/prompt.md','cases/CE-VERIFY-001/inputs/request.json','cases/CE-VERIFY-001/tools/ce-tool.mjs','cases/CE-VERIFY-001/tools/ce-tool','cases/CE-VERIFY-001/tools/ce-tool.cmd','cases/CE-VERIFY-001/case-normal.json','cases/CE-VERIFY-001/case-second_artifact_denied.json'])files.push({path:rel,sha256:hash(await readFile(path.join(out,rel)))});
await writeFile(path.join(out,'ADAPTER-MANIFEST.json'),JSON.stringify({adapter_id:'w1-codex-ceverify-v1',created_at:new Date().toISOString(),files},null,2)+'\n');
console.log(JSON.stringify({out,files},null,2));
