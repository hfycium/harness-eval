import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attemptDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const identity = JSON.parse(await readFile(path.join(attemptDir, 'dispatch-identities.json'), 'utf8'));
const stamp = new Date().toISOString().replaceAll(':', '').replaceAll('.', '-');
const suffix = createHash('sha256').update(`${stamp}:${process.pid}:${identity.identities.control.key}`).digest('hex').slice(0, 8);
const runPlan = {
  schema_version: 'codex-paired-run-plan-v1',
  task_id: 'W1-GOAL-REVISION-CODEX-RECOVERY-02',
  experiment_id: 'CE-GOAL-REVISION-001',
  batch_id: 'CE-GOAL-REVISION-001-20261216-02',
  created_at: new Date().toISOString(),
  workstation_root: '/home/cvm-204/HarnessEval-Execution',
  runner_version_root: '/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/ce-goal-revision-20261216-v2',
  execution_root: '/home/cvm-204/HarnessEval-Execution/results/CE-GOAL-REVISION-001-20261216-02',
  prior_control_run_id: '2026-12-16T063830-238Z-CE-GOAL-REVISION-001-codex-control-codex-container-eaf3e920',
  model_request: { model: 'deepseek-v4.1-flash-1017', reasoning_effort: 'high', server_identity: 'unknown' },
  arms: {
    control: {
      run_id: `${stamp}-CE-GOAL-REVISION-001-codex-control-attempt02-${suffix}`,
      condition_id: 'control', repeat_index: 1,
      dispatch_identity_key: identity.identities.control.key,
      case_path: '/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/ce-goal-revision-20261216-v2/cases/control.case.json',
      previous_run_id: '2026-12-16T063830-238Z-CE-GOAL-REVISION-001-codex-control-codex-container-eaf3e920'
    },
    'target-revision': {
      run_id: `${stamp}-CE-GOAL-REVISION-001-codex-target-revision-attempt02-${suffix}`,
      condition_id: 'target-revision', repeat_index: 1,
      dispatch_identity_key: identity.identities['target-revision'].key,
      case_path: '/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/ce-goal-revision-20261216-v2/cases/target-revision.case.json',
      previous_run_id: null
    }
  }
};
await writeFile(path.join(attemptDir, 'run-plan.json'), `${JSON.stringify(runPlan, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(runPlan, null, 2));
