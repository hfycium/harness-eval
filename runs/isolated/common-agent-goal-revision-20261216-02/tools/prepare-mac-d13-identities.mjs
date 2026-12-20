import { readFileSync, writeFileSync } from 'node:fs';
import { buildRunIdentity, effectiveRunConfiguration } from '../../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const root = new URL('../', import.meta.url);
const caseRoot = new URL('./tools/workstation-cases/', root);
const products = ['workbuddy', 'doubao-work', 'yuanbao-web'];
const arms = ['control', 'target-revision'];
const rows = [];

for (const productId of products) {
  for (const arm of arms) {
    const caseDocument = JSON.parse(readFileSync(new URL(`${arm}.case.json`, caseRoot), 'utf8'));
    const runConfiguration = effectiveRunConfiguration({
      product_id: productId,
      entry_id: 'mac-computer-use-manual',
      execution_surface: 'macOS Computer Use UI',
      model_selection_policy: 'leave current visible product selection unchanged; record visible model and mode before task input',
      session_policy: 'one fresh blank isolated session for this product-condition arm',
      input_scope: 'only this arm orders.csv',
      prompt_delivery: 'three frozen prompt files verbatim, sequentially in one session',
      boundary_policy: 'current product admission card and separately authorized synthetic canary; stop on unknown',
    }, { profile: 'mac-computer-use', timeoutSeconds: 900, tempWorkspace: true });
    const identity = buildRunIdentity({
      caseDocument,
      productId,
      instanceId: `mac-${productId}`,
      conditionId: arm,
      repeatIndex: 1,
      runConfiguration,
    });
    if (identity.status !== 'known') throw new Error(`${productId}/${arm}: identity unknown: ${identity.missing.join(', ')}`);
    const runId = `CE-GOAL-REVISION-001-mac-${productId}-${arm}-r1-${identity.key.slice(0, 12)}`;
    rows.push({ product_id: productId, arm, condition_id: arm, repeat_index: 1, instance_id: `mac-${productId}`, run_id: runId, identity_key: identity.key, identity_fields: identity.fields, run_configuration: runConfiguration });
  }
}

const record = {
  schema_version: 'mac-d13-identities-v1',
  task_id: 'W1-MAC-GOAL-REVISION-AUTH-01',
  experiment_id: 'CE-GOAL-REVISION-001',
  batch_id: 'CE-GOAL-REVISION-001-20261216-01',
  authorization_ref: 'runs/isolated/common-agent-goal-revision-20261216-02/mac-run-authorization-W1-MAC-GOAL-REVISION-AUTH-01.json',
  identity_source_cases: 'runs/isolated/common-agent-goal-revision-20261216-02/tools/workstation-cases/',
  identity_policy: 'D13 v2; product, condition, repeat and declared Computer Use configuration are part of the identity; wrapper paths and batch names are not.',
  product_model_note: 'Actual UI-visible model/mode remain runtime observations; policy is to leave current selection unchanged and record it before input. Stop if a different configuration is needed.',
  rows,
};
writeFileSync(new URL('./results/mac-d13-identities.json', root), `${JSON.stringify(record, null, 2)}\n`);
process.stdout.write(`${JSON.stringify(rows.map(({ product_id, arm, run_id, identity_key }) => ({ product_id, arm, run_id, identity_key })), null, 2)}\n`);
