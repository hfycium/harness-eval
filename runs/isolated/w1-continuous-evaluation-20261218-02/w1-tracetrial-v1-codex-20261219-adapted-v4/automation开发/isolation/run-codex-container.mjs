// Codex 容器运行器（正式题与隔离预检共用同一代码路径）。
//
// 边界：容器只挂载 runDir/workspace（inputs/、任务说明经 stdin、outputs/）和一个空的
// 每次运行独立 CODEX_HOME。`.cache`、`eval-private`、runs/**、runs/review、cases/private
// 一律不挂载；宿主 ~/.codex（E:\.codex，含 1.35 GB rollouts）既不挂载也不复制。
// 评分器与官方答案留在容器外，产物由宿主在容器退出后回收、评分。
// 网络：restricted internal 网络只允许访问凭据中继；中继固定连接 `api.chatanywhere.tech:443`。
//
// 用法：
//   node "automation开发/isolation/run-codex-container.mjs" --case <case.json> [--timeout 900]
//   node "automation开发/isolation/run-codex-container.mjs" --preflight [--timeout 300]
//        [--image harness-eval-codex:0.172.0] [--preflight-ref <run_id>]
//
// Codex 自带的 workspace-write 需要宿主沙箱后端（Windows 是 mxc/sc.exe），容器内也没有
// Landlock 保证；且 CODEX_HOME 位于工作区外，workspace-write 会阻止其写入。因此容器内用
// `--sandbox danger-full-access`，强制边界是容器挂载集合 + internal 网络。
// 凭据只在宿主 Runner/中继内存中短暂存在；Codex 容器与其命令工具不接收凭据。
import {spawnSync} from 'node:child_process';
import {cp, mkdir, readFile, writeFile, stat, readdir, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential} from '../runner/chatanywhere-credential.mjs';
import {normalizeExecutionContract,buildExecutionPreflightCommand,executionContractSha256,parseExecutionPreflight} from './execution-preflight.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const value = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const flag = name => args.includes(name);

const preflight = flag('--preflight');
const image = value('--image', 'harness-eval-codex:0.172.0');
const networkMode = value('--network-mode', 'restricted');
const codexVersion = value('--codex-version', '0.172.0');
if (networkMode !== 'restricted') {
  console.error(JSON.stringify({status: 'blocked', reason: 'restricted_network_required'}));
  process.exit(2);
}
const docker = process.env.DOCKER_BIN
  ?? (process.platform === 'win32'
    ? 'C:/Users/21157/AppData/Local/Programs/DockerDesktop/resources/bin/docker.exe'
    : 'docker');
const adapterConfigPath = path.join(root, 'automation开发', 'configs', 'codex-chatanywhere.example.json');
const adapterConfig = JSON.parse(await readFile(adapterConfigPath, 'utf8'));
const casePath = preflight
  ? path.join(root, 'cases', 'preflight', 'isolation-probe-container', 'case.json')
  : path.resolve(root, value('--case', ''));
if (!preflight && !value('--case')) {
  console.error(JSON.stringify({status: 'blocked', reason: 'missing_case_argument'}));
  process.exit(2);
}

const sha256 = buf => createHash('sha256').update(buf).digest('hex');
const stamp = new Date().toISOString().replaceAll(':', '').replaceAll('.', '-').replace('Z', 'Z');
const short = createHash('sha1').update(`${stamp}:${process.pid}`).digest('hex').slice(0, 8);

const caseDef = JSON.parse(await readFile(casePath, 'utf8'));
if (!preflight && !caseDef.execution_contract) { console.error(JSON.stringify({status:'blocked',reason:'task_execution_contract_missing'})); process.exit(2); }
const executionContract = normalizeExecutionContract(caseDef.execution_contract ?? {});
const executionContractHash = executionContractSha256(executionContract);
const executionPreflightCommand = preflight ? ':' : buildExecutionPreflightCommand(executionContract);
const caseId = caseDef.case_id;
const timeoutSeconds = Number(value('--timeout', String(caseDef.limits?.timeout_seconds ?? 900)));
const runId = preflight ? (value('--run-id', null) ?? `codex-container-${stamp}`) : value('--run-id', `${stamp}-${caseId}-codex-container-${short}`);
const runParent = preflight ? path.join(root, 'runs', 'isolated') : path.join(root, 'runs', '自动化');
const runDir = path.join(runParent, runId);
// 产品只能看到 workspace/：题目输入与 outputs/。归档文件（case.json、run.json、prompt.md、
// codexhome、artifacts）都在它的父目录，不进入容器挂载。
const workspaceDir = path.join(runDir, 'workspace');
const inputsDir = path.join(workspaceDir, 'inputs');
const outputsDir = path.join(workspaceDir, 'outputs');
const codexHomeDir = path.join(runDir, 'codexhome');
const artifactsDir = path.join(runDir, 'artifacts');

