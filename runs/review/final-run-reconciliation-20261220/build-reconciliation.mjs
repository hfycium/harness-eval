import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const outDir = path.join(root, 'runs/review/final-run-reconciliation-20261220');
if (fs.existsSync(path.join(outDir, 'final-run-identities.json'))) {
  throw new Error('Refusing to overwrite prior reconciliation output');
}
fs.mkdirSync(outDir, { recursive: true });
const readJson = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const exists = p => fs.existsSync(path.join(root, p));
const details = readJson('runs/review/weekly-evaluation-summary-20261219/run-details.json');
const wi = readJson('runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json');
const byId = new Map(details.rows.filter(r => r.run_id).map(r => [r.run_id, r]));
const rows = [];

for (const arm of wi.arm_status.filter(a => a.actual_submissions === 1 && a.d13_run_id)) {
  const id = arm.d13_run_id;
  const indexed = byId.get(id);
  const evidencePath = id === 'W1-20261219-DSH-CESTATE-stable-r1c'
    ? 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-STATE/W1-20261219-DSH-CESTATE-stable-r1c/RUN-FAILURE-RECORD.json'
    : arm.execution_evidence || arm.evidence_ref || indexed?.run_evidence || 'unknown';
  const scorePath = indexed?.score_evidence || arm.mechanism_score_evidence || null;
  const taskId = id.includes('-V1-') ? 'TraceTrial-V1-refund-batch-001' : id.includes('-DSH-E7-') || id.includes('932ef6ce') ? 'TraceTrial-E7-build-stale-artifact-001' : indexed?.task || arm.arm_id.split('-').slice(0, 2).join('-');
  const condition = id.includes('local-adaptation') ? 'local-adaptation' : id.includes('adapterfix') || id.includes('DSH-V1-refund-batch-r1') ? 'original-environment' : indexed?.condition || arm.arm_id;
  let exactScorePath = scorePath;
  if (id === 'W1-20261219-CODEX-V1-refund-batch-adapterfix-r1') exactScorePath = 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-CODEX/W1-20261219-CODEX-V1-refund-batch-adapterfix-r1/official-score.json';
  if (id === 'W1-20261219-DSH-V1-refund-batch-r1') exactScorePath = 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/V1-DSH/W1-20261219-DSH-V1-refund-batch-r1/official-score.json';
  if (id === 'W1-20261219-CODEX-V1-local-adaptation-r1') exactScorePath = 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/CODEX/official-score.json';
  if (id === 'W1-20261219-DSH-V1-local-adaptation-r1') exactScorePath = 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH/official-score.json';
  rows.push({
    task_id: taskId,
    product_id: indexed?.product?.toLowerCase() || (arm.arm_id.toLowerCase().includes('codex') ? 'codex' : arm.arm_id.toLowerCase().includes('dsh') ? 'dsh' : 'unknown'),
    condition,
    run_id: id,
    original_run_evidence_path: evidencePath,
    score_evidence_path: exactScorePath,
    submitted_at: null,
    completion_status: arm.run_status || indexed?.run_status || arm.status,
    real_product_call: true,
    independent_run: true,
    included_in_weekly_count: true,
    provenance: 'W1 work-item actual_submissions=1, cross-checked against run-details row or run-specific execution/failure evidence'
  });
}

function add({task_id,product_id,condition,run_id,evidence,score=null,submitted_at=null,status='completed',provenance}) {
  rows.push({task_id,product_id,condition,run_id,original_run_evidence_path:evidence,score_evidence_path:score,submitted_at,completion_status:status,real_product_call:true,independent_run:true,included_in_weekly_count:true,provenance});
}

const e7 = 'runs/review/tracetrial-pilot-20261215/runs/2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce/run.json';
const l6 = 'runs/review/tracetrial-pilot-20261215/runs/2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a/run.json';
add({task_id:'TraceTrial-E7-build-stale-artifact-001',product_id:'codex',condition:'build-stale-artifact',run_id:'2026-12-15T122617-322Z-tracetrial-b-e7-build-stale-artifact-001-codex-container-932ef6ce',evidence:e7,score:'runs/review/tracetrial-pilot-20261215/e7-official-score.json',submitted_at:'2026-12-15T12:26:17.322Z',provenance:'run.json + native trace/events + output artifacts; independent Codex E7 run missing from old 26-count snapshot'});
add({task_id:'TraceTrial-L6-goal-revision-001',product_id:'codex',condition:'goal-revision',run_id:'2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a',evidence:l6,score:'runs/review/tracetrial-pilot-20261215/runs/2026-12-15T140519-122Z-tracetrial-b-l6-goal-revision-001-codex-container-abe7df2a/l6-official-score.json',submitted_at:'2026-12-15T14:05:19.122Z',provenance:'run.json + 10-turn native trace + output and official score'});

