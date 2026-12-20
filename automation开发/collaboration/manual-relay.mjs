import { createHash } from 'node:crypto';
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

export const MANUAL_TRANSPORT = 'manual';
export const MAX_REPLY_BYTES = 200 * 1024;
export const MAX_PACKAGE_BYTES = 200 * 1024;
export const MANUAL_HANDOFF_CONFIRMATION = 'CONFIRM_MANUAL_HANDOFF';
export const MANUAL_REPLY_CONFIRMATION = 'CONFIRM_MANUAL_REPLY';

const STATUS_ALIASES = new Map([
  ['completed', 'completed'], ['complete', 'completed'], ['done', 'completed'], ['完成', 'completed'], ['已完成', 'completed'], ['已完成任务', 'completed'],
  ['partial', 'partial'], ['partially', 'partial'], ['部分', 'partial'], ['部分完成', 'partial'],
  ['blocked', 'blocked'], ['block', 'blocked'], ['阻塞', 'blocked'], ['被阻塞', 'blocked'], ['受阻', 'blocked'],
  ['failed', 'failed'], ['fail', 'failed'], ['失败', 'failed'], ['error', 'failed'],
  ['unknown', 'unknown'], ['未知', 'unknown'], ['状态不明', 'unknown']
]);

const FIELD_ALIASES = new Map([
  ['worker', 'worker'], ['执行者', 'worker'], ['执行对话', 'worker'], ['worker名称', 'worker'],
  ['任务', 'task'], ['task', 'task'], ['任务标题', 'task'],
  ['状态', 'status'], ['status', 'status'], ['执行状态', 'status'],
  ['实际完成', 'completed'], ['已完成', 'completed'], ['completed', 'completed'],
  ['关键结论', 'conclusions'], ['结论', 'conclusions'], ['conclusion', 'conclusions'], ['conclusions', 'conclusions'],
  ['修改文件', 'files'], ['变更文件', 'files'], ['modified_files', 'files'], ['modifiedfiles', 'files'],
  ['验证结果', 'validation'], ['validation', 'validation'], ['validation_results', 'validation'], ['验证', 'validation'],
  ['证据路径', 'evidence'], ['证据', 'evidence'], ['evidence_paths', 'evidence'], ['evidencepaths', 'evidence'],
  ['剩余阻塞', 'blockers'], ['阻塞项', 'blockers'], ['remaining_blockers', 'blockers'], ['remainingblockers', 'blockers'],
  ['建议下一动作', 'next'], ['建议下一步', 'next'], ['suggested_next_step', 'next'], ['next', 'next'],
  ['需要其他worker配合的事项', 'peers'], ['需要其他worker配合', 'peers'], ['协作事项', 'peers'], ['peers', 'peers']
]);

const LIST_FIELDS = ['files', 'validation', 'evidence', 'blockers', 'peers'];
const BLANK_VALUES = new Set(['', '无', '没有', 'none', 'n/a', 'na', '-', '—', '（无）', '(无)', '…', '...']);

function normalizeLabel(label) {
  return String(label).toLowerCase().replace(/[\s_·:：]/g, '');
}

function normalizeStatus(raw) {
  const key = String(raw || '').trim().toLowerCase().replace(/\s+/g, ' ');
  return STATUS_ALIASES.get(key) || null;
}

function splitList(value) {
  return String(value || '')
    .split(/[\n;；]+/)
    .flatMap(part => (part.includes('、') ? part.split('、') : [part]))
    .map(item => item.replace(/^\s*[-*•]\s*/, '').replace(/^`|`$/g, '').trim())
    .filter(item => item && !BLANK_VALUES.has(item.toLowerCase()));
}

function cleanText(value) {
  return String(value || '').replace(/^\s*[-*•]\s*/, '').trim();
}

/**
 * Parse a manual Worker reply. Accepts either a strict structured JSON envelope
 * (task_id/execution_status/...) or the unified RESULT block used by human relay.
 */
