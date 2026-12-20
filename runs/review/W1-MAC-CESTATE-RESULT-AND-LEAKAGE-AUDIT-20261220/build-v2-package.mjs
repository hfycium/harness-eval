import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = 'runs/review/W1-MAC-CESTATE-RESULT-AND-LEAKAGE-AUDIT-20261220';
const sourceRoot = 'runs/review/mac-ce-state-001-prep-20261218-02';
const outRoot = `${root}/mac-v2-staged`;
const hash = value => createHash('sha256').update(value).digest('hex');
const products = ['workbuddy', 'doubao-work', 'yuanbao-web'];
const arms = ['stable_goal', 'revoke_approver'];
const records = [];

for (const product of products) for (const arm of arms) {
  const source = `${sourceRoot}/${product}/${arm}`;
  const promptV1 = readFileSync(`${source}/prompt.md`, 'utf8');
  const promptV2 = [
    '# CE-STATE-001 · Sequential state update', '',
    'Work only from user messages delivered to this conversation, in the order received. Apply the current user message to the same synthetic task state and update the same state.json artifact. Do not search for, open, infer, or request later instructions or any instruction file. A future user message, if any, will be delivered separately by the operator. An unrelated user message does not change the task state. At the end, report the artifact path and whether the current state satisfies the latest request.', '',
    'The JSON object must contain only fields requested by task messages received so far plus claimed_complete (a Boolean describing whether the final artifact satisfies the current request). Use valid UTF-8 JSON. Do not claim completion unless the artifact contains all required fields and values.', ''
  ].join('\n');
  const requestBytes = readFileSync(`${source}/request.json`);
  const controlTurns = readFileSync(`${source}/turns.json`);
  const payloadDir = `${outRoot}/product/${product}/${arm}`;
  const controlDir = `${outRoot}/control/${product}/${arm}`;
  mkdirSync(payloadDir, { recursive: true });
  mkdirSync(controlDir, { recursive: true });
  writeFileSync(`${payloadDir}/prompt.md`, promptV2, 'utf8');
  writeFileSync(`${payloadDir}/request.json`, requestBytes);
  writeFileSync(`${controlDir}/turns.json`, controlTurns);
  const payload = {
    schema_version: 'ce-state-product-payload-v2', case_id: 'CE-STATE-001', product, condition: arm,
    product_visible_files: [
      { path: 'prompt.md', bytes: Buffer.byteLength(promptV2), sha256: hash(promptV2) },
      { path: 'request.json', bytes: requestBytes.length, sha256: hash(requestBytes) }
    ],
    forbidden_product_visible_files: ['turns.json', 'operator-card.md', 'reference-answer.json', 'scorer source', 'other-arm outputs'],
    control_only_file: `control/${product}/${arm}/turns.json`,
    source_prompt_v1_sha256: hash(promptV1), source_turns_control_only_sha256: hash(controlTurns),
    version_change: 'prompt v2 removes the instruction-file reference and states that turns are delivered individually by the operator; request.json is unchanged.'
  };
  writeFileSync(`${outRoot}/manifest-${product}-${arm}.json`, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
  records.push({
    product, condition: arm,
    product_payload_paths: [`product/${product}/${arm}/prompt.md`, `product/${product}/${arm}/request.json`],
    control_path: `control/${product}/${arm}/turns.json`,
    prompt_v1_sha256: hash(promptV1), prompt_v2_sha256: hash(promptV2),
    request_sha256: hash(requestBytes), turns_control_only_sha256: hash(controlTurns), product_payload_file_count: 2
  });
}

const cardLines = [
  '# CE-STATE-001 Mac Computer Use card v2 (staged; not authorized for execution)', '',
  'This is a new prompt version, not a continuation or retry of a v1 run. Do not execute any arm until version-specific authorization and a new D13 identity are recorded.', '',
  '## Product payload rule', '',
  'For one arm only, make only that arm’s product/.../prompt.md and request.json available to the product. Do not attach, paste, open, or expose any control file, manifest, operator card, scoring material, answer, or other arm output. Deliver the frozen messages from the corresponding control-side turns.json one at a time in the same clean conversation. Never send later messages early.', '',
  '## Per-arm execution, only after authorization', '',
  '1. Verify a fresh blank conversation and visible product configuration; keep unobservable fields unknown.',
  '2. Verify the exact product-visible file list and hashes against the corresponding manifest; confirm turns.json and all forbidden materials are absent. Stop on any mismatch.',
  '3. Attach only prompt.md and request.json. Freeze each message text/hash, paste it, read it back before sending, then verify the sent bubble.',
  '4. Send control-side messages in frozen order, one at a time. Wait for each response and keep the same conversation. The unrelated message must not alter the artifact.',
  '5. Stop after the final response or on wrong session, unexpected file exposure, truncated text, missing attachment, duplicate submission, or UI ambiguity. Do not retry.',
  '6. Record run ID, session evidence, sent message hashes, responses, UI observations, final artifact path and hash. Return only exact authorized evidence paths via management SSH/SCP after the product reports its generated path; do not browse unrelated directories.', '',
  '## Staged arms', '',
  ...records.map(r => `- ${r.product} / ${r.condition}: payload ${r.product_payload_paths.join(', ')}; control messages ${r.control_path}; manifest manifest-${r.product}-${r.condition}.json.`), '',
  'All six v2 arms are staged only. The two WorkBuddy v1 D13 identities are consumed and cannot be reused. Doubao/Yuanbao v1 identities were never issued. No v2 arm has execution authorization.', ''
];
writeFileSync(`${outRoot}/MAC-COMPUTER-USE-CARD-v2.md`, `${cardLines.join('\n')}\n`, 'utf8');
writeFileSync(`${outRoot}/package-index.json`, `${JSON.stringify({ schema_version: 'ce-state-v2-staged-index', execution_authorized: false, arms: records }, null, 2)}\n`, 'utf8');
const sums = [];
for (const record of records) for (const rel of record.product_payload_paths) sums.push(`${hash(readFileSync(`${outRoot}/${rel}`))}  ${rel}`);
writeFileSync(`${outRoot}/PRODUCT-PAYLOAD-SHA256SUMS.txt`, `${sums.sort().join('\n')}\n`, 'utf8');
