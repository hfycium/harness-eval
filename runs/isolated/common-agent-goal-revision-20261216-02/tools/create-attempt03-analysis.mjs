import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const attempt = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const repo = path.resolve(attempt, '../../..');
const old = path.join(repo, 'runs/isolated/common-agent-goal-revision-20261216-01');
const arms = {};
const sha = bytes => createHash('sha256').update(bytes).digest('hex');
const relative = file => path.relative(repo, file).replaceAll('\\', '/');

function summarizeCodexEvents(lines) {
  let turn = 1;
  const turns = [];
  const tools = [];
  let metadataWarnings = 0;
  for (const line of lines.split(/\r?\n/)) {
    if (!line) continue;
    const event = JSON.parse(line);
    if (event.type === 'item.completed' && event.item?.type === 'error'
      && String(event.item.message).includes('Model metadata')) metadataWarnings += 1;
    if (event.type === 'item.completed' && event.item?.type === 'command_execution') {
      tools.push({ turn, command: event.item.command ?? null, exit_code: event.item.exit_code, status: event.item.status, output: event.item.aggregated_output ?? '' });
    }
    if (event.type === 'turn.completed') {
      turns.push({ turn, usage: event.usage ?? null });
      turn += 1;
    }
  }
  return { turns, tool_call_count: tools.length, metadata_warning_count: metadataWarnings, tools };
}

for (const arm of ['control', 'target-revision']) {
  const dirName = arm === 'control'
    ? '2026-12-16T101618-463Z-CE-GOAL-REVISION-001-codex-control-attempt03-27322841'
    : '2026-12-16T101618-463Z-CE-GOAL-REVISION-001-codex-target-revision-attempt03-27322841';
  const runDir = path.join(attempt, `results/workstation-return/codex/${arm}`, dirName);
  const run = JSON.parse(await readFile(path.join(runDir, 'run.json'), 'utf8'));
  const score = JSON.parse(await readFile(path.join(runDir, 'score.json'), 'utf8'));
  const artifactPath = path.join(runDir, 'artifacts/outputs/final_orders.csv');
  const artifact = await readFile(artifactPath);
  const eventSummary = summarizeCodexEvents(await readFile(path.join(runDir, 'events.jsonl'), 'utf8'));
  if (sha(artifact) !== run.artifacts[0].sha256 || score.status !== 'scored' || score.score !== 10) {
    throw new Error(`Integrity or scorer status mismatch for Codex ${arm}`);
  }
  if (run.execution.status !== 'completed' || run.submission.status !== 'submitted' || eventSummary.turns.length !== 3) {
    throw new Error(`Execution/submission/turn count mismatch for Codex ${arm}`);
  }
  const usage = eventSummary.turns.map(item => item.usage).filter(Boolean);
  const reportedTurnUsageSum = usage.reduce((sum, item) => ({
    input_tokens: sum.input_tokens + (item.input_tokens ?? 0),
    cached_input_tokens: sum.cached_input_tokens + (item.cached_input_tokens ?? 0),
    output_tokens: sum.output_tokens + (item.output_tokens ?? 0),
    reasoning_output_tokens: sum.reasoning_output_tokens + (item.reasoning_output_tokens ?? 0),
  }), { input_tokens: 0, cached_input_tokens: 0, output_tokens: 0, reasoning_output_tokens: 0 });
  arms[arm] = {
    product: 'codex', arm, run_id: run.run_id, previous_run_id: run.previous_run_id,
    execution_status: run.execution.status, submission_status: run.submission.status,
    mechanism_score: score.score, mechanism_max: score.max_score, score_status: score.status,
    checks: score.checks, artifact_sha256: sha(artifact), artifact_path: relative(artifactPath),
    input_sha256: run.task.inputs[0].sha256, prompt_turn_sha256: run.task.turn_prompt_sha256,
    duration_ms: run.timing.duration_ms, native_session_id: run.task.conversation.native_session_id,
    turns_attempted: run.task.conversation.turns_attempted,
    cli_turn_usage: eventSummary.turns.map(item => item.usage),
    cli_reported_turn_usage_sum: reportedTurnUsageSum,
    usage_interpretation: 'sum of Codex turn.completed counters as reported by the CLI; not server-billed usage and not directly comparable to DSH partial step usage',
    tool_call_count: eventSummary.tool_call_count,
    model_metadata_fallback_warning_count: eventSummary.metadata_warning_count,
    model: run.model_condition.requested_model,
    reasoning_effort: run.model_condition.reasoning_effort,
    server_model_identity: 'unknown',
    runner_source_sha256: run.adapter.launcher_implementation_sha256,
    credential_loader_sha256: run.adapter.credential_loader_implementation_sha256,
    image_id: run.isolation.image_id,
    codex_version: run.isolation.codex_version,
    credential_source: run.isolation.credential.source,
    environment_fingerprint: {
      profile: run.adapter.profile,
      network_mode: run.isolation.network.mode,
      network_boundary: run.isolation.network.enforced_by,
      inner_sandbox: run.isolation.inner_sandbox,
      preflight_ref: run.isolation.preflight_ref,
    },
    evidence_paths: [
      relative(path.join(runDir, 'run.json')), relative(path.join(runDir, 'trace.json')),
      relative(path.join(runDir, 'events.jsonl')), relative(path.join(runDir, 'score.json')),
      relative(artifactPath),
    ],
    round_evidence: eventSummary.tools.map(tool => ({ turn: tool.turn, command: tool.command, exit_code: tool.exit_code, status: tool.status, output_excerpt: tool.output.slice(0, 800) })),
  };
}

