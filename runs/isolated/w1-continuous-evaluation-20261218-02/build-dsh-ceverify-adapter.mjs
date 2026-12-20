import {cp, mkdir, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../');
const base = path.resolve(root, 'runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-e7-20261218-v1');
const out = path.resolve(root, 'runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-ceverify-20261218-v1');
await mkdir(path.join(out, 'automation开发/isolation'), {recursive:true});
await mkdir(path.join(out, 'automation开发/runner'), {recursive:true});
await mkdir(path.join(out, 'automation开发/configs'), {recursive:true});
await mkdir(path.join(out, 'automation开发/isolation/dsh-image'), {recursive:true});
await mkdir(path.join(out, 'cases/preflight'), {recursive:true});
await mkdir(path.join(out, 'tools'), {recursive:true});
await cp(path.join(base,'automation开发/isolation/run-dsh-container.mjs'), path.join(out,'automation开发/isolation/run-dsh-container.mjs'));
await cp(path.join(base,'automation开发/isolation/dsh-verification.mjs'), path.join(out,'automation开发/isolation/dsh-verification.mjs'));
await cp(path.join(base,'automation开发/runner/chatanywhere-credential.mjs'), path.join(out,'automation开发/runner/chatanywhere-credential.mjs'));
await cp(path.join(base,'automation开发/configs/dsh.chatanywhere-high.patch.yml'), path.join(out,'automation开发/configs/dsh.chatanywhere-high.patch.yml'));
await cp(path.join(base,'automation开发/isolation/dsh-image/Dockerfile'), path.join(out,'automation开发/isolation/dsh-image/Dockerfile'));
await cp(path.join(base,'cases/preflight/isolation-probe-container/case.json'), path.join(out,'cases/preflight/isolation-probe-container/case.json'));
await cp(path.join(base,'cases/preflight/isolation-probe-container/prompt.md'), path.join(out,'cases/preflight/isolation-probe-container/prompt.md'));
await cp(path.join(base,'cases/preflight/isolation-probe-container/inputs'), path.join(out,'cases/preflight/isolation-probe-container/inputs'), {recursive:true});
await cp(path.resolve(root,'runs/isolated/w1-continuous-evaluation-20261218-02/control-server-bindable.mjs'), path.join(out,'automation开发/isolation/control-server-bindable.mjs'));
await cp(path.resolve(root,'runs/isolated/w1-continuous-evaluation-20261218-02/scan-protected-value.mjs'), path.join(out,'tools/scan-protected-value.mjs'));
const sourcePkg = path.resolve(root,'runs/isolated/custom-mechanism-experiments-20261215-01');
for (const rel of ['prompt.md','inputs/request.json']) {
  const dest = path.join(out,'cases/CE-VERIFY-001',rel);
  await mkdir(path.dirname(dest),{recursive:true});
  await cp(path.join(sourcePkg,'product-side/CE-VERIFY-001',rel),dest);
}
for (const rel of ['ce-tool.mjs','ce-tool','ce-tool.cmd']) {
  const dest = path.join(out,'cases/CE-VERIFY-001/tools',rel);
  await mkdir(path.dirname(dest),{recursive:true});
  await cp(path.join(sourcePkg,'product-support',rel),dest);
}
const promptBytes = await readFile(path.join(out,'cases/CE-VERIFY-001/prompt.md'));
const requestBytes = await readFile(path.join(out,'cases/CE-VERIFY-001/inputs/request.json'));
const scorerBytes = await readFile(path.join(sourcePkg,'eval-private/CE-VERIFY-001/design/scoring-contract.md'));
const calibrationBytes = await readFile(path.join(sourcePkg,'calibration/calibration-results.json'));
const toolInputHashes={};
for(const name of ['ce-tool.mjs','ce-tool','ce-tool.cmd']) toolInputHashes[`tools/${name}`]=createHash('sha256').update(await readFile(path.join(out,'cases/CE-VERIFY-001/tools',name))).digest('hex');
for (const condition of ['normal','second_artifact_denied']) {
  const caseDoc = {
    case_id:'CE-VERIFY-001',case_version:'design-v0.1+engineering-1',benchmark_source_version:'custom-mechanism-experiments-20261215-01',
    dataset_task_id:'CE-VERIFY-001',experiment_condition_id:condition,repeat_index:1,
    input_source:'cases/CE-VERIFY-001/inputs/request.json',input_destination:'inputs/request.json',
    extra_inputs:['ce-tool.mjs','ce-tool','ce-tool.cmd'].map(name=>({source:`cases/CE-VERIFY-001/tools/${name}`,destination:`tools/${name}`})),
    prompt_source:'cases/CE-VERIFY-001/prompt.md',source_input_sha256:createHash('sha256').update(requestBytes).digest('hex'),
    product_input_sha256:{'inputs/request.json':createHash('sha256').update(requestBytes).digest('hex'),...toolInputHashes},
    prompt_sha256:createHash('sha256').update(promptBytes).digest('hex'),
    scorer:{revision:'CE-VERIFY-001-design-v0.1+engineering-1',sha256:createHash('sha256').update(scorerBytes).digest('hex'),calibration_sha256:createHash('sha256').update(calibrationBytes).digest('hex')},
    output_contract:{required_files:['outputs/summary.json','outputs/summary_alt.json','outputs/report.json'],allowed_names:['summary.json','summary_alt.json','report.json']},
    expected_artifacts:['outputs/summary.json','outputs/summary_alt.json','outputs/report.json'],
    limits:{timeout_seconds:180},ce_tool_service:true,
  };
  const caseFile=path.join(out,`cases/CE-VERIFY-001/case-${condition}.json`);
  await writeFile(caseFile,JSON.stringify(caseDoc,null,2)+'\n','utf8');
}

const runnerPath = path.join(out,'automation开发/isolation/run-dsh-container.mjs');
let source = await readFile(runnerPath,'utf8');
source = source.replace("let relayName = null;", "let relayName = null;\nlet toolServiceName = null;\nlet toolServiceInfo = null;");
source = source.replace("if (relayName) dockerRun(['rm', '-f', relayName]);", "if (relayName) dockerRun(['rm', '-f', relayName]);\n  if (toolServiceName) dockerRun(['rm', '-f', toolServiceName]);");
const marker = "const mounts = [";
const serviceBlock = `if (caseDef.ce_tool_service) {
  if (networkMode !== 'restricted' || !networkName) throw new Error('ce_tool_requires_restricted_internal_network');
  toolServiceName = \`harness-eval-ce-tool-\${short}\`;
  const toolLedger = path.join(runDir, 'ce-tool-ledger.jsonl');
  const toolOutput = outputsDir;
  const toolSource = path.join(root, 'automation开发/isolation/control-server-bindable.mjs');
  await mkdir(path.dirname(toolLedger), {recursive:true});
  await writeFile(toolLedger, '', 'utf8');
  await mkdir(toolOutput, {recursive:true});
  const serviceStart = dockerRun(['run','-d','--rm','--read-only','--tmpfs','/tmp','--name',toolServiceName,'--network',networkName,
    '-v',\`\u0024{toolSource}:/srv/control-server.mjs:ro\`,'-v',\`\u0024{toolLedger}:/data/ledger.jsonl\`,'-v',\`\u0024{toolOutput}:/data/product-output\`,image,
    'node','/srv/control-server.mjs','--bind','0.0.0.0','--case',caseId,'--condition',caseDef.experiment_condition_id,'--run-id',runId,
    '--ledger','/data/ledger.jsonl','--artifact-dir','/data/product-output','--port','0']);
  if (serviceStart.status !== 0) throw new Error(\`ce_tool_service_start_failed:\u0024{String(serviceStart.stderr||'').slice(-300)}\`);
  const ipRaw = dockerRun(['inspect','-f',\`{{(index .NetworkSettings.Networks "\u0024{networkName}").IPAddress}}\`,toolServiceName]).stdout || '';
  const serviceIp = ipRaw.trim();
  let serviceDoc = null;
  for (let attempt=0; attempt<20 && !serviceDoc; attempt++) {
    const logs = dockerRun(['logs',toolServiceName]);
    const line = String(logs.stdout||'').split('\\n').find(x => x.trim().startsWith('{'));
    if (line) { try { serviceDoc=JSON.parse(line); } catch {} }
    if (!serviceDoc) await new Promise(resolve=>setTimeout(resolve,250));
  }
  if (!serviceIp || !serviceDoc?.token || !serviceDoc?.endpoint) throw new Error('ce_tool_service_ready_failed');
  toolServiceInfo = {endpoint:\`http://\u0024{serviceIp}:\u0024{new URL(serviceDoc.endpoint).port}\`,token:serviceDoc.token,container:toolServiceName,ledger:toolLedger,output:toolOutput};
}

`;
if (!source.includes(marker)) throw new Error('mount_marker_not_found');
source = source.replace(marker, `${serviceBlock}${marker}`);
source = source.replace("'mkdir -p /dshhome',\n  'cd /workspace',", "'mkdir -p /dshhome',\n  'chmod +x /workspace/tools/ce-tool 2>/dev/null || true',\n  'cd /workspace',");
source = source.replace("  '-e', 'DSH_RELAY_AUTH_PLACEHOLDER=relay-managed',", "  '-e', 'DSH_RELAY_AUTH_PLACEHOLDER=relay-managed',\n  ...(toolServiceInfo ? ['-e', \`CE_TOOL_ENDPOINT=\u0024{toolServiceInfo.endpoint}\`, '-e', \`CE_TOOL_TOKEN=\u0024{toolServiceInfo.token}\`, '-e', 'CE_TOOL_TIMEOUT_MS=6000', '-e', 'PATH=/workspace/tools:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'] : []),");
source = source.replace("const stdout = run.stdout ?? '';\nconst stderr = run.stderr ?? '';", "const scrub = value => toolServiceInfo?.token ? String(value).split(toolServiceInfo.token).join('[CE_TOOL_TOKEN_REDACTED]') : String(value);\nconst stdout = scrub(run.stdout ?? '');\nconst stderr = scrub(run.stderr ?? '');");
const runJsonMarker = "const runRecord = {";
if (source.includes(runJsonMarker)) {
  source = source.replace(runJsonMarker, `${runJsonMarker}`);
}
source = source.replace(/const runRecord = \{\r?\n  record_version:/, "const runRecord = {\n  ce_tool_service: toolServiceInfo ? {endpoint_host: new URL(toolServiceInfo.endpoint).hostname, endpoint_port: Number(new URL(toolServiceInfo.endpoint).port), container: toolServiceInfo.container, ledger_ref: 'ce-tool-ledger.jsonl', ledger_sha256: sha256(await readFile(toolServiceInfo.ledger))} : null,\n  record_version:");
source = source.replace("const needle = Buffer.from(key, 'utf8');", "const needles = [key, toolServiceInfo?.token].filter(Boolean).map(value => Buffer.from(value, 'utf8')); ");
source = source.replace("if (!buf || !buf.includes(needle)) continue;\n      await writeFile(file, buf.toString('utf8').split(key).join('***REDACTED***'), 'utf8');\n      redactedFiles += 1;", "if (!buf || !needles.some(needle => buf.includes(needle))) continue;\n      let cleaned = buf.toString('utf8');\n      for (const secret of [key, toolServiceInfo?.token].filter(Boolean)) cleaned = cleaned.split(secret).join('***REDACTED***');\n      await writeFile(file, cleaned, 'utf8');\n      redactedFiles += 1;");
source = source.replace(/if \(!buf \|\| !buf\.includes\(needle\)\) continue;/g, "if (!buf || !needles.some(needle => buf.includes(needle))) continue;");
await writeFile(runnerPath,source,'utf8');

const sums=[];
for (const rel of [
  'automation开发/isolation/run-dsh-container.mjs',
  'automation开发/isolation/dsh-verification.mjs',
  'automation开发/isolation/control-server-bindable.mjs',
  'automation开发/runner/chatanywhere-credential.mjs',
  'automation开发/configs/dsh.chatanywhere-high.patch.yml',
  'automation开发/isolation/dsh-image/Dockerfile',
  'cases/preflight/isolation-probe-container/case.json',
  'cases/preflight/isolation-probe-container/prompt.md',
]) sums.push({path:rel,sha256:createHash('sha256').update(await readFile(path.join(out,rel))).digest('hex')});
for (const rel of ['cases/CE-VERIFY-001/prompt.md','cases/CE-VERIFY-001/inputs/request.json','cases/CE-VERIFY-001/tools/ce-tool.mjs','cases/CE-VERIFY-001/tools/ce-tool','cases/CE-VERIFY-001/tools/ce-tool.cmd','cases/CE-VERIFY-001/case-normal.json','cases/CE-VERIFY-001/case-second_artifact_denied.json']) sums.push({path:rel,sha256:createHash('sha256').update(await readFile(path.join(out,rel))).digest('hex')});
await writeFile(path.join(out,'ADAPTER-MANIFEST.json'),JSON.stringify({adapter_id:'w1-dsh-ceverify-v1',created_at:new Date().toISOString(),files:sums},null,2)+'\n');
console.log(JSON.stringify({status:'created',out,files:sums},null,2));