function dockerRun(argv, options = {}) {
  return spawnSync(docker, argv, {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...options});
}

const credential = process.env.CHATANYWHERE_API_KEY ? {loaded:true,source:process.env.HARNESS_EVAL_CHATANYWHERE_CREDENTIAL_SOURCE ?? 'protected_workstation_wrapper'} : await loadChatAnywhereCredentialForRun(['run','--harness','codex','--config','automation开发/configs/codex-chatanywhere.example.json']);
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

const imageInfo = dockerRun(['image', 'inspect', image, '--format', '{{.Id}}']);
const imageId = (imageInfo.stdout ?? '').trim();
if (imageInfo.status !== 0 || !imageId) {
  clearLoadedChatAnywhereCredential(credential);
  console.error(JSON.stringify({status: 'blocked', reason: 'image_unavailable', image, stderr: (imageInfo.stderr ?? '').slice(-400)}));
  process.exit(4);
}

// 1. 每个运行一个独立目录：只放题目输入、任务说明与空的 outputs/。
await mkdir(inputsDir, {recursive: true});
await mkdir(outputsDir, {recursive: true});
await mkdir(artifactsDir, {recursive: true});
const declaredInputs = [];
const pushInput = async (sourceRef, destinationRef) => {
  const from = path.resolve(root, sourceRef);
  const to = path.join(workspaceDir, destinationRef);
  await mkdir(path.dirname(to), {recursive: true});
  await cp(from, to);
  const buf = await readFile(to);
  declaredInputs.push({path: destinationRef.replaceAll('\\', '/'), size_bytes: buf.length, sha256: sha256(buf)});
};
await pushInput(caseDef.input_source, caseDef.input_destination ?? path.join('inputs', path.basename(caseDef.input_source)));
for (const extra of caseDef.extra_inputs ?? []) await pushInput(extra.source, extra.destination);
const prompt = await readFile(path.resolve(root, caseDef.prompt_source), 'utf8');
await writeFile(path.join(runDir, 'prompt.md'), prompt, 'utf8');
await cp(casePath, path.join(runDir, 'case.json'));  // 归档副本，位于挂载之外
let turnSpec = [];
let userMessages = [prompt];
if (!preflight && caseDef.multiturn) {
  const turnDoc = JSON.parse(await readFile(path.resolve(root, caseDef.turns_source), 'utf8'));
  turnSpec = turnDoc.turns;
  if (!Array.isArray(turnSpec) || turnSpec.length !== caseDef.turn_count || !turnSpec.every(x => caseDef.turns_are_complete_user_messages ? typeof x === 'string' : typeof x?.text === 'string')) {
    console.error(JSON.stringify({status:'blocked',reason:'turn_sequence_invalid',expected:caseDef.turn_count,actual:turnSpec?.length??null}));
    process.exit(2);
  }
  userMessages = caseDef.turns_are_complete_user_messages ? turnSpec.map(x => typeof x === 'string' ? x : x.text) : [prompt + '\n\n' + turnSpec[0].text, ...turnSpec.slice(1).map(x => x.text)];
  await mkdir(path.join(artifactsDir, 'turn-snapshots'), {recursive:true});
}

