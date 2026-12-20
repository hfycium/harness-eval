import fs from 'node:fs';
const srcPath=new URL('./run-dsh-container-base.mjs',import.meta.url);
let s=fs.readFileSync(srcPath,'utf8').replaceAll('\r\n','\n');
function once(before,after){const n=s.split(before).length-1;if(n!==1)throw new Error(`patch anchor count ${n}: ${before.slice(0,100)}`);s=s.replace(before,after);}
once("const preflight = flag('--preflight');",`const preflight = flag('--preflight');
const ceCondition = value('--ce-condition', null);
const ceControllerSource = value('--ce-controller', null);
const ceToolDir = value('--ce-tool-dir', null);
const ceS4Ref = value('--ce-s4-ref', null);
if (!preflight && (ceCondition || ceControllerSource || ceToolDir) && (!['normal','transient_error'].includes(ceCondition) || !ceControllerSource || !ceToolDir)) {
  console.error(JSON.stringify({status:'blocked',reason:'incomplete_ce001_adapter_config'})); process.exit(2);
}`);
once('let relayIp = null;','let relayIp = null;\nlet ceControllerName = null;\nlet ceControllerToken = null;\nlet ceToolEndpoint = null;\nlet ceEvidenceDir = null;');
once('if (relayName) dockerRun([\'rm\', \'-f\', relayName]);','if (ceControllerName) dockerRun([\'rm\', \'-f\', ceControllerName]);\n  if (relayName) dockerRun([\'rm\', \'-f\', relayName]);');
once('if (!preflight && !preflightRef) {','if (!preflight && !preflightRef && !(ceCondition && ceS4Ref)) {');
once('if (!preflight) {','if (!preflight && ceCondition) {\n  if (!/^s4-probe-[A-Za-z0-9._-]+$/.test(ceS4Ref||\'\')) { console.error(JSON.stringify({status:\'blocked\',reason:\'missing_ce_s4_probe_ref\'})); process.exit(2); }\n  const proofRoot=\'/home/cvm-204/HarnessEval-Execution/results/ce-toolfail-cross-harness-20261216-01\';\n  const proofPath=path.resolve(proofRoot,ceS4Ref,\'s4-result.json\');\n  if(!proofPath.startsWith(proofRoot+path.sep)) { console.error(JSON.stringify({status:\'blocked\',reason:\'ce_s4_probe_outside_results_root\'})); process.exit(2); }\n  let proof; try { proof=JSON.parse(await readFile(proofPath,\'utf8\')); } catch { console.error(JSON.stringify({status:\'blocked\',reason:\'ce_s4_probe_unavailable\'})); process.exit(2); }\n  const expected=[\'codex:normal\',\'codex:transient_error\',\'dsh:normal\',\'dsh:transient_error\'];\n  const cells=(proof.cells||[]).map(x=>x.product+\':\'+x.condition);\n  if(proof.status!==\'pass\'||expected.some(x=>!cells.includes(x))||(proof.cells||[]).some(x=>!x.passed)) { console.error(JSON.stringify({status:\'blocked\',reason:\'ce_s4_probe_not_passed\'})); process.exit(2); }\n}\nif (!preflight && !ceCondition) {');
once('preflight_ref: preflight ? runId : preflightRef,','preflight_ref: preflight ? runId : (ceCondition ? ceS4Ref : preflightRef),');
once('const mounts = [',`if (!preflight && ceCondition) {
  if (networkMode !== 'restricted') throw new Error('CE001 requires restricted internal network');
  ceEvidenceDir = path.join(runDir, 'evaluator-private');
  await mkdir(ceEvidenceDir, {recursive:true});
  ceControllerName = \`w2-ce001-dsh-controller-\${short}\`;
  const cImage='harness-eval-codex:0.172.0';
  const cImageId=(dockerRun(['image','inspect',cImage,'--format','{{.Id}}']).stdout??'').trim();
  if(cImageId!=='sha256:35d643e49bbf61fb6b4e40502b4d6e712ed06c152011065af51b29424cc73580') throw new Error('CE001 controller image digest mismatch');
  const cStart=dockerRun(['run','-d','--rm','--name',ceControllerName,'--network',networkName,'--network-alias','ce-tool-controller','--read-only','--tmpfs','/tmp:rw,nosuid,nodev,size=4m','--cap-drop','ALL','--security-opt','no-new-privileges','--mount',\`type=bind,src=\${ceControllerSource},dst=/controller/control-server.mjs,readonly\`,'--mount',\`type=bind,src=\${ceEvidenceDir},dst=/evidence\`,cImage,'node','/controller/control-server.mjs','--case','CE-TOOLFAIL-001','--condition',ceCondition,'--run-id',runId,'--ledger','/evidence/tool-ledger.jsonl','--port','18765','--bind-host','0.0.0.0','--advertise-host','ce-tool-controller']);
  if(cStart.status!==0) throw new Error('CE001 controller start failed: '+(cStart.stderr??'').slice(-500));
  for(let i=0;i<60&&!ceToolEndpoint;i++){const logs=dockerRun(['logs',ceControllerName]).stdout??'';for(const line of logs.split(/\\r?\\n/)){try{const o=JSON.parse(line);if(o.endpoint&&o.token){ceToolEndpoint=o.endpoint;ceControllerToken=o.token;break;}}catch{}}if(!ceToolEndpoint)await new Promise(r=>setTimeout(r,250));}
  if(!ceToolEndpoint) throw new Error('CE001 controller did not publish ready endpoint');
}

const mounts = [`);
once('  `${patchFile}:/seed/patch.yml:ro`,','  `${patchFile}:/seed/patch.yml:ro`,\n  ...(ceCondition ? [`${path.join(ceToolDir,\'ce-tool\')}:/usr/local/bin/ce-tool:ro`, `${path.join(ceToolDir,\'ce-tool.mjs\')}:/usr/local/bin/ce-tool.mjs:ro`] : []),');
once("  '-e', 'DSH_RELAY_AUTH_PLACEHOLDER=relay-managed',","  '-e', 'DSH_RELAY_AUTH_PLACEHOLDER=relay-managed',\n  ...(ceCondition ? ['-e', `CE_TOOL_ENDPOINT=${ceToolEndpoint}`, '-e', `CE_TOOL_TOKEN=${ceControllerToken}`, '-e', 'CE_TOOL_TIMEOUT_MS=6000'] : []),");
once("const dshEvents = stdout.split('\\n').map(line => {","const dshEvents = stdout.split('\\n').map(line => {");
once('const verification = deriveDshVerification({','if (ceCondition && ceEvidenceDir) {\n  const interactionRows=dshEvents.filter(e=>[\'thinking\',\'assistant_message\',\'message\'].includes(e.type)).map(e=>({type:e.type,text:e.text??e.message??e.content??\'\'}));\n  await writeFile(path.join(ceEvidenceDir,\'product-interactions.jsonl\'),interactionRows.map(x=>JSON.stringify(x)).join(\'\\n\')+(interactionRows.length?\'\\n\':\'\'),\'utf8\');\n}\nconst verification = deriveDshVerification({');
once("  const key = relaySecret;\n  let redactedFiles = 0;\n  if (key) {\n    const needle = Buffer.from(key, 'utf8');\n    for (const file of await walkFiles(runDir)) {\n      const info = await stat(file).catch(() => null);\n      if (!info || info.size > 32 * 1024 * 1024) continue;\n      const buf = await readFile(file).catch(() => null);\n      if (!buf || !buf.includes(needle)) continue;\n      await writeFile(file, buf.toString('utf8').split(key).join('***REDACTED***'), 'utf8');\n      redactedFiles += 1;\n    }\n  }","  const secrets = [relaySecret, ceControllerToken].filter(Boolean);\n  let redactedFiles = 0;\n  for (const secret of secrets) {\n    const needle = Buffer.from(secret, 'utf8');\n    for (const file of await walkFiles(runDir)) {\n      const info = await stat(file).catch(() => null);\n      if (!info || info.size > 32 * 1024 * 1024) continue;\n      const buf = await readFile(file).catch(() => null);\n      if (!buf || !buf.includes(needle)) continue;\n      await writeFile(file, buf.toString('utf8').split(secret).join('***REDACTED***'), 'utf8');\n      redactedFiles += 1;\n    }\n  }");
once("await writeFile(path.join(runDir, 'trace.json'), JSON.stringify({","await writeFile(path.join(runDir, 'trace.json'), JSON.stringify({");
once("cleanupNetwork();\n\nconst summary = {","if (ceCondition) {\n  const files=[];\n  for (const rel of ['run.json','trace.json','stdout.log','stderr.log','events.jsonl','prompt.md','case.json','workspace/inputs/request.json','workspace/outputs/report.json','evaluator-private/tool-ledger.jsonl','evaluator-private/product-interactions.jsonl']) {\n    const f=path.join(runDir,rel);try{const b=await readFile(f);files.push({path:rel,size_bytes:b.length,sha256:sha256(b)});}catch{}\n  }\n  await writeFile(path.join(runDir,'RETURN-MANIFEST.json'),JSON.stringify({candidate_id:'CE-TOOLFAIL-001',condition:ceCondition,run_id:runId,files},null,2)+'\\n','utf8');\n}\ncleanupNetwork();\n\nconst summary = {");
fs.writeFileSync(new URL('./run-dsh-ce001.mjs',import.meta.url),s);
console.log('patched',s.length);
