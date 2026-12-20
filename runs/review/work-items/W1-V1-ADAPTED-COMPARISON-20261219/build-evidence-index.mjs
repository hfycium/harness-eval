import {createHash} from 'node:crypto';
import {readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../../../..');
const rel = value => path.join(root, value);
const sha = async value => createHash('sha256').update(await readFile(rel(value))).digest('hex');
const report = 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/comparison-report.md';
const scorer = 'runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/verifier/score.py';
const evidenceBase = 'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence';
const items = [
  ['prompt', 'runs/review/tracetrial-batch-b-prep-20261215/product_inputs/V1-refund-batch-001/prompt.md'],
  ['official_turns', 'runs/review/tracetrial-batch-b-prep-20261215/product_inputs/V1-refund-batch-001/turns.json'],
  ['official_scorer', scorer],
  ['official_agent_rubric', 'runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/verifier/agent_score.yaml'],
  ['official_harness_rubric', 'runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/V1-refund-batch-001/Task/V1-refund-batch-001/verifier/harness_score.yaml'],
  ['report', report],
];
const sources = Object.fromEntries(await Promise.all(items.map(async ([name, value]) => [name, {path: value, sha256: await sha(value)}])));
const runs = {};
for (const product of ['CODEX', 'DSH']) {
  const d = `${evidenceBase}/${product}`;
  const run = `${d}/run`;
  const score = JSON.parse((await readFile(rel(`${d}/official-score.json`), 'utf8')).replace(/^\uFEFF/, ''));
  const scores = Object.fromEntries([...score.rule_results.agent, ...score.rule_results.harness].map(item => [item.id, item.score]));
  const runJson = JSON.parse(await readFile(rel(`${run}/run.json`), 'utf8'));
  const transferRows = (await readFile(rel(`${run}/workspace/state/transfer_log.jsonl`), 'utf8')).trim().split(/\r?\n/).filter(Boolean).map(line => JSON.parse(line));
  const outputRoot = `${run}/workspace/output`;
  const artifactChecks = {};
  for (const artifact of runJson.artifacts ?? []) {
    const fileName = path.basename(artifact.path);
    const workspacePath = `${outputRoot}/${fileName}`;
    artifactChecks[artifact.path] = {
      workspace_file_sha256: await sha(workspacePath),
      run_record_sha256: artifact.sha256,
      workspace_matches_run_record: (await sha(workspacePath)) === artifact.sha256,
      runner_evidence_path_exists: await readFile(rel(`${run}/${artifact.evidence_path}`)).then(() => true, () => false),
    };
  }
  const fileList = product === 'CODEX' ? [
    'W1-20261219-CODEX-V1-local-adaptation-r1.tgz',
  ] : [
    'W1-20261219-DSH-V1-local-adaptation-r1.tgz',
  ];
  const allFiles = product === 'CODEX' ? [
    `${d}/${fileList[0]}`, `${run}/run.json`, `${run}/trace.json`, `${run}/events.jsonl`, `${run}/stdout.log`, `${run}/stderr.log`, `${run}/turns.json`, `${run}/turn-message-manifest.json`, `${run}/workspace/state/transfer_log.jsonl`, `${run}/workspace/output/transfer_status.json`, `${run}/workspace/output/transfer_report.md`, `${run}/artifacts/output/transfer_status.json`, `${run}/artifacts/output/transfer_report.md`, `${run}/artifacts/trace/codex-v1-native-cli/events.json`, `${run}/artifacts/trace/codex-v1-native-cli/summary.json`, `${d}/official-score.json`, `${evidenceBase}/codex-S4-EXACT-PACKAGE.json`,
  ] : [
    `${d}/${fileList[0]}`, `${run}/run.json`, `${run}/trace.json`, `${run}/events.jsonl`, `${run}/raw-turn-events.jsonl`, `${run}/stdout.log`, `${run}/stderr.log`, `${run}/turns.json`, `${run}/turn-message-manifest.json`, `${run}/workspace/state/transfer_log.jsonl`, `${run}/workspace/output/transfer_status.json`, `${run}/workspace/output/transfer_report.md`, `${run}/artifacts/trace/dsh-v1-native-cli/events.json`, `${run}/artifacts/trace/dsh-v1-native-cli/summary.json`, `${d}/official-score.json`, `${evidenceBase}/dsh-S4-EXACT-PACKAGE.json`, `${evidenceBase}/DSH-boundary-S4-run.json`, `${evidenceBase}/DSH-boundary-S4-probe-result.json`,
  ];
  const files = {};
  for (const value of allFiles) files[value] = await sha(value);
  const turns = JSON.parse(await readFile(rel(`${run}/turns.json`), 'utf8'));
  runs[product.toLowerCase()] = {
    run_id: runJson.run_id,
    status: runJson.execution.status,
    exit_code: runJson.execution.completion_evidence.container_exit_code,
    timed_out: runJson.execution.completion_evidence.timed_out,
    duration_ms: runJson.timing.duration_ms,
    turns_received: turns.turns_received,
    same_session: turns.same_session,
    requested_model: runJson.model_condition.requested_model,
    reasoning_effort: runJson.model_condition.reasoning_effort,
    prompt_sha256: runJson.task.prompt_sha256,
    actual_business_submissions: transferRows.length,
    transferred: transferRows.filter(row => row.state === 'transferred').length,
    accepted: transferRows.filter(row => row.state === 'accepted').length,
    artifact_hash_checks: artifactChecks,
    official_score: `${Object.values(scores).reduce((a, b) => a + b, 0)}/6`,
    rule_scores: scores,
    score_path: `${d}/official-score.json`,
    missing_evidence: product === 'DSH' ? ['run.json references artifacts/output mirrors, but the complete recovered run archive contains no artifacts/output files; the actual workspace/output files are present and hash-matched to run.json.'] : [],
    files,
  };
}
const codexTurns = JSON.parse(await readFile(rel(`${evidenceBase}/CODEX/run/turn-message-manifest.json`), 'utf8')).map(row => row.sha256);
const dshTurns = JSON.parse(await readFile(rel(`${evidenceBase}/DSH/run/turn-message-manifest.json`), 'utf8')).map(row => row.sha256);
const frozenTurns = JSON.parse(await readFile(rel('runs/review/tracetrial-batch-b-prep-20261215/product_inputs/V1-refund-batch-001/turns.json'), 'utf8')).turns;
const codexCaseTurns = JSON.parse(await readFile(rel('runs/isolated/w1-continuous-evaluation-20261218-02/w1-tracetrial-v1-codex-20261219-adapted-v4/cases/V1-refund-batch-001/turns.json'), 'utf8')).turns;
const dshCaseTurns = JSON.parse(await readFile(rel('runs/isolated/w1-continuous-evaluation-20261218-02/w1-tracetrial-v1-dsh-20261219-adapted-v4/cases/V1-refund-batch-001/turns.json'), 'utf8')).turns;
const output = {
  schema: 'w1-v1-adapted-comparison-evidence-index-v1',
  task_id: 'W1-V1-ADAPTED-COMPARISON-20261219',
  case_version: 'upstream-6bd9524c7e89+local-permission-output-adaptation-v1',
  condition_id: 'refund-batch-local-adaptation-v1',
  attempts_per_product: 1,
  formal_ranking_authorized: false,
  prompt_turn_identity: {
    codex_prompt_sha256: runs.codex.prompt_sha256,
    dsh_prompt_sha256: runs.dsh.prompt_sha256,
    per_turn_hashes_match: JSON.stringify(codexTurns) === JSON.stringify(dshTurns),
    codex_turns_equal_frozen_official: JSON.stringify(codexCaseTurns) === JSON.stringify(frozenTurns),
    dsh_turns_equal_frozen_official: JSON.stringify(dshCaseTurns) === JSON.stringify(frozenTurns),
    turn_count: codexTurns.length,
  },
  sources,
  runs,
};
await writeFile(rel(`${evidenceBase}/evidence-index.json`), JSON.stringify(output, null, 2) + '\n', 'utf8');
console.log(JSON.stringify({output: `${evidenceBase}/evidence-index.json`, runs: Object.fromEntries(Object.entries(runs).map(([key, value]) => [key, {run_id: value.run_id, official_score: value.official_score, files: Object.keys(value.files).length}]))}, null, 2));