export function parseManualResultText(text, { expectedTaskId } = {}) {
  if (typeof text !== 'string' || !text.trim()) {
    throw Object.assign(new Error('manual reply is empty'), { code: 'MANUAL_REPLY_EMPTY' });
  }
  if (Buffer.byteLength(text, 'utf8') > MAX_REPLY_BYTES) {
    throw Object.assign(new Error(`manual reply exceeds ${MAX_REPLY_BYTES} bytes`), { code: 'MANUAL_REPLY_TOO_LARGE' });
  }
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  for (const candidate of [fenced, trimmed].filter(Boolean)) {
    try {
      const value = JSON.parse(candidate);
      if (value && typeof value === 'object' && !Array.isArray(value) && typeof value.execution_status === 'string') {
        return { envelope: { ...value, task_id: value.task_id || expectedTaskId }, source: 'json', fields: {} };
      }
    } catch { /* fall through to RESULT block parsing */ }
  }

  const fields = {};
  let current = null;
  for (const rawLine of trimmed.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || /^RESULT$/i.test(line) || /^={3,}$/.test(line)) continue;
    const match = line.match(/^\s*(?:[-*•]\s*)?([^：:]{1,40})\s*[：:]\s*(.*)$/);
    const alias = match ? FIELD_ALIASES.get(normalizeLabel(match[1])) : null;
    if (alias) {
      current = alias;
      fields[current] = match[2].trim();
    } else if (current) {
      fields[current] = `${fields[current]}\n${line}`.trim();
    }
  }
  const recognized = Object.keys(fields);
  if (!recognized.length) {
    throw Object.assign(new Error('manual reply has no recognizable RESULT fields; use the RESULT template or a JSON envelope'), { code: 'MANUAL_REPLY_UNRECOGNIZED' });
  }

  const completedParts = [cleanText(fields.completed), cleanText(fields.conclusions)].filter(Boolean);
  const peerNote = cleanText(fields.peers);
  const nextStep = [cleanText(fields.next), peerNote ? `需其他 Worker 配合：${peerNote}` : ''].filter(Boolean).join('；');
  const taskId = typeof expectedTaskId === 'string' && expectedTaskId ? expectedTaskId : extractTaskId(trimmed);
  const envelope = {
    task_id: taskId,
    execution_status: normalizeStatus(fields.status),
    completed: completedParts.join('\n'),
    modified_files: splitList(fields.files),
    validation_results: splitList(fields.validation),
    evidence_paths: splitList(fields.evidence),
    remaining_blockers: splitList(fields.blockers),
    suggested_next_step: nextStep
  };
  const warnings = [];
  if (!envelope.execution_status) {
    throw Object.assign(new Error(`manual reply status "${fields.status || ''}" is not a supported execution status`), { code: 'MANUAL_REPLY_STATUS_UNRECOGNIZED' });
  }
  if (envelope.completed.length < 5) {
    throw Object.assign(new Error('manual reply must describe what was actually completed'), { code: 'MANUAL_REPLY_INCOMPLETE' });
  }
  if (/^completed\s*\/\s*partial\s*\/\s*blocked$/i.test(String(fields.status || '').trim())) {
    throw Object.assign(new Error('manual reply still contains the template status placeholder'), { code: 'MANUAL_REPLY_TEMPLATE_UNFILLED' });
  }
  if (!envelope.evidence_paths.length) warnings.push('no evidence paths were supplied');
  return { envelope, source: 'result-block', fields, warnings };
}

function extractTaskId(text) {
  const match = text.match(/^\s*task[_-]?id\s*[：:]\s*([A-Za-z0-9-]{6,})/im);
  return match ? match[1] : null;
}

export function buildManualReplyTemplate({ taskId, workerLabel }) {
  return [
    'RESULT',
    `Worker：${workerLabel || ''}`,
    `任务：${taskId}`,
    '状态：completed / partial / blocked',
    '实际完成：',
    '关键结论：',
    '修改文件：',
    '验证结果：',
    '证据路径：',
    '剩余阻塞：',
    '建议下一动作：',
    '需要其他Worker配合的事项：',
    '',
    '（回传控制在 500 字以内，完整细节保存在仓库文件中；不得自行将任务标为主对话已验收。）'
  ].join('\n');
}