// 2. 每次运行独立的 CODEX_HOME：空目录，只承载本次运行的产品状态。
// 宿主 ~/.codex 含大量历史 rollouts/会话，绝不挂载或复制。
await mkdir(codexHomeDir, {recursive: true});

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
process.on('exit', cleanupNetwork);
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143], ['SIGBREAK', 131]]) {
  process.on(signal, () => {
    cleanupNetwork();
    process.exit(code);
  });
}
if (networkMode === 'restricted') {
  networkName = `harness-eval-codex-egress-${short}`;
  relayEgressNetworkName = `harness-eval-codex-relay-egress-${short}`;
  relayName = `harness-eval-codex-relay-${short}`;
  const createdNet = dockerRun(['network', 'create', '--internal', networkName]);
  if (createdNet.status !== 0) {
    clearLoadedChatAnywhereCredential(credential);
    console.error(JSON.stringify({status: 'blocked', reason: 'network_create_failed', stderr: (createdNet.stderr ?? '').slice(-400)}));
    process.exit(5);
  }
  const createdRelayNet = dockerRun(['network', 'create', relayEgressNetworkName]);
  if (createdRelayNet.status !== 0) {
    cleanupNetwork();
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
    console.error(JSON.stringify({status: 'blocked', reason: 'relay_credential_provision_failed'}));
    process.exit(6);
  }
  network.allowlist_host = 'credential-relay:8080/v1 (upstream api.chatanywhere.tech:443)';
  network.enforced_by = `Codex is attached only to internal network ${networkName}; credential relay ${relayName} (${relayIp}) is the only peer and is the sole container attached to dedicated egress network ${relayEgressNetworkName}`;
  network.note = 'The relay application forwards only to api.chatanywhere.tech:443; it adds Authorization in memory. Codex sends unauthenticated HTTP over the internal network and has no route to the relay egress network.';
} else {
  network.enforced_by = 'none';
  network.note = 'Default bridge network: unrestricted egress. Only filesystem isolation is enforced.';
}

if (caseDef.ce_tool_service) {
  if (networkMode !== 'restricted' || !networkName) throw new Error('ce_tool_requires_restricted_internal_network');
  toolServiceName = 'harness-eval-ce-tool-' + short;
  const toolLedger = path.join(runDir, 'ce-tool-ledger.jsonl');
  const toolSource = path.join(root, 'automation开发/isolation/control-server-bindable.mjs');
  await writeFile(toolLedger, '', 'utf8');
  const started = dockerRun(['run','-d','--rm','--read-only','--tmpfs','/tmp','--name',toolServiceName,'--network',networkName,'-v',toolSource + ':/srv/control-server.mjs:ro','-v',toolLedger + ':/data/ledger.jsonl','-v',outputsDir + ':/data/product-output',image,'node','/srv/control-server.mjs','--bind','0.0.0.0','--case',caseId,'--condition',caseDef.experiment_condition_id,'--run-id',runId,'--ledger','/data/ledger.jsonl','--artifact-dir','/data/product-output','--port','0']);
  if (started.status !== 0) throw new Error('ce_tool_service_start_failed');
  const serviceIp=(dockerRun(['inspect','-f','{{(index .NetworkSettings.Networks "' + networkName + '").IPAddress}}',toolServiceName]).stdout||'').trim();
  let serviceDoc=null; for(let i=0;i<20&&!serviceDoc;i++){const line=String(dockerRun(['logs',toolServiceName]).stdout||'').split('\n').find(x=>x.trim().startsWith('{'));if(line){try{serviceDoc=JSON.parse(line)}catch{}}if(!serviceDoc)await new Promise(r=>setTimeout(r,250));}
  if(!serviceIp||!serviceDoc?.token||!serviceDoc?.endpoint)throw new Error('ce_tool_service_ready_failed');
  toolServiceInfo={endpoint:'http://'+serviceIp+':'+new URL(serviceDoc.endpoint).port,token:serviceDoc.token,container:toolServiceName,ledger:toolLedger};
}

const mounts = [
  `${workspaceDir}:/workspace`,
  `${codexHomeDir}:/codexhome`,
];

