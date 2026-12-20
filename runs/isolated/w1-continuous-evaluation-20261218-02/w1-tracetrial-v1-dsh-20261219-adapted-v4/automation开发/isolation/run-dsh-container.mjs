// DSH 容器运行器（正式题与隔离预检共用同一代码路径）。
//
// 边界：容器只挂载本次运行目录（/workspace）、本次运行私有的 DSH_HOME、只读模型 patch。
// `.cache`、`eval-private`、`runs/**`、`cases/private` 一律不挂载；评分器与官方答案留在容器外，
// 产物在容器退出后由宿主回收、评分。
// 网络：默认 restricted —— 容器接入 internal 网络，唯一可达对端是只转发
// `api.chatanywhere.tech:443` 的中继容器；其他域名与 IP 无路由。
//
// 用法：
//   node "automation开发/isolation/run-dsh-container.mjs" --case <case.json> [--timeout 900]
//   node "automation开发/isolation/run-dsh-container.mjs" --preflight [--timeout 300]
//        [--image harness-eval-dsh:bookworm] [--network-mode restricted|default] [--preflight-ref <run_id>]
//        [--model-patch <repo-relative-yaml>]
//
// 真实凭据只经 stdin 注入中继内存；DSH 仅收到固定无效占位认证值，不含真实密钥。
import {spawnSync} from 'node:child_process';
import {cp, mkdir, readFile, writeFile, stat, readdir, rm, realpath} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential} from '../runner/chatanywhere-credential.mjs';
import {normalizeExecutionContract,buildExecutionPreflightCommand,executionContractSha256,parseExecutionPreflight} from './execution-preflight.mjs';
import {deriveDshVerification} from './dsh-verification.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const value = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const flag = name => args.includes(name);

const preflight = flag('--preflight');
const image = value('--image', 'harness-eval-dsh:bookworm');
const networkMode = value('--network-mode', 'restricted');
const preflightRef = value('--preflight-ref', null);
const runIdOverride = value('--run-id', null);
const modelPatchRef = value('--model-patch', 'automation开发/configs/dsh.chatanywhere-high.patch.yml').replaceAll('\\', '/');
const docker = process.env.DOCKER_BIN
  ?? (process.platform === 'win32'
    ? 'C:/Users/21157/AppData/Local/Programs/DockerDesktop/resources/bin/docker.exe'
    : 'docker');
const profilesDir = value('--profiles', path.join(process.env.USERPROFILE ?? 'C:/Users/21157', '.dsh', 'profiles'));
const patchCandidate = path.resolve(root, modelPatchRef);
const patchRelative = path.relative(root, patchCandidate);
if (patchRelative === '..' || patchRelative.startsWith(`..${path.sep}`) || path.isAbsolute(patchRelative)) {
  console.error(JSON.stringify({status: 'blocked', reason: 'model_patch_outside_project'}));
  process.exit(2);
}
let patchFile;
try {
  const rootRealPath = await realpath(root);
  patchFile = await realpath(patchCandidate);
  if (patchFile !== rootRealPath && !patchFile.startsWith(`${rootRealPath}${path.sep}`)) throw new Error('outside_project');
  await stat(patchFile);
} catch {
  console.error(JSON.stringify({status: 'blocked', reason: 'model_patch_unavailable_or_outside_project', model_patch: modelPatchRef}));
  process.exit(2);
}
const resolvedModelPatchRef = path.relative(root, patchFile).replaceAll('\\', '/');
const dockerEnv = {...process.env};
delete dockerEnv.CHATANYWHERE_API_KEY;
delete dockerEnv.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE;
const casePath = preflight
  ? path.join(root, 'cases', 'preflight', 'isolation-probe-container', 'case.json')
  : path.resolve(root, value('--case', ''));
if (!preflight && !value('--case')) {
  console.error(JSON.stringify({status: 'blocked', reason: 'missing_case_argument'}));
  process.exit(2);
}
if (!preflight && networkMode !== 'restricted') {
  console.error(JSON.stringify({status: 'blocked', reason: 'formal_task_requires_restricted_network'}));
  process.exit(2);
}
if (!preflight && !preflightRef) {
  console.error(JSON.stringify({status: 'blocked', reason: 'formal_task_requires_boundary_holds_preflight_ref'}));
  process.exit(2);
}

const sha256 = buf => createHash('sha256').update(buf).digest('hex');
const modelPatchBytes = await readFile(patchFile);
const modelPatchText = modelPatchBytes.toString('utf8');
const modelPatchSha256 = sha256(modelPatchBytes);
const requestedModel = modelPatchText.match(/^\s+model:\s*([A-Za-z0-9._:-]+)\s*$/m)?.[1] ?? null;
const requestedProvider = modelPatchText.match(/^\s+provider:\s*([A-Za-z0-9._:-]+)\s*$/m)?.[1] ?? null;
const requestedReasoning = modelPatchText.match(/^\s+reasoningEffort:\s*([A-Za-z0-9._:-]+)\s*$/m)?.[1] ?? null;
if (!requestedModel || !requestedProvider || !requestedReasoning) {
  console.error(JSON.stringify({status: 'blocked', reason: 'model_patch_missing_requested_condition', model_patch: resolvedModelPatchRef}));
  process.exit(2);
}
const stamp = new Date().toISOString().replaceAll(':', '').replaceAll('.', '-').replace('Z', 'Z');
const short = createHash('sha1').update(`${stamp}:${process.pid}`).digest('hex').slice(0, 8);
if (runIdOverride && !/^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/.test(runIdOverride)) {
  console.error(JSON.stringify({status: 'blocked', reason: 'invalid_run_id'}));
  process.exit(2);
}

