#!/usr/bin/env node
// Manual collaboration relay CLI — the fallback transport used when the Host does
// not inject native Thread send/wait/read tools. It never sends messages and never
// accepts results; it only prepares copy-ready handoffs and records Worker replies.
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openCollaborationRepository } from './sqlite-repository.mjs';
import { prepareManualHandoff, submitManualResult, manualRelayStatus, readManualHandoff } from './mcp-server.mjs';
import { manualRelayPaths } from './manual-relay.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');

function parseArgs(argv) {
  const [command, ...rest] = argv;
  const flags = {};
  for (let index = 0; index < rest.length; index += 1) {
    const token = rest[index];
    if (!token.startsWith('--')) continue;
    const key = token.slice(2);
    const next = rest[index + 1];
    if (next === undefined || next.startsWith('--')) flags[key] = true;
    else { flags[key] = next; index += 1; }
  }
  return { command, flags };
}

function usage() {
  return [
    'Usage: node manual-relay-cli.mjs <command> [--flags]',
    '',
    '  handoff --task <taskId> --thread <threadId> --worker <label> [--db <path>] [--key <idempotencyKey>]',
    '  read    --dispatch <dispatchId> [--db <path>]',
    '  template --dispatch <dispatchId> [--db <path>]   # write an empty RESULT template into the relay inbox',
    '  submit  --task <taskId> --dispatch <dispatchId> --worker <label> --file <result.md> [--db <path>] [--root <dir>]',
    '  scan    [--thread <threadId>] [--settled] [--db <path>]'
  ].join('\n');
}

function databasePath(flags) {
  const configured = flags.db || process.env.COLLAB_DB_PATH;
  if (configured) return resolve(String(configured));
  const appData = process.env.LOCALAPPDATA || process.env.XDG_DATA_HOME || process.env.HOME;
  if (!appData) throw new Error('set --db or LOCALAPPDATA/XDG_DATA_HOME');
  return resolve(appData, 'HarnessEval', 'collaboration.sqlite');
}

function print(value) { process.stdout.write(`${JSON.stringify(value, null, 2)}\n`); }

async function main() {
  const { command, flags } = parseArgs(process.argv.slice(2));
  if (!command || command === 'help' || command === '--help') { process.stdout.write(`${usage()}\n`); return; }
  const root = typeof flags.root === 'string' ? resolve(flags.root) : repoRoot;
  const repository = openCollaborationRepository(databasePath(flags));
  try {
    if (command === 'handoff') {
      const prepared = await prepareManualHandoff(repository, {
        taskId: flags.task,
        threadId: flags.thread,
        workerLabel: flags.worker,
        confirmation: 'CONFIRM_MANUAL_HANDOFF',
        observedState: 'idle',
        observedAt: new Date().toISOString(),
        idempotencyKey: typeof flags.key === 'string' ? flags.key : undefined
      }, root, root);
      print({ sendAllowed: prepared.sendAllowed, reason: prepared.reason, dispatchId: prepared.dispatchId, workerLabel: prepared.workerLabel, packagePath: prepared.packagePath, relayResultPath: prepared.relayResultPath, promptBytes: prepared.promptBytes, prompt: prepared.prompt || null, promptTemplate: prepared.promptTemplate || null });
      return;
    }
    if (command === 'read') { print(readManualHandoff(repository, { dispatchId: flags.dispatch })); return; }
    if (command === 'template') {
      const handoff = readManualHandoff(repository, { dispatchId: flags.dispatch });
      const paths = await manualRelayPaths(root, flags.dispatch);
      await mkdir(paths.directory, { recursive: true });
      await writeFile(paths.resultPath, `${handoff.promptTemplate}\n`, 'utf8');
      print({ templateWritten: paths.resultPath, workerLabel: handoff.workerLabel, note: '把该文件内容复制给 Worker；Worker 回填后保存，再用 submit 命令回传。' });
      return;
    }
    if (command === 'submit') {
      if (!flags.file) throw new Error('--file <result.md> is required');
      const replyText = await readFile(resolve(String(flags.file)), 'utf8');
      const submitted = await submitManualResult(repository, {
        taskId: flags.task,
        dispatchId: flags.dispatch,
        workerLabel: flags.worker,
        confirmation: 'CONFIRM_MANUAL_REPLY',
        replyText
      }, root);
      print({ taskId: submitted.task.id, taskStatus: submitted.task.status, dispatchId: submitted.dispatch.dispatchId, dispatchState: submitted.dispatch.state, requiresPrimaryAcceptance: submitted.requiresPrimaryAcceptance, parseSource: submitted.parseSource, warnings: submitted.warnings });
      return;
    }
    if (command === 'scan') {
      const status = await manualRelayStatus(repository, { threadId: typeof flags.thread === 'string' ? flags.thread : null, includeSettled: flags.settled === true }, root, { includePreview: true });
      print(status);
      return;
    }
    throw new Error(`unknown command: ${command}\n${usage()}`);
  } finally {
    repository.close();
  }
}

main().catch(error => {
  process.stderr.write(`${JSON.stringify({ code: error.code || 'ERROR', message: error.message, details: error.details || undefined })}\n`);
  process.exitCode = 1;
});