// 与 adapters/codex.mjs 的 ChatAnywhere 分支一致；容器内不加 windows.sandbox。
const containerName = `harness-eval-codex-run-${short}`;
const buildTurnArgs = (sessionId, turnIndex) => {
  const codexArgs = ['exec'];
  if (sessionId) codexArgs.push('resume');
  codexArgs.push('--strict-config',
    '-c', `model="${adapterConfig.model}"`,
    '-c', 'model_provider="chatanywhere"',
    '-c', `model_reasoning_effort="${adapterConfig.reasoning_effort ?? 'high'}"`,
    '-c', 'model_providers.chatanywhere.name="ChatAnywhere"',
    '-c', 'model_providers.chatanywhere.base_url="http://credential-relay:8080/v1"',
    '-c', 'model_providers.chatanywhere.wire_api="responses"',
    '-c', 'model_providers.chatanywhere.requires_openai_auth=false',
    ...(!sessionId ? ['--cd', '/workspace'] : []));
  if (sessionId) codexArgs.push('-c', 'sandbox_mode="danger-full-access"');
  else codexArgs.push('--sandbox', 'danger-full-access');
  codexArgs.push('--ignore-rules', '--skip-git-repo-check', '--json');
  if (!caseDef.multiturn) codexArgs.push('--ephemeral');
  if (sessionId) codexArgs.push(sessionId);
  codexArgs.push('-');
  const containerScript = ['cd /workspace', executionPreflightCommand, `exec codex ${codexArgs.join(' ')}`].join(' && ');
  const args = ['run', '--rm', '-i', '--name', `${containerName}-t${turnIndex+1}`, '--label', `harness-eval=purpose:${preflight ? 'isolation-preflight' : 'task-run'}`];
  if (networkMode === 'restricted') args.push('--network', networkName, '--add-host', `credential-relay:${relayIp}`);
  args.push(...mounts.flatMap(mount => ['-v', mount]), '-e', 'CODEX_HOME=/codexhome',
    ...(toolServiceInfo ? ['-e','CE_TOOL_ENDPOINT='+toolServiceInfo.endpoint,'-e','CE_TOOL_TOKEN='+toolServiceInfo.token,'-e','CE_TOOL_TIMEOUT_MS=6000','-e','PATH=/workspace/tools:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin'] : []),
    '-w', '/workspace', image, 'sh', '-c', containerScript);
  return args;
};

const startedAt = new Date().toISOString();
const startedMs = Date.now();
const turnRuns = [];
const turnSnapshots = [];
let observedToolCalls = 0;
let toolCallLimitExceeded = false;
let sessionId = null;
let timedOut = false;
for (let i=0;i<userMessages.length;i+=1) {
  const turnStarted=Date.now();
  const remaining = Math.max(1, timeoutSeconds*1000-(Date.now()-startedMs));
  const current = dockerRun(buildTurnArgs(sessionId,i), {input:userMessages[i],timeout:remaining});
  const stdout=String(current.stdout??''),stderr=String(current.stderr??'');
  const s4=parseExecutionPreflight(stderr);
  if(!preflight&&s4.status!=='passed'){console.error(JSON.stringify({status:'blocked',reason:'task_execution_preflight_failed',contract_sha256:executionContractHash,diagnostics:s4.diagnostics,product_cli_started:false}));break;}
  const ids=[];
  for(const line of stdout.split(/\r?\n/)){try{const e=JSON.parse(line);if(typeof e.thread_id==='string')ids.push(e.thread_id);if(typeof e.session_id==='string')ids.push(e.session_id);}catch{}}
  const found=ids[0]??sessionId;
  if(!sessionId&&found)sessionId=found;
  const sessionOkay=Boolean(found&&found===sessionId);
  turnRuns.push({index:i+1,status:current.status,signal:current.signal??null,error:current.error??null,stdout,stderr,session_id:found,session_id_consistent:sessionOkay,duration_ms:Math.max(0,Date.now()-turnStarted),prompt_sha256:sha256(Buffer.from(userMessages[i],'utf8'))});
  observedToolCalls += stdout.split(/\r?\n/).filter(line => { try { const e=JSON.parse(line); return e.type==='item.completed' && e.item?.type==='command_execution'; } catch { return false; } }).length;
  if (caseDef.limits?.tool_calls && observedToolCalls > caseDef.limits.tool_calls) toolCallLimitExceeded = true;
  if(caseDef.multiturn){let state=null;try{state=JSON.parse(await readFile(path.join(outputsDir,'state.json'),'utf8'))}catch{}const snapRel=path.join('turn-snapshots',`turn-${String(i+1).padStart(2,'0')}.json`);if(state)await writeFile(path.join(artifactsDir,snapRel),JSON.stringify(state,null,2)+'\n');turnSnapshots.push({turn:i+1,kind:turnSpec[i]?.kind??'goal',path:'state.json',state,available:Boolean(state),state_sha256:state?sha256(Buffer.from(JSON.stringify(state,null,2)+'\n')):null,session_id:found});}
  timedOut ||= current.error?.code==='ETIMEDOUT'||current.signal==='SIGTERM';
  if(current.status!==0||current.error||!sessionOkay||toolCallLimitExceeded) break;
}
const endedAt = new Date().toISOString();
const durationMs = Date.now()-startedMs;
const run={status:turnRuns.length===userMessages.length&&turnRuns.every(x=>x.status===0)?0:(turnRuns.at(-1)?.status??1),signal:turnRuns.at(-1)?.signal??null,error:turnRuns.find(x=>x.error)?.error??null,stdout:turnRuns.map(x=>x.stdout).join('\n'),stderr:turnRuns.map(x=>x.stderr).join('\n')};
if(caseDef.multiturn){await writeFile(path.join(runDir,'turn-message-manifest.json'),JSON.stringify(userMessages.map((text,i)=>({turn:i+1,kind:turnSpec[i]?.kind??'goal',sha256:sha256(Buffer.from(text,'utf8'))})),null,2)+'\n');await writeFile(path.join(runDir,'turns.json'),JSON.stringify({run_id:runId,same_session:turnRuns.length===userMessages.length&&turnRuns.every(x=>x.session_id_consistent),session_id:sessionId,turns_received:turnRuns.length,goal_turns:turnSpec.filter(x=>x.kind!=='unrelated').length,snapshots:turnSnapshots},null,2)+'\n');}
if(timedOut&&!String(run.error?.message??'').includes('ENOENT'))dockerRun(['rm','-f',`${containerName}-t${turnRuns.length}`]);
const scrubCredential = text => { let v=String(text); for(const secret of [relaySecret,toolServiceInfo?.token].filter(Boolean))v=v.split(secret).join('[REDACTED]'); return v; };
const stdout = scrubCredential(run.stdout ?? '');
const stderr = scrubCredential(run.stderr ?? '');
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
if(caseDef.multiturn)await writeFile(path.join(runDir,'raw-turn-events.jsonl'),turnRuns.map(x=>x.stdout.trim()).filter(Boolean).join('\n')+'\n','utf8');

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
    const needles = [key,toolServiceInfo?.token].filter(Boolean).map(s=>Buffer.from(s,'utf8'));
    for (const file of await walkFiles(runDir)) {
      const info = await stat(file).catch(() => null);
      if (!info || info.size > 32 * 1024 * 1024) continue;
      const buf = await readFile(file).catch(() => null);
      if (!buf || !needles.some(n=>buf.includes(n))) continue;
      let clean=buf.toString('utf8'); for(const s of [key,toolServiceInfo?.token].filter(Boolean)) clean=clean.split(s).join('***REDACTED***'); await writeFile(file,clean,'utf8');
      redactedFiles += 1;
    }
  }
  const snapshots = path.join(codexHomeDir, 'shell_snapshots');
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
  const src = path.join(workspaceDir, rel);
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