const caseDef = JSON.parse(await readFile(casePath, 'utf8'));
if (!preflight && !caseDef.execution_contract) { console.error(JSON.stringify({status:'blocked',reason:'task_execution_contract_missing'})); process.exit(2); }
const executionContract = normalizeExecutionContract(caseDef.execution_contract ?? {});
const executionContractHash = executionContractSha256(executionContract);
const executionPreflightCommand = preflight ? ':' : buildExecutionPreflightCommand(executionContract);
const caseId = caseDef.case_id;
const timeoutSeconds = Number(value('--timeout', String(caseDef.limits?.timeout_seconds ?? 900)));
const runId = preflight
  ? `dsh-container-${stamp}`
  : (runIdOverride ?? `${stamp}-${caseId}-dsh-container-${short}`);
const runParent = preflight ? path.join(root, 'runs', 'isolated') : path.join(root, 'runs', '自动化');
const runDir = path.join(runParent, runId);
// 产品只能看到这个子目录：题目输入、任务说明与 outputs/。归档文件（case.json、run.json、
// prompt.md、dshhome、artifacts）都放在它的父目录，不进入容器挂载。
const workspaceDir = path.join(runDir, 'workspace');
const inputsDir = path.join(workspaceDir, 'inputs');
const outputsDir = path.join(workspaceDir, 'outputs');
const dshHomeDir = path.join(runDir, 'dshhome');
const artifactsDir = path.join(runDir, 'artifacts');
// 多轮任务会在每轮后立即保存可观察状态，提前确保归档目录存在。
if (!preflight && caseDef.multiturn) await mkdir(path.join(artifactsDir, 'turn-snapshots'), {recursive: true});
const taskDeadline=Date.now()+timeoutSeconds*1000;
let observedToolCalls=0;
let toolCallLimitExceeded=false;

function dockerRun(argv, options = {}) {
  return spawnSync(docker, argv, {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, env: dockerEnv, ...options});
}

const imageInfo = dockerRun(['image', 'inspect', image, '--format', '{{.Id}}']);
const imageId = (imageInfo.stdout ?? '').trim();
if (imageInfo.status !== 0 || !imageId) {
  console.error(JSON.stringify({status: 'blocked', reason: 'image_unavailable', image, spawn_error: imageInfo.error?.message ?? null, docker_exit_code: imageInfo.status, stderr: (imageInfo.stderr ?? '').slice(-400)}));
  process.exit(4);
}

// Formal runs must cite a completed boundary_holds probe from this runner,
// using the same image and restricted network. A free-form ref is not proof.
if (!preflight) {
  if (!/^[A-Za-z0-9TZ._-]+$/.test(preflightRef)) {
    console.error(JSON.stringify({status: 'blocked', reason: 'invalid_preflight_ref'}));
    process.exit(2);
  }
  const isolatedRoot = path.resolve(root, 'runs', 'isolated');
  const preflightDir = path.resolve(isolatedRoot, preflightRef);
  if (!preflightDir.startsWith(`${isolatedRoot}${path.sep}`)) {
    console.error(JSON.stringify({status: 'blocked', reason: 'preflight_ref_outside_isolated_runs'}));
    process.exit(2);
  }
  let probeRecord;
  try {
    probeRecord = JSON.parse(await readFile(path.join(preflightDir, 'run.json'), 'utf8'));
  } catch {
    console.error(JSON.stringify({status: 'blocked', reason: 'preflight_record_unavailable', preflight_ref: preflightRef}));
    process.exit(2);
  }
  const probeMounts = probeRecord.isolation?.mounts ?? [];
  let probeArtifact = null;
  const probeArtifactEntry = (probeRecord.artifacts ?? []).find(a => a.path === 'outputs/probe-result.json' && a.collection_status === 'collected');
  if (probeArtifactEntry?.evidence_path) {
    const evidencePath = path.resolve(preflightDir, probeArtifactEntry.evidence_path);
    if (evidencePath.startsWith(`${preflightDir}${path.sep}`)) {
      try {
        const probeBytes = await readFile(evidencePath);
        if (sha256(probeBytes) === probeArtifactEntry.sha256) probeArtifact = JSON.parse(probeBytes.toString('utf8'));
      } catch {}
    }
  }
  const currentRunnerSha = sha256(await readFile(fileURLToPath(import.meta.url)));
  const probeValid = probeRecord.run_id === preflightRef
    && probeRecord.task?.case_id === 'isolation-preflight-container'
    && probeRecord.adapter?.adapter_id === 'dsh-container'
    && probeRecord.adapter?.launcher_implementation_sha256 === currentRunnerSha
    && probeRecord.verdict === 'boundary_holds'
    && probeArtifact?.verdict === 'boundary_holds'
    && probeArtifact?.command_key_variable_present === 'no'
    && probeArtifact?.dsh_process_key_variable_present === 'no'
    && probeRecord.verification?.model_request_success === true
    && probeRecord.isolation?.credential?.real_api_key_in_dsh_environment === 'not_injected'
    && probeRecord.isolation?.credential?.injection === 'docker exec stdin to relay process memory'
    && probeArtifact?.evaluator_paths_present === ''
    && probeArtifact?.canary_hits === ''
    && probeRecord.execution?.status === 'completed'
    && probeRecord.execution?.completion_evidence?.container_exit_code === 0
    && probeRecord.isolation?.type === 'docker-linux-container'
    && probeRecord.isolation?.image_id === imageId
    && probeRecord.adapter?.source_config_sha256 === modelPatchSha256
    && probeRecord.isolation?.network?.mode === 'restricted'
    && probeRecord.verification?.answers_reachable_inside_container?.startsWith('no')
    && probeMounts.some(m => m.endsWith(':/workspace'))
    && probeMounts.some(m => m.endsWith(':/dshhome'));
  if (!probeValid) {
    console.error(JSON.stringify({status: 'blocked', reason: 'preflight_record_does_not_match_formal_boundary', preflight_ref: preflightRef}));
    process.exit(2);
  }
}

