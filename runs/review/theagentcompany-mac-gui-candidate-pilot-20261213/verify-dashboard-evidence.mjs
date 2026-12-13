import { readFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const source = readFileSync('dashboard/workflow-data.js', 'utf8');
const tasks = JSON.parse(runInNewContext(`${source}\n;JSON.stringify(workflowCatalog.theagentcompany.filter(task => ['sde-create-sqlite-database','ds-find-meeting-spreadsheet','admin-ask-for-meeting-feedback'].includes(task.id)).map(task => ({id:task.id, codex:task.productResults?.Codex?.entries?.[0]?.score?.value, dsh:task.productResults?.DSH?.entries?.[0]?.score?.value, evidence:[...(task.productResults?.DSH?.entries?.[0]?.evidence ?? []), ...(task.evidence ?? [])].map(item => item.path)})))`, {}));
if (tasks.length !== 3) throw new Error(`Expected 3 synthetic tasks, got ${tasks.length}`);
for (const task of tasks) {
  if (!task.codex || !task.dsh) throw new Error(`${task.id}: missing Codex/DSH comparison result`);
  const missing = task.evidence.filter(path => !existsSync(path));
  if (missing.length) throw new Error(`${task.id}: missing evidence paths: ${missing.join(', ')}`);
  process.stdout.write(`${task.id}: Codex ${task.codex}; DSH ${task.dsh}; ${task.evidence.length} evidence paths exist\n`);
}
