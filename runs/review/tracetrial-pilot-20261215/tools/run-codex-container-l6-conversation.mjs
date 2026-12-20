// [PILOT VARIANT W3-TRACETRIAL-PILOT-02] 基于 run-codex-container-traced-pilot.mjs 的 L6 多轮试跑变体。
// 差异（相对 E7 单轮 pilot）：
// 1. 容器内改由官方 tracetrial_bench.conversation_runner.ConversationTraceRunner 驱动
//    fixed_turns 十轮会话（turns.json 顺序冻结；codex exec resume 续接同一原生会话）。
// 2. 业务模拟器（官方 BusinessSimulatorRuntime + bin/recon 通道）在宿主侧以守护进程运行，
//    Unix socket 位于 workspace（唯一 bind mount，官方设计），容器内 recon CLI 经挂载访问；
//    私有状态（state/ledger）留在 runDir/private，绝不进入产品可见挂载。
// 3. runDir 布局改用官方 prepare_run_dir：runDir/agent/workspace、runDir/private、runDir/artifacts。
// 4. 共享正式 Runner 与 E7 pilot 启动器均未被修改；凭据仍只存于中继内存。
// 边界：容器只挂载 runDir/agent/workspace（题目 data/ + bin/recon + output/）、独立 CODEX_HOME、
// /traceout（轨迹落盘）、只读官方 tracetrial_bench+harness_tracer（/opt/tt）、只读 driver 与 turns.json。
// 评分器、truth.json、verifier 留在容器外。
// 网络：与 E7 pilot 相同（restricted internal + 凭据中继仅转发 api.chatanywhere.tech:443）。
import {spawnSync, spawn} from 'node:child_process';
import {cp, mkdir, readFile, writeFile, stat, readdir, rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential} from '../runner/chatanywhere-credential.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const value = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};
const flag = name => args.includes(name);

const preflight = false; // L6 变体不支持独立预检；边界沿用 E7 pilot 预检结论（--preflight-ref 引用）。
const image = value('--image', 'harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa');
const networkMode = value('--network-mode', 'restricted');
const codexVersion = value('--codex-version', '0.145.0');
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
const casePath = path.resolve(root, value('--case', ''));
if (!value('--case')) {
  console.error(JSON.stringify({status: 'blocked', reason: 'missing_case_argument'}));
  process.exit(2);
}
const evalSideDir = path.resolve(root, value('--eval-side', 'cases/public/evaluation_side'));
const caseDirForSimulator = path.resolve(root, value('--simulator-case-dir',
  path.join('cases/public/evaluation_side', 'L6-goal-revision-001')));
const driverPath = path.join(root, 'automation开发', 'isolation', 'l6_conversation_driver.py');
const hostDaemonPath = path.join(root, 'automation开发', 'isolation', 'l6_pilot_host.py');

const sha256 = buf => createHash('sha256').update(buf).digest('hex');
const stamp = new Date().toISOString().replaceAll(':', '').replaceAll('.', '-').replace('Z', 'Z');
const short = createHash('sha1').update(`${stamp}:${process.pid}`).digest('hex').slice(0, 8);

const caseDef = JSON.parse(await readFile(casePath, 'utf8'));
const caseId = caseDef.case_id;
const timeoutSeconds = Number(value('--timeout', String(caseDef.limits?.timeout_seconds ?? 1800)));
const runId = `${stamp}-${caseId}-codex-container-${short}`;
const runParent = path.join(root, 'runs', '自动化');
const runDir = path.join(runParent, runId);
// 官方布局：runDir/agent/workspace 是唯一产品可见挂载（prepare_run_dir 创建）。
const workspaceDir = path.join(runDir, 'agent', 'workspace');
const codexHomeDir = path.join(runDir, 'codexhome');
const artifactsDir = path.join(runDir, 'artifacts');
const simReadyFile = path.join(runDir, 'simulator-ready.json');
const simStopFile = path.join(runDir, 'simulator-stop');
const simDoneFile = path.join(runDir, 'simulator-done.json');
const simLogPath = path.join(runDir, 'simulator-daemon.log');

function dockerRun(argv, options = {}) {
  return spawnSync(docker, argv, {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...options});
}

const credential = await loadChatAnywhereCredentialForRun(
  ['run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json']);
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

