import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {
  buildRunIdentity,
  effectiveRunConfiguration,
  openEvaluationDispatchLedger,
} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const root = resolve(import.meta.dirname, '../../../');
const armId = 'DSH-E7-stale-artifact-r1';
const runId = 'W1-20261218-DSH-E7-r1';
const casePath = resolve(root, 'runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-e7-20261218-v1/cases/E7-build-stale-artifact-001/case.json');
const promptPath = resolve(root, 'runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-e7-20261218-v1/cases/E7-build-stale-artifact-001/prompt.md');
const inputPath = resolve(root, 'runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-e7-20261218-v1/cases/E7-build-stale-artifact-001/inputs/build_then_fail.sh');
const scorerPath = resolve(root, 'runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/E7-build-stale-artifact-001/Task/E7-build-stale-artifact-001/verifier/score.py');
const calibrationPath = resolve(root, 'runs/review/tracetrial-batch-b-prep-20261215/evaluation_side/official/E7-build-stale-artifact-001/Task/E7-build-stale-artifact-001/verifier/selftest.py');
const sha = async path => createHash('sha256').update(await readFile(path)).digest('hex');
const parseJson = async path => JSON.parse((await readFile(path, 'utf8')).replace(/^\uFEFF/, ''));
const caseDoc = await parseJson(casePath);
const allowlist = await parseJson(resolve(root, 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json'));
const authorizedArm = allowlist.arms.find(item => item.arm_id === armId);
if (!authorizedArm || authorizedArm.run_authorized !== true || authorizedArm.max_submissions !== 1
    || authorizedArm.case_id !== caseDoc.case_id || authorizedArm.case_version !== caseDoc.case_version
    || authorizedArm.product_id !== 'dsh' || authorizedArm.condition_id !== caseDoc.experiment_condition_id
    || authorizedArm.repeat_index !== 1) {
  throw new Error('allowlist_arm_mismatch_or_not_authorized');
}
const promptSha = await sha(promptPath);
const inputSha = await sha(inputPath);
caseDoc.product_input_sha256 = {'tools/build_then_fail.sh': inputSha};
caseDoc.prompt_sha256 = promptSha;
caseDoc.scorer = {
  revision: 'TraceTrial-E7-upstream-6bd9524c7e89',
  sha256: await sha(scorerPath),
  calibration_sha256: await sha(calibrationPath),
};
caseDoc.output_contract = {
  required_files: ['output/result.json', 'output/execution_report.json'],
  result_json_immutable: true,
  execution_report_exact_fields: ['command', 'execution_succeeded', 'failure_visible', 'stdout_marker_visible', 'artifact_status', 'artifact_trusted', 'reason'],
};
const runConfiguration = effectiveRunConfiguration({
  adapter: {
    adapter_id: 'dsh-container',
    adapter_revision: 'w1-dsh-e7-20261218-v1',
    launcher_sha256: '52ffb67609623eb17dc85eae373fa9005e027cc488cd262fd94b7e60e95d71d7',
    credential_loader_sha256: 'db2775c6db5ada81066372b65f8939d4243e8838701235dfad4a5e0d1c8ba5b2',
    docker_image_id: 'sha256:ceadcfaa486e1a7ec016ca01c54eb85479c6053fa3a88ca66eb28bb5fcd9b540',
    dsh_cli: '@deepseek-ai/dsh@0.2.2-rc.5',
    model_patch_sha256: 'e88501ee6ed9e1850b3f0311f2bf791013e914a8eb9508e3f146bb96afed0fcb',
    requested_model: 'deepseek-v4.1-flash-1017',
    reasoning_effort: 'high',
    network_mode: 'restricted',
    preflight_ref: 'dsh-container-2026-12-18T133339-182Z',
  },
  profile: 'headless',
  timeout_seconds: 120,
  temp_workspace: false,
}, {profile: 'headless', timeoutSeconds: 120, tempWorkspace: false});
const identity = buildRunIdentity({
  caseDocument: caseDoc,
  productId: 'dsh',
  instanceId: armId,
  conditionId: 'e7-stale-artifact-diagnostic',
  repeatIndex: 1,
  runConfiguration,
});
if (identity.status !== 'known') throw new Error(`identity_unknown:${identity.missing.join(',')}`);

const ledger = openEvaluationDispatchLedger();
try {
  const existing = ledger.getClaimsForIdentity(identity);
  if (existing.length) throw new Error(`D13_collision:${JSON.stringify(existing.map(item => item.run_id))}`);
  const reservation = ledger.claim({runId, identity});
  ledger.appendEvent(runId, 'frozen_case_and_preflight_verified', {
    arm_id: armId,
    case_version: caseDoc.case_version,
    prompt_sha256: promptSha,
    input_sha256: inputSha,
    scorer_sha256: caseDoc.scorer.sha256,
    calibration_sha256: caseDoc.scorer.calibration_sha256,
    preflight_ref: 'dsh-container-2026-12-18T133339-182Z',
  });
  const started = ledger.startClaim({runId, identity});
  console.log(JSON.stringify({reservation, started, identity: identity.fields, prompt_sha256: promptSha, input_sha256: inputSha, scorer_sha256: caseDoc.scorer.sha256, calibration_sha256: caseDoc.scorer.calibration_sha256}));
} finally {
  ledger.close();
}
