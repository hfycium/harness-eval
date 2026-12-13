import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const batch = 'runs/review/theagentcompany-crossharness-synthetic-pilot-20261213';
const outputDsh = path.join(root, batch, 'dsh-run-allowlist-v2.json');
const outputAll = path.join(root, batch, 'crossharness-run-allowlist-v2.json');
if (existsSync(outputDsh) || existsSync(outputAll)) throw new Error('Allowlist already exists; refusing to refreeze.');
const sha = file => createHash('sha256').update(readFileSync(path.join(root, file))).digest('hex');
const old = JSON.parse(readFileSync(path.join(root, 'runs/review/theagentcompany-dsh-candidate-pilot-20261213/dsh-pilot-allowlist-v1.json'), 'utf8'));
const tasks = old.execution_matrix;
const now = new Date().toISOString();
const dsh = structuredClone(old);
dsh.allowlist_id = 'theagentcompany-crossharness-dsh-candidate-2026-12-13-v2';
dsh.frozen_at = now;
dsh.authorization_basis = 'User explicitly authorized 12 candidate runs across DSH, WorkBuddy, Doubao Work, and Yuanbao expert mode for three frozen synthetic-local tasks; this is not an official TheAgentCompany run.';
dsh.execution_matrix = dsh.execution_matrix.map(item => {
  const casePath = `${batch}/pilot-cases/${item.task_id}.json`;
  const productRoot = `${batch}/product-inputs/${item.task_id}`;
  const inputs = item.inputs.map(input => ({...input, path: input.path}));
  const updated = {
    ...item,
    harness: 'dsh-container',
    runner_case_path: casePath,
    runner_case_sha256: sha(casePath),
    prompt: {...item.prompt, path: `${productRoot}/prompt.md`, sha256: sha(`${productRoot}/prompt.md`)},
    inputs: inputs.map(input => ({...input, sha256: sha(`${productRoot}/${input.path}`)})),
  };
  return updated;
});
writeFileSync(outputDsh, `${JSON.stringify(dsh, null, 2)}\n`, {flag:'wx'});

const rows = [];
for (const task of dsh.execution_matrix) {
  const taskRoot = `${batch}/product-inputs/${task.task_id}`;
  const common = {
    task_id: task.task_id,
    case_id: task.case_id,
    case_version: task.adaptation,
    case_sha256: task.source_case_sha256,
    prompt_path: `${taskRoot}/prompt.md`,
    prompt_sha256: task.prompt.sha256,
    inputs: task.inputs.map(input => ({path:`${taskRoot}/${input.path}`, sha256:input.sha256})),
    expected_artifacts: task.expected_artifacts,
    scorer_revision: task.scorer_revision,
    scorer_path: task.scorer_path,
    scorer_sha256: task.scorer_sha256,
    calibration_sha256: task.calibration_sha256,
    scoring_scope: 'synthetic-local candidate comparison only; official score null',
    official_score_eligible: false,
  };
  rows.push({...common, product_id:'dsh-container', launch:'workstation', runner_case_path:task.runner_case_path, runner_case_sha256:task.runner_case_sha256, model_condition:dsh.model_condition});
  for (const product of ['workbuddy','doubao-work','yuanbao-web']) rows.push({...common, product_id:product, launch:'mac-computer-use', prompt_submission:'prompt file contents submitted as the message body; do not attach prompt.md', model_condition:'record actual UI model/mode; unknown until observed'});
}
const all = {
  schema_version:'1.0.0',
  allowlist_id:'theagentcompany-crossharness-synthetic-candidate-2026-12-13-v2',
  frozen_at:now,
  authorization_basis:'Explicit user authorization in the current request; local synthetic adaptation only.',
  case_scope:'three synthetic-local-0.1.0 tasks; no official TheAgentCompany service runs',
  planned_run_count:12,
  one_run_per_product_task:true,
  serial:true,
  retry_without_new_allowlist:false,
  official_score_eligible:false,
  execution_matrix:rows,
};
writeFileSync(outputAll, `${JSON.stringify(all, null, 2)}\n`, {flag:'wx'});
console.log(JSON.stringify({allowlist:outputAll,dsh_allowlist:outputDsh,planned:rows.length,frozen_at:now}, null, 2));
