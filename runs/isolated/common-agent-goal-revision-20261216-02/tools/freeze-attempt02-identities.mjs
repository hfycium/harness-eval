import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRunIdentity, effectiveRunConfiguration } from '../../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const attemptDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const projectRoot = path.resolve(attemptDir, '../../..');
const oldExperiment = path.join(projectRoot, 'runs/isolated/common-agent-goal-revision-20261216-01');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const read = ref => readFile(ref);
const packageDirs = {
  control: path.join(attemptDir, 'product-package/control'),
  'target-revision': path.join(attemptDir, 'product-package/target-revision')
};
const scorerBytes = await read(path.join(oldExperiment, 'eval-private/scorer/score.py'));
const calibrationBytes = await read(path.join(oldExperiment, 'eval-private/results/calibration-results.json'));
const adapterConfig = JSON.parse(await readFile(path.join(projectRoot, 'automation开发/configs/codex-chatanywhere.example.json'), 'utf8'));
const runConfiguration = effectiveRunConfiguration(adapterConfig, {
  profile: 'exec', timeoutSeconds: 900, tempWorkspace: false
});
runConfiguration.container = {
  image_digest: 'sha256:1cce34924e3c33eff61f12a27f31b7f3a53f191b19b76974e65e4e52f426dfb9',
  network_mode: 'restricted-internal-with-credential-relay',
  workspace_mounts: ['run_workspace:/workspace', 'empty_per_run_codex_home:/codexhome'],
  privilege: 'rootless-no-cap-add',
  enforced_boundary: 'container-mount-set-and-restricted-network',
  inner_sandbox_mode: 'container-bypass-matching-verified-L6-adapter'
};
const outputContract = {
  file: 'outputs/final_orders.csv',
  columns: ['record_id', 'category', 'quantity', 'amount', 'status'],
  final_predicate: { category: 'Hardware', status: 'Pending' },
  sort: [{ field: 'amount', direction: 'desc' }, { field: 'record_id', direction: 'asc' }]
};
const identities = {};
for (const [arm, packageDir] of Object.entries(packageDirs)) {
  const casePath = path.join(attemptDir, `tools/workstation-cases/${arm === 'control' ? 'control' : 'target-revision'}.case.json`);
  const caseDocument = JSON.parse(await readFile(casePath, 'utf8'));
  const promptHashes = [];
  for (let turn = 1; turn <= 3; turn += 1) {
    const prompt = await read(path.join(packageDir, `prompts/turn-${turn}.md`));
    promptHashes.push(digest(prompt));
  }
  const promptSetHash = digest(Buffer.from(JSON.stringify(promptHashes), 'utf8'));
  const inputHash = digest(await read(path.join(packageDir, 'orders.csv')));
  Object.assign(caseDocument, {
    case_id: 'CE-GOAL-REVISION-001',
    dataset_task_id: 'CE-GOAL-REVISION-001',
    benchmark_source_version: 'ce-goal-revision-paired-contract-v1.0.0',
    case_version: 'scorer-v1.1-calibrated-20261216',
    condition_id: arm,
    repeat_index: 1,
    instance_id: 'codex',
    product_input_sha256: { 'orders.csv': inputHash },
    prompt_sha256: promptSetHash,
    prompt_turn_sha256: promptHashes,
    scorer: {
      revision: 'ce-goal-revision-scorer-v1.1.0',
      sha256: digest(scorerBytes),
      calibration_sha256: digest(calibrationBytes)
    },
    output_contract: outputContract,
    run_configuration_identity: runConfiguration
  });
  const endpointPackageDir = `/home/cvm-204/HarnessEval-Execution/batches/CE-GOAL-REVISION-001-20261216-02/codex/${arm}/package`;
  caseDocument.input_source = `${endpointPackageDir}/orders.csv`;
  caseDocument.prompt_sources = [1, 2, 3].map(turn => `${endpointPackageDir}/prompts/turn-${turn}.md`);
  const identity = buildRunIdentity({
    caseDocument, productId: 'codex', instanceId: caseDocument.instance_id,
    conditionId: arm, repeatIndex: 1, runConfiguration
  });
  if (identity.status !== 'known') throw new Error(`${arm} identity incomplete: ${identity.missing.join(', ')}`);
  caseDocument.dispatch_identity = { key: identity.key, fields: identity.fields };
  await writeFile(casePath, `${JSON.stringify(caseDocument, null, 2)}\n`, 'utf8');
  identities[arm] = { key: identity.key, fields: identity.fields, legacyKey: identity.legacyKey, case_path: casePath };
}
await writeFile(path.join(attemptDir, 'dispatch-identities.json'), `${JSON.stringify({
  schema_version: 'dispatch-identities-v1',
  experiment_id: 'CE-GOAL-REVISION-001',
  batch_id: 'common-agent-goal-revision-20261216-02',
  identity_version: 2,
  run_configuration: runConfiguration,
  identities
}, null, 2)}\n`, 'utf8');
console.log(JSON.stringify({ status: 'frozen', identities: Object.fromEntries(Object.entries(identities).map(([arm, value]) => [arm, { key: value.key, condition_id: value.fields.condition_id, repeat_index: value.fields.repeat_index, prompt_sha256: value.fields.prompt_sha256, input_sha256: value.fields.input_sha256 }])) }, null, 2));
