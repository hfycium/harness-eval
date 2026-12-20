import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { buildRunIdentity, openEvaluationDispatchLedger } from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const runId = 'W1-20261219-CODEX-V1-refund-batch-adapterfix-r1';
const oldRunId = 'W1-20261219-CODEX-V1-refund-batch-r1';
const base = 'runs/isolated/w1-continuous-evaluation-20261218-02/w1-tracetrial-v1-codex-20261219-v1';
const work = 'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02';
const casePath = `${base}/cases/V1-refund-batch-001/case-codex.json`;
const caseDocument = JSON.parse(readFileSync(casePath, 'utf8'));
const runConfiguration = JSON.parse(readFileSync(`${work}/V1-CODEX/codex-v1-adapterfix-run-config.json`, 'utf8'));
const sha256 = path => createHash('sha256').update(readFileSync(path)).digest('hex');
const identity = buildRunIdentity({
  caseDocument,
  productId: 'codex',
  instanceId: 'Codex-V1-refund-batch-r1',
  conditionId: 'refund-batch',
  repeatIndex: 1,
  runConfiguration
});
if (identity.status !== 'known') throw new Error(`identity is not known: ${JSON.stringify(identity)}`);

const ledger = openEvaluationDispatchLedger();
try {
  const prior = ledger.getClaim(oldRunId);
  if (!prior || prior.executionState !== 'failed') throw new Error('Previous pre-dispatch claim must be terminal failed before a new adapter identity is reserved.');
  const oldObservation = JSON.parse(readFileSync(`${work}/${oldRunId}-dispatch-observation.json`, 'utf8'));
  if (oldObservation.observed_state !== 'failed' || !oldObservation.reason.includes('actual_candidate_submissions=0')) throw new Error('Previous observation does not prove zero candidate submissions.');
  if (ledger.getClaim(runId)) throw new Error(`Run id already exists: ${runId}`);
  const matches = ledger.getClaimsForIdentity(identity);
  if (matches.length) throw new Error(`Exact identity already has claims: ${matches.map(x => `${x.runId}:${x.executionState}`).join(',')}`);
  const reserved = ledger.claim({ runId, identity });
  ledger.appendEvent(runId, 'frozen_case_and_s4_verified', {
    arm_id: 'Codex-V1-refund-batch-r1',
    prior_pre_dispatch_claim: oldRunId,
    prior_candidate_submissions: 0,
    case_sha256: sha256(casePath),
    prompt_sha256: caseDocument.prompt_sha256,
    product_input_count: Object.keys(caseDocument.product_input_sha256).length,
    scorer_sha256: caseDocument.scorer.sha256,
    calibration_sha256: caseDocument.scorer.calibration_sha256,
    s4_ref: 'w1-v1-codex-adapterfix-s4-20261219-01',
    s4_assessment_sha256: sha256(`${work}/V1-CODEX/S4/w1-v1-codex-adapterfix-s4-20261219-01/S4-ASSESSMENT.json`),
    runner_sha256: 'f98cbaf909ec179805cacda10c344996533a54fa8d5ff275fde26d9f588a7eb3',
    adapter_manifest: 'w1-tracetrial-v1-codex-20261219-v1-adapterfix',
    tool_call_limit: 90,
    wall_clock_timeout_seconds: 2400
  });
  const started = ledger.startClaim({ runId, identity });
  console.log(JSON.stringify({ ...reserved, started, identityKey: identity.key, identity: identity.fields }, null, 2));
} finally {
  ledger.close();
}