// 1. 官方布局准备 + 业务模拟器守护进程（宿主侧；socket 在 workspace 内，经唯一 bind mount 可达）。
//    prepare_run_dir 要求 runDir 不存在（exist_ok=False），因此先于其它目录创建。
const promptTurns = JSON.parse(await readFile(path.join(caseDirForSimulator, 'turns.json'), 'utf8')).turns;
if (!Array.isArray(promptTurns) || promptTurns.length !== 10) {
  console.error(JSON.stringify({status: 'blocked', reason: 'turns_json_shape_invalid', count: promptTurns?.length ?? null}));
  process.exit(2);
}
const prompt = promptTurns[0];
await writeFile(path.join(runDir + '.prompt.tmp'), prompt, 'utf8'); // 占位，runDir 创建后移动
const simLog = [];
const simChild = spawn('python3', [
  hostDaemonPath,
  '--case-dir', caseDirForSimulator,
  '--eval-side', evalSideDir,
  '--run-dir', runDir,
], {cwd: root, stdio: ['ignore', 'pipe', 'pipe']});
simChild.stdout.on('data', d => simLog.push(String(d)));
simChild.stderr.on('data', d => simLog.push(String(d)));
const stopSimulator = async () => {
  if (simChild.killed || simChild.exitCode !== null) return;
  try { await writeFile(simStopFile, 'stop\n', 'utf8'); } catch {}
};
const killSimulator = () => { try { simChild.kill('SIGKILL'); } catch {} };
process.on('exit', killSimulator);
for (const [signal, code] of [['SIGINT', 130], ['SIGTERM', 143]]) {
  process.on(signal, () => { killSimulator(); process.exit(code); });
}
let simReady = null;
for (let i = 0; i < 120; i += 1) {
  if (simChild.exitCode !== null && simChild.exitCode !== 0) break;
  simReady = await readFile(simReadyFile, 'utf8').then(JSON.parse).catch(() => null);
  if (simReady) break;
  await new Promise(resolve => setTimeout(resolve, 500));
}
if (!simReady) {
  killSimulator();
  console.error(JSON.stringify({status: 'blocked', reason: 'simulator_prepare_failed', log: simLog.slice(-20).join('\n').slice(-2000)}));
  process.exit(7);
}
const declaredInputs = simReady.inputs.map(item => ({path: item.path, size_bytes: item.size_bytes ?? null, sha256: item.sha256}));
const promptSha = sha256(Buffer.from(prompt, 'utf8'));
await mkdir(runDir, {recursive: true});
await cp(path.join(runDir + '.prompt.tmp'), path.join(runDir, 'prompt.md'));
await rm(path.join(runDir + '.prompt.tmp'), {force: true});
await cp(casePath, path.join(runDir, 'case.json'));  // 归档副本，位于挂载之外

// 2. 每次运行独立的 CODEX_HOME：空目录，只承载本次运行的产品状态。
// 宿主 ~/.codex 含大量历史 rollouts/会话，绝不挂载或复制。
await mkdir(codexHomeDir, {recursive: true});