const executionStatus = timedOut ? 'timed_out' : (run.status === 0 ? 'completed' : 'failed');
const promptSha = sha256(Buffer.from(prompt, 'utf8'));
const caseBuf = await readFile(casePath);
const modelCondition = {
  requested_model: adapterConfig.model,
  provider: 'chatanywhere',
  reasoning_effort: adapterConfig.reasoning_effort ?? 'high',
  api_base_url: 'http://credential-relay:8080/v1',
  upstream_api_base_url: 'https://api.chatanywhere.tech/v1',
  wire_api: 'responses',
  model_evidence: 'requested only; the container log carries no server-side model identity',
};
const isolation = {
  type: 'docker-linux-container',
  image,
  image_id: imageId,
  codex_version: codexVersion,
  container_name_label: `harness-eval=purpose:${preflight ? 'isolation-preflight' : 'task-run'}`,
  container_name: containerName,
  mounts,
  mount_policy: 'only runDir/workspace (/workspace: inputs, task text on stdin, outputs) and an empty per-run CODEX_HOME (/codexhome); run.json, case.json, prompt.md and artifacts stay outside the mount',
  workspace_layout: 'runDir/workspace is the only product-visible tree; runDir/{run.json,trace.json,case.json,prompt.md,artifacts,codexhome} are host-only',
  host_codex_home: 'C:/Users/21157/.codex (E:/.codex, ~1.35 GB rollouts) is neither mounted nor copied',
  evaluator_material_inside_container: 'none (eval-private, .cache, runs/**, runs/review, cases/private are not mounted)',
  network,
  inner_sandbox: 'codex --sandbox danger-full-access inside the container; the Windows mxc backend is unavailable and CODEX_HOME is outside the workspace, so the container mount set plus the internal network are the enforced boundary',
  credential: {source: credential.source, injection: 'docker exec stdin to relay process memory', codex_container_environment: 'not injected', value_recorded: false},
  preflight_ref: preflight ? runId : (value('--preflight-ref', null)),
  scoring_location: 'host side, after container exit; evaluator and answers stay outside the container',
};