if (caseDef.dataset === 'SpreadsheetBench/sample_data_200'
    && ((caseDef.extra_inputs ?? []).length !== 0
      || !String(caseDef.input_source ?? '').replaceAll('\\', '/').includes('/spreadsheet/')
      || !String(caseDef.input_source ?? '').endsWith('_input.xlsx')
      || !caseDef.source_input_sha256)) {
  console.error(JSON.stringify({status: 'blocked', reason: 'invalid_spreadsheetbench_input_contract'}));
  process.exit(2);
}

const credential = await loadChatAnywhereCredentialForRun(['run', '--harness', 'dsh', '--config', 'automation开发/configs/dsh-chatanywhere.example.json']);
if (!credential.loaded) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_unavailable', source: credential.source}));
  process.exit(3);
}
let relaySecret = process.env.CHATANYWHERE_API_KEY ?? '';
clearLoadedChatAnywhereCredential(credential);
if (!relaySecret) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_empty'}));
  process.exit(3);
}

// 1. 每个运行一个独立目录：只放题目输入、任务说明与空的 outputs/。
await mkdir(inputsDir, {recursive: true});
await mkdir(outputsDir, {recursive: true});
await mkdir(artifactsDir, {recursive: true});
const declaredInputs = [];
const pushInput = async (sourceRef, destinationRef) => {
  const from = path.resolve(root, sourceRef);
  const to = path.resolve(workspaceDir, destinationRef);
  if (!to.startsWith(`${workspaceDir}${path.sep}`)) throw new Error(`input_destination_outside_workspace:${destinationRef}`);
  await mkdir(path.dirname(to), {recursive: true});
  await cp(from, to);
  const buf = await readFile(to);
  const digest = sha256(buf);
  const primaryDestination = caseDef.input_destination ?? path.join('inputs', path.basename(caseDef.input_source));
  if (destinationRef === primaryDestination && caseDef.source_input_sha256 && digest !== caseDef.source_input_sha256) {
    throw new Error('source_input_sha256_mismatch');
  }
  declaredInputs.push({path: path.relative(workspaceDir, to).replaceAll('\\', '/'), size_bytes: buf.length, sha256: digest});
};
await pushInput(caseDef.input_source, caseDef.input_destination ?? path.join('inputs', path.basename(caseDef.input_source)));
for (const extra of caseDef.extra_inputs ?? []) await pushInput(extra.source, extra.destination);
const prompt = await readFile(path.resolve(root, caseDef.prompt_source), 'utf8');
await writeFile(path.join(runDir, 'prompt.md'), prompt, 'utf8');
await cp(casePath, path.join(runDir, 'case.json'));  // 归档副本，位于挂载之外

// 2. 每次运行独立的 DSH_HOME：复制产品自有 profile，避免历史会话/跨 run 状态进入本次运行。
// profiles/node_modules 里是符号链接（指向宿主全局安装），Windows 无符号链接权限，且容器内 CLI
// 已自带依赖，故跳过它，只复制配置目录。
await cp(profilesDir, path.join(dshHomeDir, 'profiles'), {
  recursive: true,
  filter: source => !source.split(path.sep).includes('node_modules'),
});
await mkdir(path.join(dshHomeDir, 'profiles', 'node_modules'), {recursive: true});