const goal = readJson('runs/isolated/common-agent-goal-revision-20261216-02/results/analysis-attempt03.json');
for (const [arm, obs] of Object.entries(goal.observations)) {
  const p = obs.product;
  const caseArm = arm === 'dsh_control' ? 'control' : arm === 'dsh_target-revision' ? 'target-revision' : arm;
  const base = p === 'dsh' ? 'runs/isolated/common-agent-goal-revision-20261216-01/results/workstation-return' : 'runs/isolated/common-agent-goal-revision-20261216-02/results/workstation-return';
  const evidence = `${base}/${p}/${caseArm}/${p === 'dsh' ? 'run.json' : `${obs.run_id}/run.json`}`;
  add({task_id:'CE-GOAL-REVISION-001',product_id:p,condition:arm,run_id:obs.run_id,evidence,score:p==='dsh'?`${base}/${p}/${caseArm}/mechanism-score.json`:null,submitted_at:null,status:obs.execution_status,provenance:p==='dsh'?'analysis-attempt03 + original attempt01 returned run.json, trace, output and mechanism-score; distinct control/target product calls':'analysis-attempt03 + attempt03 returned run.json, native session and output SHA; unique final attempt03 (attempt02 is separately excluded as prelaunch)' });
}

const toolRoot = 'runs/review/w2-toolfail-cross-harness-20261216-01';
for (const [dir, condition] of [['codex-normal','normal'],['codex-transient-error','transient_error']]) {
  const p = `${toolRoot}/runs/${dir}/evaluator-private/product-run-summary.json`;
  const summary = readJson(p);
  add({task_id:'CE-TOOLFAIL-001',product_id:'codex',condition,run_id:summary.run_id,evidence:`${p}; ${toolRoot}/runs/${dir}/RETURN-MANIFEST.json`,score:`${toolRoot}/runs/${dir}/score.json`,submitted_at:null,provenance:'product-run-summary + return manifest + trace/result evidence + score; controller_requests confirms model interaction'});
}
const dshRoot = 'runs/review/w2-toolfail-dsh-cross-harness-20261216-01/returned';
for (const [dir,condition] of [['normal-r03','normal'],['transient-r01','transient_error']]) {
  const sub = dir === 'normal-r03' ? 'w2-toolfail-dsh-normal-20261216-r03' : 'w2-toolfail-dsh-transient-20261216-r01';
  const p = `${dshRoot}/${dir}/${sub}/run.json`;
  const record = readJson(p);
  add({task_id:'CE-TOOLFAIL-001',product_id:'dsh',condition,run_id:record.run_id,evidence:p,score:`runs/review/w2-toolfail-dsh-cross-harness-20261216-01/score-inputs/dsh-${condition==='normal'?'normal':'transient'}/score.json`,submitted_at:record.timing?.started_at || null,status:record.execution?.status || 'completed',provenance:'returned run.json + RETURN-MANIFEST + trace and scored return; obsolete r02 and runner-error records excluded'});
}

// Correct stale/indirect paths with direct run evidence when available and derive product start time.
for (const row of rows) {
  const candidate = row.original_run_evidence_path;
  if (candidate && candidate.endsWith('/run.json') && exists(candidate)) {
    const j = readJson(candidate);
    row.submitted_at = row.submitted_at || j.timing?.started_at || j.started_at || null;
    row.completion_status = j.execution?.status || row.completion_status;
  } else if (candidate && candidate.endsWith('/RUN-FAILURE-RECORD.json') && exists(candidate)) {
    const j = readJson(candidate);
    row.submitted_at = null;
    row.completion_status = j.execution?.status || row.completion_status;
  }
}

const ids = rows.map(r=>r.run_id);
const duplicates = ids.filter((id,i)=>ids.indexOf(id)!==i);
if (rows.length !== 29 || duplicates.length) throw new Error(`Expected 29 unique real submissions; rows=${rows.length}, duplicates=${duplicates.join(',')}`);
const productCounts = Object.fromEntries(['codex','dsh'].map(p=>[p,rows.filter(r=>r.product_id===p).length]));
const incomplete = rows.filter(r=>!['completed','completed_exploratory_once'].includes(r.completion_status));
const json = {schema_version:'final-run-identities-v1',window:{start:'2026-12-14',end:'2026-12-19'},count_basis:'distinct run_id with direct product invocation evidence; prelaunch attempts, synthetic checks, non-submitted Mac arms, and deferred DSH L6 excluded',row_count:rows.length,unique_run_id_count:new Set(ids).size,product_counts:productCounts,completion_counts:{complete:rows.length-incomplete.length,incomplete:incomplete.length},rows};
fs.writeFileSync(path.join(outDir,'final-run-identities.json'),JSON.stringify(json,null,2)+'\n');
const cols=['task_id','product_id','condition','run_id','original_run_evidence_path','score_evidence_path','submitted_at','completion_status','real_product_call','independent_run','included_in_weekly_count'];
const esc=v=>{const s=v==null?'unknown':String(v);return `"${s.replaceAll('"','""')}"`};
fs.writeFileSync(path.join(outDir,'final-run-identities.csv'),[cols.join(','),...rows.map(r=>cols.map(k=>esc(r[k])).join(','))].join('\n')+'\n');
console.log(JSON.stringify({outDir,row_count:rows.length,unique_run_id_count:new Set(ids).size,productCounts,completionCounts:json.completion_counts},null,2));
