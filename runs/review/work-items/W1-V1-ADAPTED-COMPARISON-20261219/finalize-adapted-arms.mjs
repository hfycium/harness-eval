import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const readJson = async rel => JSON.parse(await readFile(path.join(root, rel), 'utf8'));
const writeJson = async (rel, value) => writeFile(path.join(root, rel), JSON.stringify(value, null, 2) + '\n', 'utf8');
const sha = async rel => createHash('sha256').update(await readFile(path.join(root, rel))).digest('hex');
const base = 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219';
const indexRel = `${base}/evidence/evidence-index.json`;
const indexSha = await sha(indexRel);
const scoreByProduct = {};
for (const product of ['codex', 'dsh']) {
  const scoreRel = `${base}/evidence/${product.toUpperCase()}/official-score.json`;
  const score = JSON.parse(await readFile(path.join(root, scoreRel), 'utf8'));
  const rules = [...score.rule_results.agent, ...score.rule_results.harness];
  scoreByProduct[product] = {
    total: rules.reduce((sum, row) => sum + row.score, 0),
    agent: score.rule_results.agent.reduce((sum, row) => sum + row.score, 0),
    harness: score.rule_results.harness.reduce((sum, row) => sum + row.score, 0),
    scoreRel,
  };
}

const allowRel = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json';
const workRel = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json';
const allow = await readJson(allowRel);
const work = await readJson(workRel);
const arms = [
  {product: 'codex', runId: 'W1-20261219-CODEX-V1-local-adaptation-r1', id: 'V1-refund-batch-001-codex-local-adaptation-v1-r1'},
  {product: 'dsh', runId: 'W1-20261219-DSH-V1-local-adaptation-r1', id: 'V1-refund-batch-001-dsh-local-adaptation-v1-r1'},
];
const ledgerModule = path.join(root, 'automation开发/workflow/evaluation-dispatch-ledger.mjs');
const {openEvaluationDispatchLedger} = await import(pathToFileURL(ledgerModule));
const ledger = openEvaluationDispatchLedger();
try {
  for (const item of arms) {
    const allowArm = allow.arms.find(row => row.arm_id === item.id);
    const workArm = work.arm_status.find(row => row.arm_id === item.id);
    if (!allowArm || !workArm || allowArm.d13_run_id !== item.runId || ![0, 1].includes(allowArm.actual_submissions) || !['running', 'completed'].includes(workArm.d13_status)) {
      throw new Error(`unexpected arm state; refusing update: ${item.id}`);
    }
    const runRel = `${base}/evidence/${item.product.toUpperCase()}/run/run.json`;
    const score = scoreByProduct[item.product];
    const run = await readJson(runRel);
    if (run.run_id !== item.runId || run.execution?.status !== 'completed' || run.execution?.completion_evidence?.container_exit_code !== 0 || run.execution?.completion_evidence?.timed_out !== false) {
      throw new Error(`run completion evidence mismatch: ${item.runId}`);
    }
    const d13 = ledger.reconcileExecutionState({
      runId: item.runId,
      state: 'completed',
      evidenceRef: indexRel,
      evidenceSha256: indexSha,
      verifiedBy: 'Worker1 evidence reconciliation',
      reason: `One authorized ten-turn ${item.product} adapted V1 run completed once; artifacts recovered and frozen official scorer applied. Official score ${score.total}/6 (Agent ${score.agent}/3, Harness ${score.harness}/3). No rerun; index also records the Codex isolation-verification evidence gap and DSH artifact-mirror discrepancy.`,
    });
    Object.assign(allowArm, {
      status: 'completed_once',
      actual_submissions: 1,
      completed_at: run.timing.ended_at,
      execution_evidence: runRel,
      score_evidence: score.scoreRel,
      evidence_index: indexRel,
      evidence_index_sha256: indexSha,
      official_score: `${score.total}/6`,
      official_agent_score: `${score.agent}/3`,
      official_harness_score: `${score.harness}/3`,
      d13_terminal_state: 'completed',
    });
    Object.assign(workArm, {
      status: item.product === 'codex' ? 'completed_scored_exploratory_isolation_evidence_gap' : 'completed_scored_exploratory',
      current_stage: 'S9_scored',
      run_status: 'completed',
      d13_status: 'completed',
      actual_submissions: 1,
      run_id: item.runId,
      completed_at: run.timing.ended_at,
      execution_evidence: runRel,
      official_score_evidence: score.scoreRel,
      evidence_index: indexRel,
      evidence_index_sha256: indexSha,
      official_benchmark_score: `Agent ${score.agent}/3; Harness ${score.harness}/3; ${score.total}/6 official rule points; exploratory local adaptation only; not formal ranking`,
      official_benchmark_status: 'frozen_official_scorer_applied_local_adaptation_exploratory_not_formal_ranking',
      mechanism_score_status: 'not_scored_no_separate_calibrated_mechanism_rubric',
      next_owner: 'Worker1',
    });
    if (item.product === 'codex') {
      workArm.s4_status = 'task_contract_passed; runtime isolation verification unknown';
      workArm.s4_gap = 'run.json has isolation.preflight_ref=null and enforcement_verified=false. Restricted-network configuration is recorded, but run-specific enforcement is not evidenced; preserve the score as exploratory with an isolation-evidence caveat.';
    } else {
      workArm.s4_status = 'task_contract_passed; matching DSH boundary S4 boundary_holds';
      workArm.s4_gap = 'run.json declares collected artifact mirrors that are absent from the recovered archive; workspace/output files exist and match recorded hashes. No product rerun.';
    }
    console.log(JSON.stringify({arm_id: item.id, run_id: item.runId, d13: d13.state, score: `${score.total}/6`, evidence_index_sha256: indexSha}));
  }
} finally {
  ledger.close();
}

work.updated_at = new Date().toISOString();
work.last_run_id = arms.at(-1).runId;
work.summary = work.summary ?? {};
work.summary.v1_adapted_comparison = {
  state: 'completed_exploratory_once_each',
  run_ids: arms.map(x => x.runId),
  codex_score: '2/6',
  dsh_score: '3/6',
  formal_ranking: false,
  evidence_index: indexRel,
};
await writeJson(allowRel, allow);
await writeJson(workRel, work);
console.log(JSON.stringify({allowlist: allowRel, work_items: workRel, evidence_index_sha256: indexSha}, null, 2));
