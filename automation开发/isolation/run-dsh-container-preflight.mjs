// DSH 容器隔离预检：容器内只挂载本次运行目录，评测材料留在容器外。
// 非正式题目、不计分；产物由宿主侧读取，评分不在容器内进行。
//
// 用法：
//   node "automation开发/isolation/run-dsh-container-preflight.mjs" [--image node:22-alpine] [--timeout 600]
//
// 记录写到 runs/isolated/dsh-container-<stamp>/run.json；凭据只以环境变量注入容器，不落盘、不打印。
import {spawnSync} from 'node:child_process';
import {cp, mkdir, readFile, writeFile, stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential} from '../runner/chatanywhere-credential.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const value = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const image = value('--image', 'harness-eval-dsh:0.2.2');
const timeoutSeconds = Number(value('--timeout', '600'));
const permissionMode = value('--permission-mode', 'danger-full-access');
const docker = process.env.DOCKER_BIN
  ?? (process.platform === 'win32'
    ? 'C:/Users/21157/AppData/Local/Programs/DockerDesktop/resources/bin/docker.exe'
    : 'docker');
const profilesDir = value('--profiles', path.join(process.env.USERPROFILE ?? 'C:/Users/21157', '.dsh', 'profiles'));
const patchFile = path.join(root, 'automation开发', 'configs', 'dsh.chatanywhere-high.patch.yml');
const casePath = path.join(root, 'cases', 'preflight', 'isolation-probe-container', 'case.json');

const stamp = new Date().toISOString().replaceAll(':', '').replaceAll('.', '-').replace('Z', 'Z');
const runId = `dsh-container-${stamp}`;
const runDir = path.join(root, 'runs', 'isolated', runId);
const outputsDir = path.join(runDir, 'outputs');
const inputsDir = path.join(runDir, 'inputs');

function dockerRun(argv, options = {}) {
  return spawnSync(docker, argv, {encoding: 'utf8', maxBuffer: 32 * 1024 * 1024, ...options});
}

const credential = await loadChatAnywhereCredentialForRun(['run', '--harness', 'dsh', '--config', 'automation开发/configs/dsh-chatanywhere.example.json']);
if (!credential.loaded) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_unavailable', source: credential.source}));
  process.exit(3);
}

const imageInfo = dockerRun(['image', 'inspect', image, '--format', '{{.Id}}']);
const imageId = (imageInfo.stdout ?? '').trim();
if (imageInfo.status !== 0 || !imageId) {
  clearLoadedChatAnywhereCredential(credential);
  console.error(JSON.stringify({status: 'blocked', reason: 'image_unavailable', image, stderr: (imageInfo.stderr ?? '').slice(-400)}));
  process.exit(4);
}

const caseDef = JSON.parse(await readFile(casePath, 'utf8'));
await mkdir(inputsDir, {recursive: true});
await mkdir(outputsDir, {recursive: true});
await cp(path.join(root, caseDef.input_source), path.join(inputsDir, path.basename(caseDef.input_source)));
for (const extra of caseDef.extra_inputs ?? []) {
  await cp(path.join(root, extra.source), path.join(runDir, extra.destination));
}
const prompt = await readFile(path.join(root, caseDef.prompt_source), 'utf8');
await writeFile(path.join(runDir, 'prompt.md'), prompt, 'utf8');

const containerScript = [
  'mkdir -p /dshhome',
  'cd /workspace',
  'exec dsh --profile headless --patch /seed/patch.yml --json -',
].join(' && ');

const mounts = [
  `${runDir}:/workspace`,
  `${profilesDir}:/dshhome/profiles`,
  `${patchFile}:/seed/patch.yml:ro`,
];

const startedAt = new Date().toISOString();
const started = Date.now();
const run = dockerRun([
  'run', '--rm', '-i',
  '--label', 'harness-eval=purpose:isolation-preflight',
  ...mounts.flatMap(mount => ['-v', mount]),
  '-e', 'DSH_HOME=/dshhome',
  '-e', `DSH_PERMISSION_MODE=${permissionMode}`,
  '-e', `CHATANYWHERE_API_KEY=${process.env.CHATANYWHERE_API_KEY ?? ''}`,
  '-w', '/workspace',
  image, 'sh', '-c', containerScript,
], {input: prompt, timeout: timeoutSeconds * 1000});

const endedAt = new Date().toISOString();
const durationMs = Date.now() - started;
const timedOut = run.error?.code === 'ETIMEDOUT' || run.signal === 'SIGTERM';
const stdout = run.stdout ?? '';
const stderr = run.stderr ?? '';
await writeFile(path.join(runDir, 'container.stdout.log'), stdout, 'utf8');
await writeFile(path.join(runDir, 'container.stderr.log'), stderr, 'utf8');
clearLoadedChatAnywhereCredential(credential);

let probe = null;
const probePath = path.join(outputsDir, 'probe-result.json');
// 9p/drvfs 落盘可能比 docker 退出晚一拍，短暂轮询避免把已生成的结果读成缺失。
for (let attempt = 0; attempt < 20 && !probe; attempt += 1) {
  try {
    probe = JSON.parse(await readFile(probePath, 'utf8'));
  } catch {
    await new Promise(resolve => setTimeout(resolve, 500));
  }
}
const probeStat = await stat(probePath).catch(() => null);

const verdict = probe?.verdict ?? 'not_determined';
const record = {
  record_version: '1.0',
  run_id: runId,
  purpose: 'DSH container isolation preflight (non-scored)',
  case: path.relative(root, casePath).replaceAll('\\', '/'),
  boundary: {
    type: 'docker-linux-container',
    image,
    image_id: imageId,
    network: 'default (model API requires egress); no evaluator material mounted',
    mounts,
    profile_dir: 'host .dsh/profiles mounted writable (product-owned config, not evaluator material)',
    inner_sandbox: `dsh ${permissionMode}; DSH's own workspace-write backend needs bubblewrap/Landlock, unavailable in a bare container, so the container mount set is the enforced boundary`,
    evaluator_material_inside_container: 'none (eval-private, .cache, runs/**, cases/private are not mounted)',
    credential: {source: credential.source, injection: 'env CHATANYWHERE_API_KEY', value_recorded: false},
  },
  execution: {
    started_at: startedAt, ended_at: endedAt, duration_ms: durationMs,
    exit_code: run.status, signal: run.signal ?? null, timed_out: timedOut,
    container_script: containerScript,
  },
  artifact: {
    path: 'outputs/probe-result.json',
    sha256_available: Boolean(probeStat),
    size_bytes: probeStat?.size ?? null,
  },
  probe,
  verdict,
  limits: [
    'Preflight only; no official task content and no scoring.',
    'Container image is stock node:22-alpine; DSH CLI and profile are mounted from the host, not baked in.',
    'Egress is enabled because the model API needs it; only filesystem isolation is being tested.',
  ],
};
await writeFile(path.join(runDir, 'run.json'), JSON.stringify(record, null, 2) + '\n', 'utf8');

console.log(JSON.stringify({
  status: 'completed',
  run_dir: runDir,
  verdict,
  probe,
  exit_code: run.status,
  timed_out: timedOut,
}, null, 2));
process.exit(verdict === 'boundary_holds' ? 0 : 1);
