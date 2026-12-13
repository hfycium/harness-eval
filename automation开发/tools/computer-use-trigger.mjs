#!/usr/bin/env node
import { appendFile, mkdir, readFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const args = process.argv.slice(2);
const HELP = `Usage:
  node automation开发/tools/computer-use-trigger.mjs preflight --product doubao-work|workbuddy [--profile <profiles.json>]
  node automation开发/tools/computer-use-trigger.mjs run --product doubao-work|workbuddy --prompt-file <prompt.md> [--input-file <file> ...] [--profile <profiles.json>] [--timeout 180]

This is a direct GUI flow: focus the product, open a fresh conversation, enter the prompt,
and submit it. It does not publish a Connector queue task or call the product's Connector.
File inputs are refused unless that product profile has a calibrated attach_file target.
This helper records visible Computer Use actions only; it cannot claim complete internal
product traces, token usage, artifact collection, or host scoring.`;

function option(name, fallback = null) {
  const i = args.indexOf(name);
  return i < 0 ? fallback : (args[i + 1] ?? fallback);
}

function options(name) {
  const values = [];
  for (let i = 0; i < args.length; i += 1) if (args[i] === name && args[i + 1]) values.push(args[++i]);
  return values;
}

function insideRepo(relative) {
  const target = path.resolve(repoRoot, relative);
  if (target !== repoRoot && !target.startsWith(repoRoot + path.sep)) throw new Error(`Path escapes repository: ${relative}`);
  return target;
}

function parseObject(text, label) {
  try { return JSON.parse(text); } catch { throw new Error(`${label} did not return valid JSON.`); }
}

async function createMcpClient(pluginRoot, log) {
  const serverPath = path.join(pluginRoot, 'mcp', 'server.mjs');
  await stat(serverPath);
  const child = spawn(process.execPath, [serverPath], {
    cwd: pluginRoot,
    env: { ...process.env, WINDOWS_COMPUTER_USE_SCOPE: 'active_window' },
    stdio: ['pipe', 'pipe', 'pipe'],
    windowsHide: true,
  });
  let buffer = '';
  let nextId = 1;
  const pending = new Map();
  child.stdout.setEncoding('utf8');
  child.stdout.on('data', chunk => {
    buffer += chunk;
    let newline;
    while ((newline = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, newline).trim();
      buffer = buffer.slice(newline + 1);
      if (!line) continue;
      let message;
      try { message = JSON.parse(line); } catch { continue; }
      const waiter = pending.get(message.id);
      if (!waiter) continue;
      pending.delete(message.id);
      if (message.error) waiter.reject(new Error(message.error.message ?? 'Computer Use MCP error'));
      else waiter.resolve(message.result);
    }
  });
  child.on('error', error => { for (const waiter of pending.values()) waiter.reject(error); pending.clear(); });

  const request = (method, params = {}, timeoutMs = 30000) => new Promise((resolve, reject) => {
    const id = nextId++;
    const timer = setTimeout(() => { pending.delete(id); reject(new Error(`Computer Use MCP ${method} timed out.`)); }, timeoutMs);
    pending.set(id, {
      resolve: value => { clearTimeout(timer); resolve(value); },
      reject: error => { clearTimeout(timer); reject(error); },
    });
    child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  await request('initialize', {
    protocolVersion: '2024-11-05', capabilities: {},
    clientInfo: { name: 'harness-eval-computer-use', version: '0.2.0' },
  });
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized', params: {} }) + '\n');

  return {
    async call(name, input = {}) {
      const timestamp = new Date().toISOString();
      const result = await request('tools/call', { name, arguments: input });
      const responseText = result?.content?.find(item => item.type === 'text')?.text ?? '';
      const payload = responseText ? parseObject(responseText, name) : result;
      await log({ timestamp, tool: name, arguments: input, result: payload });
      if (result?.isError || payload?.ok === false) throw new Error(`${name} failed: ${responseText.slice(0, 500)}`);
      return payload;
    },
    stop() { child.stdin.end(); setTimeout(() => { if (child.exitCode === null) child.kill(); }, 1200).unref(); },
  };
}

function point(target, configured) {
  if (Number.isFinite(configured?.x) && Number.isFinite(configured?.y)) return configured;
  if (Number.isFinite(configured?.x_ratio) && Number.isFinite(configured?.y_ratio)) {
    return {
      x: Math.round(target.boundingBox.x + target.boundingBox.width * configured.x_ratio),
      y: Math.round(target.boundingBox.y + target.boundingBox.height * configured.y_ratio),
    };
  }
  return null;
}

async function main() {
  if (args.includes('--help') || args.length === 0) { console.log(HELP); return; }
  const command = args[0];
  if (!['run', 'preflight'].includes(command)) throw new Error(HELP);
  const product = option('--product');
  if (!['doubao-work', 'workbuddy'].includes(product)) throw new Error('--product must be doubao-work or workbuddy.');
  if (command === 'run' && !option('--prompt-file')) throw new Error('--prompt-file is required.');

  const pluginRoot = process.env.HARNESS_WINDOWS_COMPUTER_USE_ROOT;
  if (!pluginRoot) throw new Error('Set HARNESS_WINDOWS_COMPUTER_USE_ROOT to the installed Windows Computer Use plugin directory.');
  const profilePath = insideRepo(option('--profile', 'automation开发/configs/computer-use-profiles.example.json'));
  const profiles = JSON.parse(await readFile(profilePath, 'utf8'));
  const profile = profiles[product];
  if (!profile?.window_title_contains || !profile?.new_conversation || !profile?.composer) {
    throw new Error(`${product} profile needs calibrated window_title_contains, new_conversation, and composer targets.`);
  }
  const inputFiles = options('--input-file').map(insideRepo);
  if (inputFiles.length && !profile.attach_file) {
    throw new Error(`${product} file attachment is not calibrated. Refusing to send a prompt that claims to include files.`);
  }
  const prompt = command === 'run' ? await readFile(insideRepo(option('--prompt-file')), 'utf8') : '';
  const timeoutSeconds = Number(option('--timeout', '180'));
  if (command === 'run' && (!Number.isInteger(timeoutSeconds) || timeoutSeconds < 1 || timeoutSeconds > 3600)) throw new Error('--timeout must be 1..3600 seconds.');

  const runId = `${new Date().toISOString().replaceAll(':', '').replaceAll('.', '-')}-${product}-computer-use`;
  const runDir = path.join(repoRoot, 'runs', '自动化', runId);
  await mkdir(path.join(runDir, 'computer-use'), { recursive: true });
  const logPath = path.join(runDir, 'computer-use', 'interaction.jsonl');
  const log = record => appendFile(logPath, JSON.stringify(record) + '\n', 'utf8');
  const mcp = await createMcpClient(pluginRoot, log);
  try {
    const windows = await mcp.call('windows_computer_use_list_windows');
    const candidates = (windows.windows ?? []).filter(window => window.controlType === 'Window'
      && window.boundingBox && String(window.name ?? '').toLowerCase().includes(profile.window_title_contains.toLowerCase()));
    if (candidates.length !== 1) throw new Error(`Expected one visible ${product} window; found ${candidates.length}.`);
    const target = candidates[0];
    await mcp.call('windows_computer_use_activate_window', { nativeWindowHandle: target.nativeWindowHandle, activate: true });
    await mcp.call('windows_computer_use_wait', { milliseconds: 400 });
    let foreground = await mcp.call('windows_computer_use_snapshot', { scope: 'active_window', includeScreenshot: false, maxDepth: 1, maxNodes: 12 });
    if (foreground.tree?.processId !== target.processId) throw new Error(`Target ${product} is not foreground; refusing UI actions.`);
    await log({ timestamp: new Date().toISOString(), event: 'run_start', run_id: runId, product_id: product, process_id: target.processId, input_paths: inputFiles.map(file => path.relative(repoRoot, file).replaceAll('\\', '/')), prompt_sha256: 'unknown' });
    if (command === 'preflight') {
      console.log(JSON.stringify({ status: 'computer_use_ready', product_id: product, window: target.name, process_id: target.processId }));
      return;
    }

    const newConversation = point(target, profile.new_conversation);
    const composer = point(target, profile.composer);
    const attachFile = point(target, profile.attach_file);
    if (!newConversation || !composer) throw new Error(`${product} profile targets are invalid.`);
    await mcp.call('windows_computer_use_click', { ...newConversation, processId: target.processId, button: 'left' });
    await mcp.call('windows_computer_use_wait', { milliseconds: 700 });
    await log({ timestamp: new Date().toISOString(), event: 'new_conversation_opened', run_id: runId, product_id: product, confirmed_by: 'Computer Use click receipt only' });
    for (const inputFile of inputFiles) {
      await mcp.call('windows_computer_use_click', { ...attachFile, processId: target.processId, button: 'left' });
      await mcp.call('windows_computer_use_wait', { milliseconds: 500 });
      await mcp.call('windows_computer_use_type_text', { text: inputFile, processId: target.processId });
      await mcp.call('windows_computer_use_keypress', { keys: profile.file_dialog_confirm_key ?? ['ENTER'], processId: target.processId });
      await mcp.call('windows_computer_use_wait', { milliseconds: 1200 });
      await log({ timestamp: new Date().toISOString(), event: 'file_attach_attempted', run_id: runId, file: path.relative(repoRoot, inputFile).replaceAll('\\', '/'), confirmation: 'requires_visual_review' });
    }
    await mcp.call('windows_computer_use_click', { ...composer, processId: target.processId, button: 'left' });
    await mcp.call('windows_computer_use_type_text', { text: prompt, processId: target.processId });
    await mcp.call('windows_computer_use_wait', { milliseconds: 300 });
    await mcp.call('windows_computer_use_keypress', { keys: profile.send_key ?? ['ENTER'], processId: target.processId });
    const submittedAt = new Date().toISOString();
    await log({ timestamp: submittedAt, event: 'prompt_submitted', run_id: runId, product_id: product, file_attachment_count: inputFiles.length, completion: 'unknown', artifact_collection: 'unavailable', token_usage: 'unknown', product_internal_trace: 'unavailable', host_scoring: 'not_run' });
    await mcp.call('windows_computer_use_wait', { milliseconds: Math.min(timeoutSeconds * 1000, 30000) });
    console.log(JSON.stringify({ status: 'submitted_needs_manual_completion_review', product_id: product, run_id: runId, evidence_dir: path.relative(repoRoot, path.join(runDir, 'computer-use')).replaceAll('\\', '/'), file_count: inputFiles.length, completion: 'unknown', artifact_collection: 'unavailable', token_usage: 'unknown', host_scoring: 'not_run' }));
  } finally {
    mcp.stop();
  }
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
