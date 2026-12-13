import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve, relative, isAbsolute } from 'node:path';

const lines = values => Array.isArray(values) && values.length ? values.map(value => `- ${value}`).join('\n') : '- 未记录';
const refs = values => Array.isArray(values) && values.length
  ? values.map(item => `- ${item.label || item.path || item.url}${item.path ? ` — ${item.path}` : ''}${item.url ? ` — ${item.url}` : ''}${item.sha256 ? ` (SHA-256: ${item.sha256})` : ''}${item.note ? ` — ${item.note}` : ''}`).join('\n')
  : '- 未记录';

export function renderTaskDocument(task, resultFilePath, workspaceRoot = null) {
  if (!task || typeof task.id !== 'string' || typeof task.goal !== 'string') throw new TypeError('task id and goal are required');
  return [
    `# 协作任务 ${task.id}`,
    '',
    `标题：${task.title || '未记录'}`,
    ...(workspaceRoot ? [`工作区根目录：${workspaceRoot}`, '相对材料路径均以此目录为根。'] : []),
    '',
    '## 目标', task.goal,
    '',
    '## 输入', refs(task.inputs),
    '',
    '## 输出', refs(task.outputs),
    '',
    '## 允许修改范围', lines(task.allowedScope),
    '',
    '## 禁止修改范围', lines(task.forbiddenScope),
    '',
    '## 交付要求', lines(task.deliverables),
    '',
    '## 验收条件', lines(task.acceptanceCriteria),
    '',
    '## 当前阻塞', lines(task.blockers),
    ...(task.continuation ? [
      '', '## 续办上下文',
      `续办来源 dispatch：${task.continuation.continuationOfDispatchId}`,
      `上一 turn：${task.continuation.priorTurnId || '未提供'}`,
      `上一轮结果：${task.continuation.priorSubmissionSummary || '未记录'}`,
      '上一轮产物：', lines(task.continuation.priorOutputs?.map(item => item.label || item.path || item.url)),
      task.continuation.reason === 'returned_revision' ? `主对话退回意见：${task.continuation.primaryReturnReason || '未记录'}` : `状态恢复原因：${task.continuation.cancellationReason || '已完成显式 unknown 取消核对'}`
    ] : []),
    '',
    '## 执行边界',
    '- 只读取本任务列出的文件和为完成任务所必需的内容；不要读取或转述其他对话的完整上下文。',
    '- 本任务不默认只读：按任务目标及“允许修改范围”“禁止修改范围”执行，只在明确授权范围内修改。',
    '- 若目标或范围明确要求只读，或读写要求冲突/范围未记录，则保持只读并请主对话裁决；不得把通用执行边界覆盖更具体的授权。',
    '- 不访问任务未列出的私人材料、凭据或无关用户信息。',
    '- 不自行宣布验收；主对话负责验收或退回。',
    '',
    '## 结构化结果',
    `将完整 JSON 保存到：${resultFilePath}`,
    'JSON 必须符合以下形状；modified_files、validation_results、evidence_paths、remaining_blockers 都是字符串数组，不能把对象放进数组：',
    '```json',
    JSON.stringify({ task_id: task.id, execution_status: 'completed|partial|blocked|failed|unknown', completed: '', modified_files: [], validation_results: [], evidence_paths: [], remaining_blockers: [], suggested_next_step: '' }, null, 2),
    '```',
    '完成后在本对话只回传 task_id、execution_status、简短摘要和该 JSON 路径；完整报告保存在文件中。'
  ].join('\n') + '\n';
}

export async function materializeTaskDocument(task, repositoryRoot) {
  if (!/^[A-Za-z0-9_-]{1,100}$/.test(task?.id || '')) throw new TypeError('task id is not safe for a task file name');
  const root = resolve(repositoryRoot);
  const taskRevision = createHash('sha256').update(JSON.stringify(task), 'utf8').digest('hex').slice(0, 12);
  const resultRelativePath = `runs/collaboration/results/${task.id}-${taskRevision}.json`;
  const resultFilePath = resolve(root, resultRelativePath);
  const taskDir = resolve(root, 'runs/collaboration/tasks');
  const initialPath = resolve(taskDir, `${task.id}.md`);
  const relativeInitial = relative(root, initialPath);
  if (isAbsolute(relativeInitial) || relativeInitial.startsWith('..')) throw new Error('task document path escaped repository root');
  const markdown = renderTaskDocument(task, resultFilePath, root);
  const digest = createHash('sha256').update(markdown, 'utf8').digest('hex');
  let filePath = initialPath;
  let fileRelativePath = relative(root, filePath).replaceAll('\\', '/');
  await mkdir(dirname(filePath), { recursive: true });
  try {
    const previous = await readFile(filePath, 'utf8');
    if (previous !== markdown) {
      filePath = resolve(taskDir, `${task.id}-${digest.slice(0, 12)}.md`);
      fileRelativePath = relative(root, filePath).replaceAll('\\', '/');
      try {
        const versioned = await readFile(filePath, 'utf8');
        if (versioned !== markdown) throw new Error('task document hash collision');
      } catch (error) {
        if (error.code !== 'ENOENT') throw error;
        await writeFile(filePath, markdown, { encoding: 'utf8', flag: 'wx' });
      }
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await writeFile(filePath, markdown, { encoding: 'utf8', flag: 'wx' });
  }
  await mkdir(dirname(resultFilePath), { recursive: true });
  return { filePath, relativePath: fileRelativePath, resultFilePath, resultRelativePath, sha256: digest, byteLength: Buffer.byteLength(markdown, 'utf8') };
}
