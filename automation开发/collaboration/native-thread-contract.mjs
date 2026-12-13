import { Buffer } from 'node:buffer';

const MAX_NATIVE_PROMPT_BYTES = 1000;
const RESULT_STATUSES = new Set(['completed', 'partial', 'blocked', 'failed', 'unknown']);

export function buildNativeThreadHandoff({ task, taskFilePath, resultFilePath }) {
  if (!task || typeof task.id !== 'string' || typeof task.title !== 'string' || typeof taskFilePath !== 'string' || typeof resultFilePath !== 'string') throw new TypeError('task id, title, task file, and result file are required');
  const prompt = [
    `task_id: ${task.id}`,
    `任务入口: ${taskFilePath}`,
    `目标: ${task.title}`,
    `结果文件: ${resultFilePath}`,
    '只读本任务文件及其列出的材料；勿读其他对话历史。按文件要求写结果并仅回传 task_id、状态、摘要、结果路径。'
  ].join('\n');
  const byteLength = Buffer.byteLength(prompt, 'utf8');
  if (byteLength > MAX_NATIVE_PROMPT_BYTES) {
    const error = new Error(`native thread prompt is ${byteLength} UTF-8 bytes; host limit is ${MAX_NATIVE_PROMPT_BYTES}`);
    error.code = 'NATIVE_PROMPT_TOO_LARGE';
    error.byteLength = byteLength;
    throw error;
  }
  return { prompt, byteLength, maxBytes: MAX_NATIVE_PROMPT_BYTES };
}

export function validateNativeThreadResult(value, expectedTaskId) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new TypeError('result must be an object');
  if (value.task_id !== expectedTaskId) throw new TypeError('task_id mismatch');
  if (!RESULT_STATUSES.has(value.execution_status)) throw new TypeError('invalid execution_status');
  if (typeof value.completed !== 'string' || typeof value.suggested_next_step !== 'string') throw new TypeError('completed and suggested_next_step must be strings');
  for (const field of ['modified_files', 'validation_results', 'evidence_paths', 'remaining_blockers']) {
    if (!Array.isArray(value[field]) || value[field].some(item => typeof item !== 'string')) throw new TypeError(`${field} must be a string array`);
  }
  return {
    task_id: value.task_id,
    execution_status: value.execution_status,
    completed: value.completed.slice(0, 5000),
    modified_files: value.modified_files.slice(0, 100),
    validation_results: value.validation_results.slice(0, 100),
    evidence_paths: value.evidence_paths.slice(0, 100),
    remaining_blockers: value.remaining_blockers.slice(0, 100),
    suggested_next_step: value.suggested_next_step.slice(0, 2000)
  };
}