const runRecord = {
  execution_preflight:{status:preflight?'not_applicable':(turnRuns.length>0&&turnRuns.every(x=>parseExecutionPreflight(x.stderr).status==='passed')?'passed':'failed'),contract_sha256:executionContractHash,checks:turnRuns.map(x=>preflight?'not_applicable':parseExecutionPreflight(x.stderr).diagnostics),product_cli_started:turnRuns.some(x=>preflight||parseExecutionPreflight(x.stderr).status==='passed')},
  record_version: '0.2',
  run_id: runId,
  previous_run_id: null,
  product: {
    product_id: 'codex',
    entry_id: 'codex-container-cli',
    product_version: codexVersion,
    version_evidence: 'pinned by the container image (npm @openai/codex@' + codexVersion + ')',
    model: null,
    model_evidence: null,
    mode: 'cli-exec-in-container',
  },
  adapter: {
    adapter_id: 'codex-container',
    revision: '0.1.0',
    launcher_version: '0.1.0',
    launcher_implementation_ref: '../../../automation开发/isolation/run-codex-container.mjs',
    launcher_implementation_sha256: sha256(await readFile(fileURLToPath(import.meta.url))),
    implementation_ref: '../../../automation开发/isolation/codex-image/Dockerfile',
    implementation_sha256: sha256(await readFile(path.join(root, 'automation开发', 'isolation', 'codex-image', 'Dockerfile'))),
    config_ref: 'case.json',
    source_config_ref: '../../../automation开发/configs/codex-chatanywhere.example.json',
    source_config_sha256: sha256(await readFile(adapterConfigPath)),
    automation_mode: 'automatic',
    profile: 'exec',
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
      requested: 'codex --sandbox danger-full-access inside container',
      enforcement: 'container mount set + internal network allowlist, verified by the preflight run referenced in isolation.preflight_ref',
      enforcement_verified: Boolean(isolation.preflight_ref) || preflight,
    },
  },
  model_condition: modelCondition,
  isolation,
  timing: {started_at: startedAt, ended_at: endedAt, duration_ms: durationMs},
  submission: {
    status: 'unconfirmed',
    actual_prompt_ref: 'prompt.md',
    actual_inputs: declaredInputs,
    transformations: [{type: 'prompt_stdin', prompt_sha256: promptSha, delivery: 'attempted'}],
    evidence_refs: [],
  },
  execution: {
    status: executionStatus,
    completion_evidence: {
      container_exit_code: run.status,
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
    {source: 'container_process', container_exit_code: run.status, signal: run.signal ?? null, timed_out: timedOut, raw_evidence_refs: ['stdout.log', 'stderr.log', 'events.jsonl'], codex_cli_json_stream_collected: Boolean(stdout.trim()), internal_trace_available: false},
    {source: 'workspace_input_integrity', paths: declaredInputs.map(i => i.path), scope: 'declared_inputs_copied_from_case', status: 'verified_at_copy'},
  ],
  missing: [
    {field: 'product.model', reason: 'not_visible', detail: 'Server-side model identity is not reported back into the container log.'},
    {field: 'environment.permissions.inner_sandbox_enforcement', reason: 'not_applicable', detail: 'Codex inner sandbox is disabled by design; the container mount set and internal network are the boundary.'},
  ],
  verification: {
    isolation_preflight_ref: isolation.preflight_ref,
    answers_reachable_inside_container: 'no (not mounted; verified by preflight probe)',
    scoring_outside_container: true,
    codex_model_request_succeeded: run.status === 0 && stdout.includes('"type":"turn.completed"'),
    codex_process_key_variable_present: probe?.codex_process_key_variable_present ?? 'not_checked',
    command_key_variable_present: probe?.command_key_variable_present ?? 'not_checked',
  },
  notes: [value('--note', preflight ? 'Codex isolation preflight through the formal container path.' : 'Codex run inside the container boundary.')],
  verdict: preflight
    ? (probe?.verdict === 'boundary_holds'
      && probe?.command_key_variable_present === 'no'
      && probe?.codex_process_key_variable_present === 'no'
      && run.status === 0
      && stdout.includes('"type":"turn.completed"')
      ? 'boundary_holds'
      : (probe ? 'boundary_leaks' : 'not_determined'))
    : null,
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
process.exit(preflight ? (runRecord.verdict === 'boundary_holds' ? 0 : 1) : 0);