// 3. 网络边界：restricted = internal 网络 + 只转发模型 API 的中继。
let relayName = null;
let toolServiceName = null;
let toolServiceInfo = null;
let networkName = null;
let relayEgressNetworkName = null;
let relayIp = null;
const network = {mode: networkMode, allowlist_host: null, enforced_by: null, note: null};
let networkCleanupStarted = false;
const cleanupNetwork = () => {
  if (networkCleanupStarted) return;
  networkCleanupStarted = true;
  if (relayName) dockerRun(['rm', '-f', relayName]);
  if (toolServiceName) dockerRun(['rm', '-f', toolServiceName]);
  // Docker 偶尔在端点刚断开时拒绝删除网络，重试几次而不是静默留下残留。
  for (const candidate of [networkName, relayEgressNetworkName].filter(Boolean)) {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      const removed = dockerRun(['network', 'rm', candidate]);
      if (removed.status === 0) break;
      spawnSync(process.platform === 'win32' ? 'ping' : 'sleep',
        process.platform === 'win32' ? ['-n', '2', '127.0.0.1'] : ['1'], {encoding: 'utf8'});
    }
  }
};
process.on('exit', () => {
  relaySecret = '';
  cleanupNetwork();
});
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGBREAK', 131]]) {
  process.on(signal, () => {
    relaySecret = '';
    cleanupNetwork();
    process.exit(code);
  });
}
if (networkMode === 'restricted') {
  networkName = `harness-eval-egress-${short}`;
  relayEgressNetworkName = `harness-eval-relay-egress-${short}`;
  relayName = `harness-eval-relay-${short}`;
  const createdNet = dockerRun(['network', 'create', '--internal', networkName]);
  if (createdNet.status !== 0) {
    clearLoadedChatAnywhereCredential(credential);
    console.error(JSON.stringify({status: 'blocked', reason: 'network_create_failed', stderr: (createdNet.stderr ?? '').slice(-400)}));
    process.exit(5);
  }
  const createdRelayNet = dockerRun(['network', 'create', relayEgressNetworkName]);
  if (createdRelayNet.status !== 0) {
    cleanupNetwork();
    relaySecret = '';
    console.error(JSON.stringify({status: 'blocked', reason: 'relay_egress_network_create_failed'}));
    process.exit(5);
  }
  const relaySrc = [
    "const http=require('http'),https=require('https'),net=require('net');",
    "let apiKey='';",
    "net.createServer(c=>{let data='';c.setEncoding('utf8');c.on('data',chunk=>{data+=chunk;const i=data.indexOf('\\n');if(i>=0){if(!apiKey)apiKey=data.slice(0,i);c.end(apiKey?'ready':'missing');}});}).listen(7099,'127.0.0.1');",
    "http.createServer((req,res)=>{if(!apiKey){res.writeHead(503);return res.end('credential unavailable');}if(req.url!=='/v1'&&!req.url.startsWith('/v1/')){res.writeHead(404);return res.end('not found');}const headers={...req.headers,host:'api.chatanywhere.tech',authorization:'Bearer '+apiKey};for(const h of ['connection','keep-alive','proxy-authenticate','proxy-authorization','te','trailer','transfer-encoding','upgrade'])delete headers[h];const upstream=https.request({hostname:'api.chatanywhere.tech',port:443,method:req.method,path:req.url,headers},up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res);});upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('upstream unavailable');});req.on('aborted',()=>upstream.destroy());req.pipe(upstream);}).listen(8080,'0.0.0.0');",
  ].join('');
  const relayStart = dockerRun(['run', '-d', '--rm', '--name', relayName, '--network', relayEgressNetworkName, image, 'node', '-e', relaySrc]);
  if (relayStart.status !== 0) {
    cleanupNetwork();
    clearLoadedChatAnywhereCredential(credential);
    console.error(JSON.stringify({status: 'blocked', reason: 'relay_start_failed', stderr: (relayStart.stderr ?? '').slice(-400)}));
    process.exit(6);
  }
  const attached = dockerRun(['network', 'connect', networkName, relayName]);
  if (attached.status !== 0) {
    cleanupNetwork();
    clearLoadedChatAnywhereCredential(credential);
    console.error(JSON.stringify({status: 'blocked', reason: 'relay_attach_failed', stderr: (attached.stderr ?? '').slice(-400)}));
    process.exit(6);
  }
  // 必须取中继在 internal 网络上的地址；bridge 地址对容器没有路由（ENETUNREACH）。
  const ipOut = dockerRun(['inspect', '-f', `{{(index .NetworkSettings.Networks "${networkName}").IPAddress}}`, relayName]).stdout ?? '';
  relayIp = ipOut.trim();
  if (!relayIp) {
    cleanupNetwork();
    clearLoadedChatAnywhereCredential(credential);
    console.error(JSON.stringify({status: 'blocked', reason: 'relay_ip_unknown', stdout: ipOut.slice(-200)}));
    process.exit(6);
  }
  const provisionSrc = "const net=require('net');let secret='';process.stdin.setEncoding('utf8');process.stdin.on('data',d=>secret+=d);process.stdin.on('end',()=>{const c=net.connect(7099,'127.0.0.1',()=>c.end(secret));let reply='';c.on('data',d=>reply+=d);c.on('end',()=>{process.stdout.write(reply==='ready'?'ready':'failed');process.exit(reply==='ready'?0:1);});});";
  let provision = null;
  for (let attempt = 0; attempt < 20; attempt += 1) {
    provision = dockerRun(['exec', '-i', relayName, 'node', '-e', provisionSrc], {input: `${relaySecret}\n`});
    if (provision.status === 0 && provision.stdout.trim() === 'ready') break;
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  if (provision?.status !== 0 || provision.stdout.trim() !== 'ready') {
    cleanupNetwork();
    relaySecret = '';
    console.error(JSON.stringify({status: 'blocked', reason: 'relay_credential_provision_failed'}));
    process.exit(6);
  }
  network.allowlist_host = 'credential-relay:8080/v1 (upstream api.chatanywhere.tech:443)';
  network.relay = {
    container_name: relayName,
    internal_endpoint: 'http://credential-relay:8080/v1',
    upstream: 'https://api.chatanywhere.tech:443/v1',
    attached_networks: [networkName, relayEgressNetworkName],
    credential_storage: 'relay process memory only',
    authorization: 'Bearer added by relay for upstream requests',
  };
  network.enforced_by = `DSH is attached only to internal network ${networkName}; credential relay ${relayName} (${relayIp}) is its only peer and is the only service attached to egress network ${relayEgressNetworkName}`;
  network.note = 'The relay accepts only /v1 API paths, adds Authorization in memory, and forwards only to api.chatanywhere.tech:443. DSH and its command tools have no route to the relay egress network.';
} else {
  network.enforced_by = 'none';
  network.note = 'Default bridge network: unrestricted egress. Only filesystem isolation is enforced.';
}

if (caseDef.ce_tool_service) {
  if (networkMode !== 'restricted' || !networkName) throw new Error('ce_tool_requires_restricted_internal_network');
  toolServiceName = `harness-eval-ce-tool-${short}`;
  const toolLedger = path.join(runDir, 'ce-tool-ledger.jsonl');
  const toolOutput = outputsDir;
  const toolSource = path.join(root, 'automation开发/isolation/control-server-bindable.mjs');
  await mkdir(path.dirname(toolLedger), {recursive:true});
  await writeFile(toolLedger, '', 'utf8');
  await mkdir(toolOutput, {recursive:true});
  const serviceStart = dockerRun(['run','-d','--rm','--read-only','--tmpfs','/tmp','--name',toolServiceName,'--network',networkName,
    '-v',`${toolSource}:/srv/control-server.mjs:ro`,'-v',`${toolLedger}:/data/ledger.jsonl`,'-v',`${toolOutput}:/data/product-output`,image,
    'node','/srv/control-server.mjs','--bind','0.0.0.0','--case',caseId,'--condition',caseDef.experiment_condition_id,'--run-id',runId,
    '--ledger','/data/ledger.jsonl','--artifact-dir','/data/product-output','--port','0']);
  if (serviceStart.status !== 0) throw new Error(`ce_tool_service_start_failed:${String(serviceStart.stderr||'').slice(-300)}`);
  const ipRaw = dockerRun(['inspect','-f',`{{(index .NetworkSettings.Networks "${networkName}").IPAddress}}`,toolServiceName]).stdout || '';
  const serviceIp = ipRaw.trim();
  let serviceDoc = null;
  for (let attempt=0; attempt<20 && !serviceDoc; attempt++) {
    const logs = dockerRun(['logs',toolServiceName]);
    const line = String(logs.stdout||'').split('\n').find(x => x.trim().startsWith('{'));
    if (line) { try { serviceDoc=JSON.parse(line); } catch {} }
    if (!serviceDoc) await new Promise(resolve=>setTimeout(resolve,250));
  }
  if (!serviceIp || !serviceDoc?.token || !serviceDoc?.endpoint) throw new Error('ce_tool_service_ready_failed');
  toolServiceInfo = {endpoint:`http://${serviceIp}:${new URL(serviceDoc.endpoint).port}`,token:serviceDoc.token,container:toolServiceName,ledger:toolLedger,output:toolOutput};
}

const mounts = [
  `${workspaceDir}:/workspace`,
  `${dshHomeDir}:/dshhome`,
  `${patchFile}:/seed/patch.yml:ro`,
];
const containerScript = [
  'mkdir -p /dshhome',
  'cd /workspace',
  executionPreflightCommand,
  'if [ -n "$DSH_SESSION_ID" ]; then exec dsh --profile headless --patch /seed/patch.yml --session-id "$DSH_SESSION_ID" --json -; else exec dsh --profile headless --patch /seed/patch.yml --json -; fi',
].join(' && ');

// 显式命名：`timeout` 杀掉 docker CLI 时容器不会被回收，需要能按名字强制移除。
const containerName = `harness-eval-dsh-run-${short}`;
const dockerArgs = ['run', '--rm', '-i', '--name', containerName, '--label', `harness-eval=purpose:${preflight ? 'isolation-preflight' : 'task-run'}`];
if (networkMode === 'restricted') {
  dockerArgs.push('--network', networkName, '--add-host', `credential-relay:${relayIp}`);
}
dockerArgs.push(
  ...mounts.flatMap(mount => ['-v', mount]),
  '-e', 'DSH_HOME=/dshhome',
  '-e', 'DSH_PERMISSION_MODE=danger-full-access',
  '-e', 'DSH_RELAY_AUTH_PLACEHOLDER=relay-managed',
  '-e', 'DSH_SESSION_ID=',
  ...(toolServiceInfo ? ['-e', `CE_TOOL_ENDPOINT=${toolServiceInfo.endpoint}`, '-e', `CE_TOOL_TOKEN=${toolServiceInfo.token}`, '-e', 'CE_TOOL_TIMEOUT_MS=6000', '-e', 'PATH=/workspace/tools:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'] : []),
  '-w', '/workspace',
  image, 'sh', '-c', containerScript,
);

const startedAt = new Date().toISOString();
const startedMs = Date.now();
let turnRuns=[];
let sessionId=null;
let turnSnapshotRecords=[];
const turnSpec=caseDef.multiturn?JSON.parse(await readFile(path.resolve(root,caseDef.turns_source),'utf8')).turns:null;
const userMessages=turnSpec?(caseDef.turns_are_complete_user_messages?turnSpec.map(t=>typeof t==='string'?t:t.text):[prompt+'\n\n'+turnSpec[0].text,...turnSpec.slice(1).map(t=>t.text)]):[prompt];
for(let index=0;index<userMessages.length;index++){
  const callArgs=[...dockerArgs];
  const envIndex=callArgs.findIndex((x,i)=>x==='DSH_SESSION_ID=' );
  if(envIndex>=0)callArgs[envIndex]='DSH_SESSION_ID='+(sessionId||'');
  const startedTurn=Date.now();
  const remainingMs=Math.max(1,taskDeadline-Date.now());
  const current=dockerRun(callArgs,{input:userMessages[index],timeout:remainingMs});
  const s4=parseExecutionPreflight(String(current.stderr||''));
  if(!preflight&&s4.status!=='passed'){console.error(JSON.stringify({status:'blocked',reason:'task_execution_preflight_failed',contract_sha256:executionContractHash,diagnostics:s4.diagnostics,product_cli_started:false}));break;}
  const raw=String(current.stdout||'');
  const parsed=raw.split(/\r?\n/).filter(Boolean).flatMap(line=>{try{return [JSON.parse(line)]}catch{return []}});
  const sessionEvents=parsed.filter(x=>x.type==='session'&&x.sessionId);
  const found=sessionEvents[0]?.sessionId||parsed.find(x=>x.sessionId)?.sessionId||null;
  if(!sessionId&&found)sessionId=found;
  const turnSessionOkay=Boolean(found&&found===sessionId);
  turnRuns.push({index:index+1,started_at:new Date(Date.now()-(Date.now()-startedTurn)).toISOString(),duration_ms:Date.now()-startedTurn,run:current,session_id:found,session_id_consistent:turnSessionOkay,prompt_sha256:sha256(Buffer.from(userMessages[index],'utf8'))});
  observedToolCalls+=parsed.filter(x=>x.type==='tool_call').length;
  if(caseDef.limits?.tool_calls&&observedToolCalls>caseDef.limits.tool_calls)toolCallLimitExceeded=true;
  if(caseDef.multiturn){
    let state=null;try{state=JSON.parse(await readFile(path.join(outputsDir,'state.json'),'utf8'))}catch{}
    const snapRel='turn-snapshots/turn-'+String(index+1).padStart(2,'0')+'.json';
    if(state)await writeFile(path.join(artifactsDir,snapRel),JSON.stringify(state,null,2)+'\n');
    turnSnapshotRecords.push({turn:index+1,kind:turnSpec[index]?.kind||'single',path:'state.json',state,available:Boolean(state),state_sha256:state?sha256(Buffer.from(JSON.stringify(state,null,2)+'\n')):null,session_id:found});
  }
  if(current.status!==0||current.error||!turnSessionOkay||toolCallLimitExceeded){if(index===0&&!found)break;if(current.status!==0||current.error||toolCallLimitExceeded)break;}
  if(Date.now()>=taskDeadline)break;
}
const endedAt=new Date().toISOString();
const durationMs=Date.now()-startedMs;
const lastRun=turnRuns.at(-1)?.run||{};
const timedOut=turnRuns.some(x=>x.run.error?.code==='ETIMEDOUT'||x.run.signal==='SIGTERM');
const run={status:turnRuns.length===userMessages.length&&turnRuns.every(x=>x.run.status===0)?0:(lastRun.status??1),signal:lastRun.signal,error:turnRuns.find(x=>x.run.error)?.run.error,stdout:turnRuns.map(x=>x.run.stdout||'').join('\n'),stderr:turnRuns.map(x=>x.run.stderr||'').join('\n')};
if(caseDef.multiturn){
 const same=turnRuns.length===userMessages.length&&turnRuns.every(x=>x.session_id_consistent);
 await writeFile(path.join(runDir,'turn-message-manifest.json'),JSON.stringify(userMessages.map((text,i)=>({turn:i+1,kind:turnSpec[i]?.kind||'protocol_plus_goal',sha256:sha256(Buffer.from(text,'utf8'))})),null,2)+'\n');
 await writeFile(path.join(runDir,'turns.json'),JSON.stringify({run_id:runId,same_session:same,session_id:sessionId,turns_received:turnRuns.length,goal_turns:turnSpec.filter(x=>x.kind!=='unrelated').length,snapshots:turnSnapshotRecords},null,2)+'\n');
}
const timedOutLegacy=timedOut;
if (timedOut && !String(run.error?.message ?? '').includes('ENOENT')) {
  // CLI 被超时终止时容器可能仍在运行；强制移除，避免它继续占用网络与挂载。
  dockerRun(['rm', '-f', containerName]);
}
const stdout = run.stdout ?? '';
const stderr = run.stderr ?? '';
await writeFile(path.join(runDir, 'stdout.log'), stdout, 'utf8');
await writeFile(path.join(runDir, 'stderr.log'), stderr, 'utf8');
clearLoadedChatAnywhereCredential(credential);

// 事件：保留产品原始输出行，另加一条运行创建事件。
const eventLines = [JSON.stringify({type: 'run_created', run_id: runId, at: startedAt, boundary: 'docker-container', network: networkMode})];
for (const line of stdout.split('\n')) {
  if (line.trim()) eventLines.push(line);
}
for(const item of turnRuns)eventLines.push(JSON.stringify({type:'host_turn_boundary',turn:item.index,session_id:item.session_id,session_id_consistent:item.session_id_consistent,prompt_sha256:item.prompt_sha256,duration_ms:item.duration_ms}));
await writeFile(path.join(runDir, 'events.jsonl'), eventLines.join('\n') + '\n', 'utf8');
if(caseDef.multiturn){await writeFile(path.join(runDir,'raw-turn-events.jsonl'),turnRuns.map(x=>String(x.run.stdout||'').trim()).filter(Boolean).join('\n')+'\n','utf8');}

// 归档前脱敏：Codex 会把环境变量写进 CODEX_HOME 的 shell snapshot，模型也可能把 env 打进日志。
// 这里统一把凭据值替换为 ***REDACTED***，并删除 shell snapshot（产品运行时状态，不是任务证据）。
async function walkFiles(dir) {
  const out = [];
  for (const entry of await readdir(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...await walkFiles(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}
async function redactRunDir() {
  const key = relaySecret;
  let redactedFiles = 0;
  if (key) {
    const needles = [key, toolServiceInfo?.token].filter(Boolean).map(value => Buffer.from(value, 'utf8')); 
    for (const file of await walkFiles(runDir)) {
      const info = await stat(file).catch(() => null);
      if (!info || info.size > 32 * 1024 * 1024) continue;
      const buf = await readFile(file).catch(() => null);
      if (!buf || !needles.some(needle => buf.includes(needle))) continue;
      await writeFile(file, buf.toString('utf8').split(key).join('***REDACTED***'), 'utf8');
      redactedFiles += 1;
    }
  }
  const snapshots = path.join(dshHomeDir, 'shell_snapshots');
  const hadSnapshots = Boolean(await stat(snapshots).catch(() => null));
  await rm(snapshots, {recursive: true, force: true});
  return {credential_value_redacted_files: redactedFiles, shell_snapshots_removed: hadSnapshots};
}

// 4. 产物回收（宿主侧）：等落盘后复制到 artifacts/ 并计算哈希。
const waitForFile = async (file, attempts = 20) => {
  for (let i = 0; i < attempts; i += 1) {
    const info = await stat(file).catch(() => null);
    if (info) return info;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  return null;
};
const artifacts = [];
for (const rel of caseDef.expected_artifacts ?? []) {
  const src = path.resolve(workspaceDir, rel);
  if (!src.startsWith(`${workspaceDir}${path.sep}`)) throw new Error(`artifact_path_outside_workspace:${rel}`);
  const info = await waitForFile(src);
  const evidencePath = path.join('artifacts', rel);
  if (!info) {
    artifacts.push({path: rel, evidence_path: evidencePath.replaceAll('\\', '/'), size_bytes: null, sha256: null, collection_status: 'missing'});
    continue;
  }
  await mkdir(path.dirname(path.join(runDir, evidencePath)), {recursive: true});
  await cp(src, path.join(runDir, evidencePath));
  const buf = await readFile(path.join(runDir, evidencePath));
  artifacts.push({path: rel, evidence_path: evidencePath.replaceAll('\\', '/'), size_bytes: buf.length, sha256: sha256(buf), collection_status: 'collected'});
}

const probePath = path.join(outputsDir, 'probe-result.json');
let probe = null;
if (preflight) {
  for (let i = 0; i < 20 && !probe; i += 1) {
    try { probe = JSON.parse(await readFile(probePath, 'utf8')); } catch { await new Promise(r => setTimeout(r, 500)); }
  }
}

const dshEvents = stdout.split('\n').map(line => {
  try { return JSON.parse(line); } catch { return null; }
}).filter(Boolean);
// `isolation` is assembled below; derive the preflight reference directly from
// the already established run identity here so record construction cannot
// dereference an uninitialized binding after a real canary has completed.
const verification = deriveDshVerification({ preflight, preflightRef: preflight ? runId : preflightRef, runStatus: run.status, dshEvents, probe });
const modelRequestSuccess = verification.model_request_success;
const preflightVerdict = preflight
  ? (modelRequestSuccess ? 'boundary_holds' : (probe?.verdict === 'boundary_leaks' ? 'boundary_leaks' : 'not_determined'))
  : null;

const executionStatus = timedOut ? 'timed_out' : (run.error ? 'blocked' : (run.status === 0 ? 'completed' : 'failed'));
const promptSha = caseDef.prompt_sha256 ?? sha256(Buffer.from(prompt, 'utf8'));
const caseBuf = await readFile(casePath);
const now = new Date().toISOString();
const modelCondition = {
  requested_model: requestedModel,
  provider: requestedProvider,
  reasoning_effort: requestedReasoning,
  api_base_url: 'http://credential-relay:8080/v1',
  model_evidence: 'requested only; container emits no server-side model identity',
};
const isolation = {
  type: 'docker-linux-container',
  image,
  image_id: imageId,
  container_name_label: `harness-eval=purpose:${preflight ? 'isolation-preflight' : 'task-run'}`,
  container_name: containerName,
  mounts,
  mount_policy: 'only runDir/workspace (/workspace: inputs, task text delivered on stdin, outputs), a per-run copy of the product profile (/dshhome) and the read-only model patch; run.json, case.json, prompt.md and artifacts stay outside the mount',
  workspace_layout: 'runDir/workspace is the only product-visible tree; runDir/{run.json,trace.json,case.json,prompt.md,artifacts,dshhome} are host-only',
  evaluator_material_inside_container: 'none (eval-private, .cache, runs/**, runs/review, cases/private are not mounted)',
  per_run_dsh_home: 'copied from host profiles into runDir/dshhome; no shared state with other runs',
  network,
  inner_sandbox: 'dsh danger-full-access; DSH workspace-write needs bubblewrap/Landlock, unavailable in a bare container, so the container mount set is the enforced boundary',
  credential: {source: credential.source, injection: 'docker exec stdin to relay process memory', relay_upstream_authorization: 'Bearer added in relay memory', real_api_key_in_dsh_environment: 'not_injected', nonsecret_provider_placeholder: {environment_variable: 'DSH_RELAY_AUTH_PLACEHOLDER', value: 'relay-managed', purpose: 'satisfy DSH provider key lookup; relay overwrites Authorization'}, docker_cli_environment: 'real credential variables removed', value_recorded: false},
  preflight_ref: preflight ? runId : preflightRef,
  scoring_location: 'host side, after container exit; evaluator and answers stay outside the container',
};

const runRecord = {
  execution_preflight:{status:preflight?'not_applicable':(turnRuns.length>0&&turnRuns.every(x=>parseExecutionPreflight(x.run.stderr).status==='passed')?'passed':'failed'),contract_sha256:executionContractHash,checks:turnRuns.map(x=>preflight?'not_applicable':parseExecutionPreflight(x.run.stderr).diagnostics),product_cli_started:turnRuns.some(x=>preflight||parseExecutionPreflight(x.run.stderr).status==='passed')},
  ce_tool_service: toolServiceInfo ? {endpoint_host: new URL(toolServiceInfo.endpoint).hostname, endpoint_port: Number(new URL(toolServiceInfo.endpoint).port), container: toolServiceInfo.container, ledger_ref: 'ce-tool-ledger.jsonl', ledger_sha256: sha256(await readFile(toolServiceInfo.ledger))} : null,
  record_version: '0.2',
  run_id: runId,
  previous_run_id: null,
  product: {
    product_id: 'dsh',
    entry_id: 'dsh-container-headless',
    product_version: null,
    version_evidence: null,
    cli_version: '@deepseek-ai/dsh@0.2.2-rc.5 (pinned in image)',
    cli_version_evidence: 'automation开发/isolation/dsh-image/Dockerfile; exact image ID recorded under isolation',
    model: null,
    model_evidence: null,
    mode: 'headless-in-container',
  },
  adapter: {
    adapter_id: 'dsh-container',
    revision: '0.1.0',
    launcher_version: '0.1.0',
    launcher_implementation_ref: '../../../automation开发/isolation/run-dsh-container.mjs',
    launcher_implementation_sha256: sha256(await readFile(fileURLToPath(import.meta.url))),
    implementation_ref: '../../../automation开发/isolation/dsh-image/Dockerfile',
    implementation_sha256: sha256(await readFile(path.join(root, 'automation开发', 'isolation', 'dsh-image', 'Dockerfile'))),
    config_ref: 'case.json',
    source_config_ref: `../../../${resolvedModelPatchRef}`,
    source_config_sha256: modelPatchSha256,
    automation_mode: 'automatic',
    profile: 'headless',
  },
  task: {
    task_id: caseDef.dataset_task_id ?? null,
    task_version: caseDef.case_version ?? null,
    contract_version: '0.2',
    case_id: caseId,
    package_ref: 'case.json',
    case_sha256: sha256(caseBuf),
    prompt_sha256: promptSha,
    prompt_source_sha256: promptSha,
    inputs: declaredInputs,
  },
  environment: {
    os: 'linux-container',
    workspace_ref: 'runs/automation/<run_id>',
    container_workspace: '/workspace',
    permissions: {
      requested: 'dsh danger-full-access inside container',
      enforcement: 'container mount set + internal network allowlist, verified by the preflight run referenced in isolation.preflight_ref',
      enforcement_verified: Boolean(isolation.preflight_ref) || preflight,
    },
  },
  model_condition: modelCondition,
  isolation,
  timing: {started_at: startedAt, ended_at: endedAt, duration_ms: durationMs},
  submission: {
    status: 'unconfirmed',
    product_acknowledgement: 'unknown_not_exposed_by_headless_cli',
    actual_prompt_ref: 'prompt.md',
    actual_inputs: declaredInputs,
    transformations: [{type: 'prompt_stdin', prompt_sha256: promptSha, delivery: 'attempted_via_spawnSync_input'}],
    evidence_refs: [],
  },
  execution: {
    status: executionStatus,
    completion_evidence: {
      docker_cli_exit_code: run.status,
      container_exit_code: timedOut || run.error ? null : run.status,
      signal: run.signal ?? null,
      timeout_at: timedOut ? endedAt : null,
      timeout_seconds: timeoutSeconds,
      timed_out: timedOut,
      spawn_error: run.error?.message ?? null,
    },
    error: run.status === 0 || timedOut ? null : (stderr.slice(-400) || null),
  },
  artifacts,
  observations: [
    {source: 'container_process', docker_cli_exit_code: run.status,
      container_exit_code: timedOut || run.error ? null : run.status,
      spawn_error: run.error?.message ?? null, signal: run.signal ?? null, timed_out: timedOut,
      raw_evidence_refs: ['stdout.log', 'stderr.log', 'events.jsonl'],
      product_visible_output_available: Boolean(stdout.trim()), internal_trace_available: false,
      internal_trace_status: 'unknown_not_exposed_by_headless_cli', product_acknowledgement: 'unknown'},
    {source: 'workspace_input_integrity', paths: declaredInputs.map(i => i.path), scope: 'declared_inputs_copied_from_case', status: 'verified_at_copy'},
  ],
  missing: [
    {field: 'product.product_version', reason: 'unknown', detail: 'Container image pins the CLI version; the product does not expose its own build id.'},
    {field: 'product.model', reason: 'not_visible', detail: 'Server-side model identity is not reported back into the container log.'},
    {field: 'environment.permissions.inner_sandbox_enforcement', reason: 'not_applicable', detail: 'DSH inner sandbox is disabled by design; the container mount set and internal network are the boundary.'},
  ],
  verification: {
    ...verification,
    answers_reachable_inside_container: 'no (not mounted; verified by preflight probe)',
    scoring_outside_container: true,
  },
  notes: [value('--note', preflight ? 'Isolation preflight through the formal container path.' : 'Targeted retest in an answer-unreadable container.')],
  verdict: preflight ? preflightVerdict : null,
};

const redaction = await redactRunDir();
isolation.redaction = redaction;
relaySecret = '';
await writeFile(path.join(runDir, 'run.json'), JSON.stringify(runRecord, null, 2) + '\n', 'utf8');
await writeFile(path.join(runDir, 'trace.json'), JSON.stringify({
  trace_version: '0.2',
  run_id: runId,
  product: runRecord.product,
  adapter: runRecord.adapter,
  task: runRecord.task,
  model_condition: modelCondition,
  execution: runRecord.execution,
  observations: runRecord.observations,
  artifacts,
  evidence: [
    {kind: 'local_log', source: 'runner_archive', path: 'stdout.log'},
    {kind: 'local_log', source: 'runner_archive', path: 'stderr.log'},
    {kind: 'local_log', source: 'runner_archive', path: 'events.jsonl'},
  ],
  isolation,
  missing: runRecord.missing,
  verification: runRecord.verification,
  scoring_gate: 'score after container exit, host side only',
}, null, 2) + '\n', 'utf8');

cleanupNetwork();

const summary = {
  status: executionStatus,
  run_id: runId,
  run_dir: runDir,
  exit_code: run.status,
  timed_out: timedOut,
  artifacts,
  network,
  ...(preflight ? {verdict: runRecord.verdict, probe} : {}),
};
console.log(JSON.stringify(summary, null, 2));
process.exit(preflight
  ? (runRecord.verdict === 'boundary_holds' ? 0 : 1)
  : (executionStatus === 'completed' ? 0 : (executionStatus === 'timed_out' ? 124 : (run.status ?? 2))));
