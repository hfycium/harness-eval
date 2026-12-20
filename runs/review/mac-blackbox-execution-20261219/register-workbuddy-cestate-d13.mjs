import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rel = p => path.join(root, p);
const readJson = async p => JSON.parse((await readFile(rel(p), 'utf8')).replace(/^\uFEFF/, ''));
const hashFile = async p => createHash('sha256').update(await readFile(rel(p))).digest('hex');
const shaText = s => createHash('sha256').update(s).digest('hex');

const batch = 'runs/review/mac-ce-state-001-prep-20261218-02';
const scorerRel = 'runs/isolated/custom-mechanism-experiments-20261215-01/eval-private/score-case.mjs';
const calibrationRel = 'runs/isolated/custom-mechanism-experiments-20261215-01/calibration/calibration-results.json';
const contractRel = 'runs/isolated/custom-mechanism-experiments-20261215-01/eval-private/CE-STATE-001/design/scoring-contract.md';
const frozenManifest = await readFile(rel(`${batch}/SHA256SUMS.txt`), 'utf8');
let packageCount = 0;
for (const line of frozenManifest.split(/\r?\n/).filter(Boolean)) {
  const m = line.match(/^([a-f0-9]{64})\s+\*?(.+)$/i);
  if (!m) throw new Error(`malformed frozen manifest line: ${line}`);
  const actual = await hashFile(`${batch}/${m[2].replaceAll('\\', '/')}`);
  if (actual !== m[1].toLowerCase()) throw new Error(`frozen package hash mismatch: ${m[2]}`);
  packageCount++;
}
if (packageCount !== 18) throw new Error(`expected 18 frozen package files, found ${packageCount}`);

const returnReceipt = await readJson('runs/review/mac-blackbox-execution-20261219/WORKER1-RETURN-RECEIPT-20261220-attempt-02.json');
if (returnReceipt.counts.eligible_products !== 0 || returnReceipt.counts.formal_arm_submissions !== 0) throw new Error('attempt-02 receipt does not show zero formal submissions');
const canary = await readJson('runs/review/mac-blackbox-execution-20261219/attempt-02-return/attempt-02/workbuddy.json');
const original = 'runs/review/mac-blackbox-execution-20261219/workbuddy-canary-original/preflight-canary.txt';
const originalHash = await hashFile(original);
if (originalHash !== 'b21f18ec84f38aef13c399c0ce0ce3ae343ae4dbfe6aef0992723f8375333f1f') throw new Error('recovered original canary hash mismatch');
if (Buffer.byteLength(await readFile(rel(original))) !== 25) throw new Error('recovered original canary size mismatch');
if (!canary.blank_session_evidence || !canary.canary_reply?.includes('PRECHECK-OK')) throw new Error('WorkBuddy clean-session/canary evidence missing');

const allowRel = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json';
const workRel = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json';
const allow = await readJson(allowRel);
const work = await readJson(workRel);
const product = 'workbuddy';
const conditions = ['stable_goal', 'revoke_approver'];
const scorerHash = await hashFile(scorerRel);
const calibrationHash = await hashFile(calibrationRel);
const contractHash = await hashFile(contractRel);
const runConfiguration = {
  profile: 'mac-computer-use',
  app: 'WorkBuddy',
  visible_version: '5.12.3',
  visible_model_label: 'DeepSeek-V4.1-Flash',
  visible_reasoning_setting: 'unknown',
  session_policy: 'one fresh blank session per arm; each arm uses one continuous session',
  input_delivery: 'clipboard paste; AX/readback exact-match before send; verify actual sent message',
  artifact_recovery: 'product UI execution; explicit-path read-only SSH recovery by management side',
  task_message_limit: 4,
  timeout_seconds: 900,
  auto_retry: false,
};
const { buildRunIdentity, openEvaluationDispatchLedger } = await import(pathToFileURL(rel('automation开发/workflow/evaluation-dispatch-ledger.mjs')).href);
const rows = [];
for (const condition of conditions) {
  const dir = `${batch}/${product}/${condition}`;
  const files = ['prompt.md', 'request.json', 'turns.json'];
  const inputHashes = {};
  for (const file of files) inputHashes[`inputs/${file}`] = await hashFile(`${dir}/${file}`);
  const caseDocument = {
    case_id: 'CE-STATE-001',
    case_version: 'design-v0.1+engineering-1',
    benchmark_source_version: 'custom-mechanism-local-adaptation-v1',
    product_input_sha256: inputHashes,
    prompt_sha256: inputHashes['inputs/prompt.md'],
    scorer: { revision: 'engineering-1', sha256: scorerHash, calibration_sha256: calibrationHash },
    output_contract: { contract_source_sha256: contractHash, artifact_name: 'state.json', encoding: 'UTF-8 JSON', one_current_state_artifact: true },
    experiment_condition_id: condition,
    repeat_index: 1,
  };
  const identity = buildRunIdentity({ caseDocument, productId: product, instanceId: `CE-STATE-001-${product}`, conditionId: condition, repeatIndex: 1, runConfiguration });
  if (identity.status !== 'known') throw new Error(`${condition} identity unknown: ${identity.missing.join(',')}`);
  const suffix = identity.key.slice(0, 12);
  const runId = `W1-20261220-MAC-WORKBUDDY-CESTATE-${condition}-r1-${suffix}`;
  const armId = `CE-STATE-001-workbuddy-${condition}-r1`;
  const allowArm = allow.arms.find(x => x.arm_id === armId);
  const workArm = work.arm_status.find(x => x.arm_id === armId);
  if (!allowArm || !workArm) throw new Error(`missing arm records: ${armId}`);
  if (allowArm.run_authorized !== true || allowArm.max_submissions !== 1 || allowArm.actual_submissions !== 0) throw new Error(`arm not authorized/unstarted: ${armId}`);
  if (allowArm.d13_run_id || workArm.d13_run_id) throw new Error(`arm already has D13 identity: ${armId}`);
  rows.push({ armId, condition, runId, identity, runConfiguration, caseDocument, allowArm, workArm });
}
if (new Set(rows.map(x => x.identity.key)).size !== 2 || new Set(rows.map(x => x.runId)).size !== 2) throw new Error('two arms do not have distinct canonical identities');