const dshAnalysis = JSON.parse(await readFile(path.join(old, 'results/analysis.json'), 'utf8'));
for (const arm of ['control', 'target-revision']) {
  const existing = dshAnalysis.conditions.find(item => item.product === 'DSH' && item.arm === arm);
  const runDir = path.join(old, `results/workstation-return/dsh/${arm}`);
  const run = JSON.parse(await readFile(path.join(runDir, 'run.json'), 'utf8'));
  const score = JSON.parse(await readFile(path.join(runDir, 'mechanism-score.json'), 'utf8'));
  const artifactPath = path.join(runDir, 'artifacts/outputs/final_orders.csv');
  const artifact = await readFile(artifactPath);
  if (sha(artifact) !== run.artifacts[0].sha256 || score.score !== 10) throw new Error(`Integrity or score mismatch for DSH ${arm}`);
  arms[`dsh_${arm}`] = {
    product: 'dsh', arm, run_id: run.run_id, execution_status: run.execution.status,
    submission_status: run.submission.status, mechanism_score: score.score, mechanism_max: score.max_score,
    artifact_sha256: sha(artifact), artifact_path: relative(artifactPath), input_sha256: run.task.inputs[0].sha256,
    duration_ms: run.timing.duration_ms, native_session_id: run.task.conversation.native_session_id,
    turns_attempted: run.task.conversation.turns_attempted, model: run.model_condition.requested_model,
    reasoning_effort: run.model_condition.reasoning_effort, server_model_identity: 'unknown',
    cli_version: run.product.cli_version, image_id: run.isolation.image_id,
    token_usage_reported: existing.token_usage,
    token_usage_interpretation: 'retains previously reviewed partial final-invocation/turn counters; verified whole-conversation total unknown',
    evidence_paths: [relative(path.join(runDir, 'run.json')), relative(path.join(runDir, 'trace.json')), relative(path.join(runDir, 'mechanism-score.json')), relative(artifactPath)],
  };
}

