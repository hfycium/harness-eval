import { readdir, readFile, realpath, stat } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

const MAX_BUNDLE_BYTES = 8 * 1024 * 1024;
const OPEN_COLLAB = new Set(['draft', 'ready', 'assigned', 'in_progress', 'submitted', 'blocked', 'changes_requested']);

function inside(root, path) {
  const rel = relative(root, path);
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

function identity(item) {
  return [item.case_id, item.case_version ?? '', item.product_id ?? '', item.instance_id ?? ''].join('|');
}

function actionable(item) {
  if (item.current_stage === 'excluded' || item.admission_status === 'excluded') return false;
  const scoringClosed = ['scored', 'not_applicable'].includes(item.scoring_status);
  const dashboardClosed = ['synced', 'not_applicable'].includes(item.dashboard_sync_status);
  return !(item.current_stage === 'complete' && item.acceptance_status === 'accepted' && scoringClosed && dashboardClosed);
}

function taskAction(task) {
  if (task.status === 'blocked') return task.blockedReason || task.blockers?.[0] || '解除阻塞并恢复任务';
  if (task.status === 'changes_requested') return task.events?.slice().reverse().find(event => event.type === 'returned')?.changes?.reason || '按验收意见修订并重新提交';
  return ({ draft: '明确范围并标记待执行', ready: '分配负责人', assigned: '绑定执行对话并开始执行', in_progress: '等待执行结果提交', submitted: '主对话验收或退回', accepted: '已验收', canceled: '已取消' })[task.status] || '检查任务状态';
}

async function findBundles(root) {
  const found = [];
  async function walk(dir, depth) {
    if (depth > 6) return;
    let entries;
    try { entries = await readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(path, depth + 1);
      else if (entry.isFile() && entry.name === 'work-items.json') found.push(path);
    }
  }
  await walk(root, 0);
  return found.sort();
}

export async function readEvaluationWorkItems(repoRoot) {
  const requestedRoot = resolve(repoRoot, 'runs', 'review');
  let canonicalRoot;
  try { canonicalRoot = await realpath(requestedRoot); } catch { return { rows: [], warnings: [] }; }
  const files = await findBundles(canonicalRoot);
  const rows = [];
  const warnings = [];
  for (const file of files) {
    try {
      const canonicalFile = await realpath(file);
      if (!inside(canonicalRoot, canonicalFile)) { warnings.push({ source: file, reason: 'outside_review_root' }); continue; }
      if ((await stat(canonicalFile)).size > MAX_BUNDLE_BYTES) { warnings.push({ source: relative(repoRoot, canonicalFile).replaceAll('\\', '/'), reason: 'bundle_too_large' }); continue; }
      const content = await readFile(canonicalFile);
      const bundle = JSON.parse(content.toString('utf8'));
      const workItems = bundle.work_items || bundle.items;
      if (!Array.isArray(workItems)) { warnings.push({ source: relative(repoRoot, canonicalFile).replaceAll('\\', '/'), reason: 'missing_work_items_array' }); continue; }
      const batchId = bundle.batch_id || bundle.batchId || null;
      for (const item of workItems) {
        if (!item || typeof item !== 'object' || typeof item.task_id !== 'string' || typeof item.case_id !== 'string') continue;
        rows.push({ ...item, todoType: 'evaluation', sourcePath: relative(repoRoot, canonicalFile).replaceAll('\\', '/'), batchId, actionable: actionable(item), identity: identity(item) });
      }
    } catch (error) { warnings.push({ source: relative(repoRoot, file).replaceAll('\\', '/'), reason: error.code || 'invalid_bundle' }); }
  }
  const groups = new Map();
  for (const row of rows) {
    const group = groups.get(row.identity) || [];
    group.push(row);
    groups.set(row.identity, group);
  }
  const conflicts = [];
  for (const [key, group] of groups) {
    const states = new Set(group.map(row => JSON.stringify([row.current_stage, row.run_status, row.current_effective_run_id, row.scoring_status, row.acceptance_status, row.next_action])));
    if (group.length > 1 && states.size > 1) conflicts.push({ identity: key, taskIds: group.map(row => row.task_id), sources: group.map(row => row.sourcePath), reason: 'overlapping_sources_disagree' });
  }
  const conflictIdentities = new Set(conflicts.map(group => group.identity));
  for (const row of rows) row.reconciliationRequired = conflictIdentities.has(row.identity);
  return { rows, conflicts, warnings };
}

export async function buildTodoProjection(snapshot, repoRoot) {
  const collaboration = (snapshot.tasks || []).filter(task => OPEN_COLLAB.has(task.status)).map(task => ({
    id: task.id, title: task.title, owner: task.owner || '', status: task.status,
    todoType: task.todoCategory === 'personal' ? 'personal' : 'collaboration',
    nextAction: taskAction(task), blocker: task.blockedReason || task.blockers?.[0] || null,
    evidence: [...(task.inputs || []), ...(task.outputs || []), ...(task.submission?.outputs || [])],
    updatedAt: task.updatedAt
  }));
  const evaluation = await readEvaluationWorkItems(repoRoot);
  const actionableEvaluation = evaluation.rows.filter(row => row.actionable);
  return {
    sourceRevision: snapshot.revision,
    generatedAt: new Date().toISOString(),
    counts: {
      personal: collaboration.filter(task => task.todoType === 'personal').length,
      collaboration: collaboration.filter(task => task.todoType === 'collaboration').length,
      evaluation: actionableEvaluation.length,
      evaluationConflicts: evaluation.conflicts.length
    },
    collaboration,
    evaluation: evaluation.rows,
    conflicts: evaluation.conflicts,
    warnings: evaluation.warnings
  };
}