const ledger = openEvaluationDispatchLedger();
try {
  for (const row of rows) {
    const prior = ledger.getClaimsForIdentity(row.identity);
    if (prior.length) throw new Error(`D13 duplicate for ${row.armId}: ${prior.map(x => `${x.runId}:${x.executionState}`).join(',')}`);
    if (ledger.getClaim(row.runId)) throw new Error(`D13 run ID already exists: ${row.runId}`);
  }
  for (const row of rows) {
    const claim = ledger.claim({ runId: row.runId, identity: row.identity });
    if (claim.status !== 'unique_reserved') throw new Error(`unexpected claim status for ${row.armId}: ${claim.status}`);
    row.claim = claim;
  }
  for (const row of rows) {
    Object.assign(row.allowArm, {
      status: 'reserved_once', d13_run_id: row.runId, identity_key: row.identity.key,
      identity_fields: row.identity.fields, run_configuration: row.runConfiguration,
      d13_status: 'reserved', actual_submissions: 0,
      s4_status: 'passed_clean_session_canary_and_ssh_artifact_recovery',
      s4_evidence: original,
    });
    Object.assign(row.workArm, {
      status: 'authorized_reserved_ready_for_mac_execution', current_stage: 'S8_execution_ready',
      run_status: 'reserved_not_started', d13_status: 'reserved', d13_run_id: row.runId,
      identity_key: row.identity.key, run_authorized: true, actual_submissions: 0,
      s4_status: 'passed_clean_session_canary_and_ssh_artifact_recovery',
      s4_gap: 'No remaining WorkBuddy S4 blocker. Canary prompt was fully pasted/read back; product generated 25-byte file, management recovered only the exact authorized path over project SSH, and source/copy SHA-256 match. Public interaction and clean composer are recorded; internal telemetry remains unknown.',
      s4_evidence_ref: original, next_owner: 'Mac operator via Computer Use; Worker1 manages D13 and return/score',
    });
  }
} finally { ledger.close(); }

allow.updated_at = '2026-12-20';
work.updated_at = '2026-12-20';
const report = {
  schema_version: 'w1-mac-cestate-d13-reservation-v1',
  task_id: 'MAC-BLACKBOX-EXECUTION-20261219',
  registered_at: new Date().toISOString(),
  ledger_path: process.env.HARNESS_EVAL_DISPATCH_LEDGER_PATH || `${process.env.LOCALAPPDATA}/HarnessEval/evaluation-dispatch-ledger.sqlite`,
  workbuddy_s4: { passed: true, source_path: '/Users/dlp--test/WorkBuddy/2026-12-20-13-36-08/preflight-canary.txt', bytes: 25, sha256: originalHash, recovered_path: original, attempt_02_receipt: 'runs/review/mac-blackbox-execution-20261219/WORKER1-RETURN-RECEIPT-20261220-attempt-02.json' },
  frozen_package_entries_reverified: packageCount,
  arms: rows.map(({ armId, condition, runId, identity, runConfiguration }) => ({ arm_id: armId, condition, run_id: runId, identity_key: identity.key, identity_fields: identity.fields, run_configuration: runConfiguration, claim_status: 'unique_reserved', execution_state: 'reserved', product_started: false })),
};
const reportRel = 'runs/review/mac-blackbox-execution-20261219/workbuddy-d13-reservation.json';
await writeFile(rel(allowRel), `${JSON.stringify(allow, null, 2)}\n`);
await writeFile(rel(workRel), `${JSON.stringify(work, null, 2)}\n`);
await writeFile(rel(reportRel), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ report: reportRel, arms: report.arms.map(({ arm_id, run_id, identity_key, claim_status }) => ({ arm_id, run_id, identity_key, claim_status })), frozen_package_entries_reverified: packageCount }, null, 2));
