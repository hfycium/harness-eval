#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const runner = path.join(root, 'automation开发', 'isolation', 'run-dsh-container.mjs');
const args = process.argv.slice(2);
function option(name, fallback = null) {
  const index = args.indexOf(name);
  return index >= 0 ? args[index + 1] ?? fallback : fallback;
}
function insideRoot(file) {
  const absolute = path.resolve(root, file);
  const relative = path.relative(root, absolute);
  if (relative === '..' || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) throw new Error('Paths must stay inside the project.');
  return absolute;
}
function invoke(argv) {
  const result = spawnSync(process.execPath, [runner, ...argv], { cwd: root, encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 });
  if (result.stdout) process.stdout.write(result.stdout);
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
  return JSON.parse(result.stdout.trim());
}

const caseArg = option('--case');
const patchArg = option('--model-patch');
const timeout = option('--timeout', '900');
if (!caseArg || !patchArg || !/^\d+$/.test(timeout)) {
  console.error('Usage: node automation开发/isolation/run-dsh-task-with-preflight.mjs --case <case.json> --model-patch <repo-relative-patch.yml> [--timeout 900]');
  process.exit(2);
}

try {
  const caseFile = insideRoot(caseArg);
  const patchFile = insideRoot(patchArg);
  const rootReal = await realpath(root);
  const caseReal = await realpath(caseFile);
  const patchReal = await realpath(patchFile);
  if (!caseReal.startsWith(`${rootReal}${path.sep}`) || !patchReal.startsWith(`${rootReal}${path.sep}`)) throw new Error('Case and model patch must resolve inside the project.');
  const patchSha = createHash('sha256').update(await readFile(patchReal)).digest('hex');
  const caseRel = path.relative(root, caseReal).replaceAll('\\', '/');
  const patchRel = path.relative(root, patchReal).replaceAll('\\', '/');

  console.log('DSH 隔离预检：开始。通过后才会启动题目运行。');
  const output = invoke(['--preflight', '--model-patch', patchRel, '--timeout', '300']);
  const preflightId = output.run_id;
  if (!/^dsh-container-[A-Za-z0-9TZ._-]+$/.test(preflightId)) throw new Error('Cannot identify the DSH preflight run from Runner output.');
  if (output.status !== 'completed' || output.verdict !== 'boundary_holds') {
    console.error('DSH 隔离预检未通过，已停止；未启动题目运行。');
    process.exit(3);
  }
  const preflightRunPath = insideRoot(path.join('runs', 'isolated', preflightId, 'run.json'));
  const preflightRun = JSON.parse(await readFile(preflightRunPath, 'utf8'));
  if (preflightRun.run_id !== preflightId
      || preflightRun.verdict !== 'boundary_holds'
      || preflightRun.adapter?.source_config_sha256 !== patchSha) {
    console.error(`预检未通过或模型配置摘要不匹配，已停止；未启动题目运行。预检记录：${preflightRunPath}`);
    process.exit(3);
  }

  console.log(`隔离预检通过（${preflightId}）；启动单题本地改编评测。`);
  invoke(['--case', caseRel, '--model-patch', patchRel, '--preflight-ref', preflightId, '--timeout', timeout]);
} catch (error) {
  console.error(error?.message ?? String(error));
  process.exitCode = 2;
}