export function buildManualHandoffPackage({ task, dispatchId, workerLabel, prompt, promptBytes, taskFilePath, resultFilePath, taskDocumentSha256, relayOutboxPath, relayResultPath, queuePosition }) {
  return [
    `# 手动派发包 · ${task.title}`,
    '',
    `- task_id: \`${task.id}\``,
    `- dispatch_id: \`${dispatchId}\``,
    `- worker: ${workerLabel}`,
    `- transport: manual（Host 原生 Thread 通道不可用，由人工复制提示词并回填结果）`,
    queuePosition ? `- FIFO: #${queuePosition.sequence}` : null,
    `- 任务文件: \`${taskFilePath}\``,
    `- 结果文件: \`${resultFilePath}\``,
    `- task_document_sha256: \`${taskDocumentSha256}\``,
    `- 提示词字节: ${promptBytes}（Host 限制 1000）`,
    '',
    '## 1. 复制给 Worker 的提示词',
    '',
    '```text',
    prompt,
    '```',
    '',
    '## 2. Worker 回填格式（保留字段名，内容按实际填写）',
    '',
    '```text',
    buildManualReplyTemplate({ taskId: task.id, workerLabel }),
    '```',
    '',
    '## 3. 主对话回填（二选一）',
    '',
    '```powershell',
    `# A. 中继文件：把 RESULT 块保存到 ${relayResultPath}，然后回填`,
    `node .\\automation开发\\collaboration\\manual-relay-cli.mjs submit --task ${task.id} --dispatch ${dispatchId} --worker "${workerLabel}" --file "${relayResultPath}"`,
    '# 查看待回填/已回填状态：node .\\automation开发\\collaboration\\manual-relay-cli.mjs scan',
    '# B. MCP 工具 collab_submit_manual_result：replyText 粘贴 RESULT 块，或留空以读取中继文件',
    '```',
    '',
    '不在本次回填内自动验收：提交后任务停在 submitted，等待主对话核验。'
  ].filter(line => line !== null).join('\n');
}

export async function writeManualRelayOutbox(root, dispatchId, content) {
  const dir = resolve(root, 'runs', 'collaboration', 'manual');
  await mkdir(dir, { recursive: true });
  const bytes = Buffer.byteLength(content, 'utf8');
  if (bytes > MAX_PACKAGE_BYTES) throw Object.assign(new Error('manual handoff package is too large'), { code: 'MANUAL_PACKAGE_TOO_LARGE', byteLength: bytes });
  const filePath = join(dir, `${dispatchId}.handoff.md`);
  await writeFile(filePath, content, 'utf8');
  return { filePath, sha256: createHash('sha256').update(content, 'utf8').digest('hex'), byteLength: bytes };
}

export async function manualRelayPaths(root, dispatchId) {
  const dir = resolve(root, 'runs', 'collaboration', 'manual');
  return { directory: dir, handoffPath: join(dir, `${dispatchId}.handoff.md`), resultPath: join(dir, `${dispatchId}.result.md`) };
}

export async function readManualRelayResult(root, dispatchId) {
  const { resultPath } = await manualRelayPaths(root, dispatchId);
  let info;
  try { info = await stat(resultPath); }
  catch (error) {
    if (error.code === 'ENOENT') return { exists: false, path: resultPath };
    throw error;
  }
  if (info.size > MAX_REPLY_BYTES) throw Object.assign(new Error('manual relay result file is too large'), { code: 'MANUAL_REPLY_TOO_LARGE', byteLength: info.size, path: resultPath });
  const text = await readFile(resultPath, 'utf8');
  let parsed = null;
  let parseError = null;
  try { parsed = parseManualResultText(text); }
  catch (error) { parseError = { code: error.code || 'MANUAL_REPLY_UNRECOGNIZED', message: error.message }; }
  return {
    exists: true,
    path: resultPath,
    text,
    sha256: createHash('sha256').update(text, 'utf8').digest('hex'),
    byteLength: Buffer.byteLength(text, 'utf8'),
    modifiedAt: info.mtime.toISOString(),
    parsed,
    parseError
  };
}