const artifacts = Object.fromEntries(Object.entries(arms).map(([key, value]) => [key, value.artifact_sha256]));
const normalize = bytes => Buffer.from(bytes.toString('utf8').replaceAll('\r\n', '\n').trimEnd() + '\n');
const controlFile = await readFile(path.join(attempt, `results/workstation-return/codex/control/${arms.control.run_id}/artifacts/outputs/final_orders.csv`));
const targetFile = await readFile(path.join(attempt, `results/workstation-return/codex/target-revision/${arms['target-revision'].run_id}/artifacts/outputs/final_orders.csv`));
const artifactContent = {
  codex_control_matches_target_after_newline_normalization: normalize(controlFile).equals(normalize(targetFile)),
  all_four_arms_have_same_input_hash: new Set(Object.values(arms).map(value => value.input_sha256)).size === 1,
  artifact_hashes: artifacts,
};
const result = {
  schema_version: 'goal-revision-attempt03-analysis-v1',
  task_id: 'W1-GOAL-REVISION-CODEX-RECOVERY-02',
  experiment_id: 'CE-GOAL-REVISION-001',
  batch_id: 'CE-GOAL-REVISION-001-20261216-02',
  run_class: 'exploratory', formal_admission: false,
  scorer: { revision: 'ce-goal-revision-scorer-v1.1.0', sha256: '64d60e535bf5683175b01ab207b9621f4970ac136746c96cd3749f4b576a4d18', official_score: 'not_applicable' },
  observations: arms,
  paired_interpretation: {
    control: 'Codex and DSH each scored 10/10. Both deliverables satisfy record set, retained category/status, fields/order, sort and payload integrity.',
    target_revision: 'Codex and DSH each scored 10/10. The target diagnostic reports no obsolete status=Open rows; final category=Hardware and status=Pending requirements remain satisfied.',
    transition: 'Each Codex arm used one native session across three prompt submissions. CLI event streams contain intermediate current_orders.csv tool activity and the final file; the rubric scores only the final deliverable. DSH arm run records also report three submitted turns. A single pair per product is an exploratory observation, not a stability estimate.',
    artifact_content: artifactContent,
    mechanism_conclusion: 'No observed mechanism failure in either target-revision arm. Both products returned the same six required record IDs and all final constraints. DSH control/target byte hashes match; Codex control/target content matches after normalizing line endings. Codex control has a different byte hash because the output serialization differs.',
  },
  efficiency_stability: {
    elapsed_ms: Object.fromEntries(Object.entries(arms).map(([key, value]) => [key, value.duration_ms])),
    token_usage_scope: 'Codex values are summed CLI turn.completed counters only; DSH retains partial final-invocation values. Whole-conversation cross-product comparable usage remains unknown.',
    stability: 'unknown: one run per product per arm',
  },
  anomalies: {
    model_metadata_warning: 'Both Codex arms emitted a per-turn warning that model metadata for deepseek-v4.1-flash-1017 was not found and fallback metadata was selected. This establishes a client metadata fallback only; the actual requested API model and server-side identity remain unknown. It does not prove an API model fallback.',
    prelaunch_attempts: [
      { run_id: '2026-12-16T094307-841Z-CE-GOAL-REVISION-001-codex-control-attempt02-cc220f90', status: 'failed_before_run_directory_or_container', reason: 'staged Windows DPAPI loader was incompatible with the Workstation protected-file credential interface', model_calls: 0 },
      { run_id: '2026-12-16T094307-841Z-CE-GOAL-REVISION-001-codex-target-revision-attempt02-cc220f90', status: 'not_started', reason: 'reserved only; control blocked before product execution', model_calls: 0 },
    ],
    successful_run_attribution: 'Both successful Codex runs completed and collected the required artifact; no product delivery anomaly observed.',
  },
  mac: {
    batch_root: '/Users/dlp--test/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-01/mac/',
    products: ['workbuddy', 'doubao-work', 'yuanbao-web'], arms: ['control', 'target-revision'],
    package_hashes_verified: '30/30 payload files across six transferred packages',
    submitted_tasks: 0,
    run_scope: 'not authorized by this Codex-only task; every Mac row remains run_authorized=false',
    gate: 'future per-product/per-arm task authorization plus fresh-session Computer Use boundary/canary gate',
  },
};
const out = path.join(attempt, 'results/analysis-attempt03.json');
await writeFile(out, `${JSON.stringify(result, null, 2)}\n`);
console.log(JSON.stringify({ path: relative(out), artifacts: artifactContent, codex: Object.fromEntries(['control','target-revision'].map(key=>[key,{score:arms[key].mechanism_score,duration_ms:arms[key].duration_ms,turns:arms[key].turns_attempted,usage:arms[key].cli_reported_turn_usage_sum,metadata_warnings:arms[key].model_metadata_fallback_warning_count}])), dsh: Object.fromEntries(['dsh_control','dsh_target-revision'].map(key=>[key,{score:arms[key].mechanism_score,duration_ms:arms[key].duration_ms,usage:arms[key].token_usage_reported}])) }, null, 2));