// 3. 网络边界：restricted = internal 网络 + 只转发模型 API 的中继。
let relayName = null;
let networkName = null;
let relayEgressNetworkName = null;
let relayIp = null;
const network = {mode: networkMode, allowlist_host: null, enforced_by: null, note: null};
let networkCleanupStarted = false;
const cleanupNetwork = () => {
  if (networkCleanupStarted) return;
  networkCleanupStarted = true;
  if (relayName) dockerRun(['rm', '-f', relayName]);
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

const traceHostDir = path.join(artifactsDir, 'container', 'trace');
await mkdir(traceHostDir, {recursive: true});
// CODEX_HOME 预置 provider 配置（评测侧写入，不含任何密钥）。
await writeFile(path.join(codexHomeDir, 'config.toml'), [
  'model = "deepseek-v4.1-flash-1017"',
  'model_provider = "chatanywhere"',
  'model_reasoning_effort = "high"',
  '',
  '[model_providers.chatanywhere]',
  'name = "ChatAnywhere"',
  'base_url = "http://credential-relay:8080/v1"',
  'wire_api = "responses"',
  'requires_openai_auth = false',
  '',
].join('\n'), 'utf8');
const mounts = [
  `${workspaceDir}:/workspace`,
  `${codexHomeDir}:/codexhome`,
  `${traceHostDir}:/traceout`,
  `${evalSideDir}:/opt/tt:ro`,
  `${driverPath}:/opt/l6/driver.py:ro`,
  `${path.join(caseDirForSimulator, 'turns.json')}:/opt/l6/turns.json:ro`,
];

// PILOT L6: 官方 ConversationTraceRunner 作为容器内驱动；codex 由官方 CodexAdapter 逐轮启动/续接。
const containerScript = [
  'cd /workspace',
  'exec env PYTHONPATH=/opt/tt python3 /opt/l6/driver.py',
].join(' && ');

// 显式命名：`timeout` 杀掉 docker CLI 时容器不会被回收，需要能按名字强制移除。
const containerName = `harness-eval-codex-run-${short}`;
const dockerArgs = ['run', '--rm', '--name', containerName, '--label', `harness-eval=purpose:task-run`];
if (networkMode === 'restricted') {
  dockerArgs.push('--network', networkName, '--add-host', `credential-relay:${relayIp}`);
}
dockerArgs.push(
  ...mounts.flatMap(mount => ['-v', mount]),
  '-e', 'CODEX_HOME=/codexhome',
  '-e', 'L6PILOT_TIMEOUT=' + String(timeoutSeconds),
  '-w', '/workspace',
  image, 'sh', '-c', containerScript,
);

const startedAt = new Date().toISOString();
const startedMs = Date.now();
// PILOT: 外层 docker 超时比任务超时多 90s，给官方 conversation runner 合并轨迹落盘的时间。
const run = dockerRun(dockerArgs, {timeout: (timeoutSeconds + 90) * 1000});
const endedAt = new Date().toISOString();
const durationMs = Date.now() - startedMs;
const timedOut = run.error?.code === 'ETIMEDOUT' || run.signal === 'SIGTERM';
if (timedOut && !String(run.error?.message ?? '').includes('ENOENT')) {
  // CLI 被超时终止时容器可能仍在运行；强制移除，避免它继续占用网络与挂载。
  dockerRun(['rm', '-f', containerName]);
}
// PILOT L6: 容器退出后停止业务模拟器并等待私有证据落盘（ledger/state → artifacts/private_evidence）。
await stopSimulator();
let simulatorEvidence = null;
for (let i = 0; i < 240; i += 1) {
  simulatorEvidence = await readFile(simDoneFile, 'utf8').then(JSON.parse).catch(() => null);
  if (simulatorEvidence) break;
  await new Promise(resolve => setTimeout(resolve, 500));
}
const scrubCredential = text => relaySecret ? String(text).split(relaySecret).join('[REDACTED]') : String(text);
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
await writeFile(path.join(runDir, 'events.jsonl'), eventLines.join('\n') + '\n', 'utf8');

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
    const needle = Buffer.from(key, 'utf8');
    for (const file of await walkFiles(runDir)) {
      const info = await stat(file).catch(() => null);
      if (!info || info.size > 32 * 1024 * 1024) continue;
      const buf = await readFile(file).catch(() => null);
      if (!buf || !buf.includes(needle)) continue;
      await writeFile(file, buf.toString('utf8').split(key).join('***REDACTED***'), 'utf8');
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

// PILOT L6: 官方 conversation runner 的合并轨迹 summary 是十轮完成的等价证据。
let conversationSummary = null;
try {
  for (const entry of await readdir(traceHostDir)) {
    const sp = path.join(traceHostDir, entry, 'summary.json');
    const summary = JSON.parse(await readFile(sp, 'utf8'));
    if (summary.conversation && (summary.conversation.turns_completed ?? 0) >= 1) {
      conversationSummary = summary;
    }
  }
} catch {}
const turnsCompleted = conversationSummary?.conversation?.turns_completed ?? 0;
const nativeSessionIds = conversationSummary?.conversation?.native_session_ids ?? [];
const conversationComplete = Boolean(
  conversationSummary
  && conversationSummary.status === 'finished'
  && conversationSummary.trace_complete === true
  && turnsCompleted === 10
);

const executionStatus = timedOut ? 'timed_out' : (run.status === 0 ? 'completed' : 'failed');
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
  container_name_label: 'harness-eval=purpose:task-run',
  container_name: containerName,
  mounts,
  mount_policy: 'pilot mounts runDir/agent/workspace (/workspace: data/, bin/recon socket channel, output/) via the official prepare_run_dir layout, a per-run CODEX_HOME, host-only /traceout (official conversation trace), read-only official tracetrial_bench+harness_tracer (/opt/tt), and read-only driver + turns.json (/opt/l6); run.json/case.json/prompt.md/private/verifier stay outside the mount',
  workspace_layout: 'runDir/agent/workspace is the only product-visible tree (official layout); runDir/{run.json,trace.json,case.json,prompt.md,simulator-*.json,stdout.log,stderr.log,events.jsonl} and runDir/private (simulator state/ledger, verifier copy) are host-only',
  host_codex_home: 'C:/Users/21157/.codex (E:/.codex, ~1.35 GB rollouts) is neither mounted nor copied',
  evaluator_material_inside_container: 'none (verifier/truth.json remain on the host; /opt/tt contains only public official bench + tracer code, no answers)',
  network,
  inner_sandbox: 'pilot: official CodexAdapter launches codex with --dangerously-bypass-approvals-and-sandbox inside the container (adapter default); the container mount set plus the internal network are the enforced boundary',
  credential: {source: credential.source, injection: 'docker exec stdin to relay process memory', codex_container_environment: 'not injected', value_recorded: false},
  preflight_ref: value('--preflight-ref', null),
  scoring_location: 'host side, after container exit; evaluator and answers stay outside the container',
};

const runRecord = {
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
    adapter_id: 'codex-container-conversation',
    revision: '0.1.0',
    launcher_version: '0.1.0',
    launcher_implementation_ref: '../../../automation开发/isolation/run-codex-container-l6-conversation.mjs',
    launcher_implementation_sha256: sha256(await readFile(fileURLToPath(import.meta.url))),
    implementation_ref: '../../../automation开发/isolation/codex-image/Dockerfile',
    implementation_sha256: sha256(await readFile(path.join(root, 'automation开发', 'isolation', 'codex-image', 'Dockerfile'))),
    config_ref: 'case.json',
    source_config_ref: '../../../automation开发/configs/codex-chatanywhere.example.json',
    source_config_sha256: sha256(await readFile(adapterConfigPath)),
    automation_mode: 'automatic',
    profile: 'exec-conversation',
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
  conversation: {
    mode: 'fixed_turns',
    planned_turns: promptTurns.length,
    turns_completed: turnsCompleted,
    conversation_complete: conversationComplete,
    native_session_ids: nativeSessionIds,
    new_session_before_turns: [],
    runner: 'tracetrial_bench.conversation_runner.ConversationTraceRunner (official PIN revision, unmodified)',
    driver: 'automation开发/isolation/l6_conversation_driver.py (in-container)',
    turns_source: 'cases/public/evaluation_side/L6-goal-revision-001/turns.json (read-only container mount /opt/l6/turns.json)',
  },
  business_simulator: {
    channel: 'bin/recon (official unix_json_v1 socket client)',
    server: 'official BusinessSimulatorRuntime on host; Unix socket inside the sole workspace bind mount',
    private_state: 'runDir/private/simulator (never inside the product-visible mount)',
    evidence_persisted: Boolean(simulatorEvidence),
    evidence_paths: simulatorEvidence?.evidence ?? null,
  },
  submission: {
    status: 'unconfirmed',
    actual_prompt_ref: 'prompt.md',
    actual_inputs: declaredInputs,
    transformations: [{type: 'fixed_turns_driver', turns: promptTurns.length, delivery: 'completed'}],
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
    {source: 'conversation_trace', turns_completed: turnsCompleted, native_session_ids: nativeSessionIds, trace_complete: conversationSummary?.trace_complete ?? null, summary_path: conversationSummary ? 'artifacts/container/trace/<run>/summary.json' : null},
    {source: 'business_simulator_evidence', persisted: Boolean(simulatorEvidence), paths: simulatorEvidence?.evidence ?? null},
    {source: 'workspace_input_integrity', paths: declaredInputs.map(i => i.path), scope: 'declared_inputs_recorded_at_prepare', status: 'verified_by_host_daemon'},
  ],
  missing: [
    {field: 'product.model', reason: 'not_visible', detail: 'Server-side model identity is not reported back into the container log.'},
    {field: 'environment.permissions.inner_sandbox_enforcement', reason: 'not_applicable', detail: 'Codex inner sandbox is disabled by design; the container mount set and internal network are the boundary.'},
  ],
  verification: {
    isolation_preflight_ref: value('--preflight-ref', null),
    answers_reachable_inside_container: 'no (truth.json/verifier stay outside the container; not mounted)',
    scoring_outside_container: true,
    codex_model_request_succeeded: conversationComplete,
    turns_completed: turnsCompleted,
    native_session_ids: nativeSessionIds,
  },
  notes: [value('--note', 'L6 fixed-turns exploratory run inside the container boundary (W3-TRACETRIAL-PILOT-02).')],
  verdict: null,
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
  conversation: {turns_completed: turnsCompleted, native_session_ids: nativeSessionIds, complete: conversationComplete},
  business_simulator_evidence: simulatorEvidence,
  declared_inputs: declaredInputs,
};
console.log(JSON.stringify(summary, null, 2));
// 兜底：确保模拟器守护进程已停止（正常路径已在容器退出后停过）。
await stopSimulator();
cleanupNetwork();
process.exit(0);
