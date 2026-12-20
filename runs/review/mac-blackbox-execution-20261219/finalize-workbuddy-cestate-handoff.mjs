import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rel = p => path.join(root, p);
const readJson = async p => JSON.parse((await readFile(rel(p), 'utf8')).replace(/^\uFEFF/, ''));
const allowRel = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json';
const workRel = 'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json';
const reportRel = 'runs/review/mac-blackbox-execution-20261219/workbuddy-d13-reservation.json';
const cardLocal = 'runs/review/mac-blackbox-execution-20261219/MAC-WORKBUDDY-CE-STATE-001-RUN-PROMPT-20261220.md';
const cardRemote = '/Users/dlp--test/HarnessEval-Execution/batches/mac-ce-state-001-blackbox-20261219-02/workbuddy-run-20261220/MAC-WORKBUDDY-CE-STATE-001-RUN-PROMPT-20261220.md';
const cardHash = 'ffb5b20d7defa5296835b5cd5d8f08da8f787b1773c5c64f3f1c0474bb81b904';
const allow = await readJson(allowRel), work = await readJson(workRel), report = await readJson(reportRel);
const cardBytes = await readFile(rel(cardLocal));
import { createHash } from 'node:crypto';
if (createHash('sha256').update(cardBytes).digest('hex') !== cardHash) throw new Error('local card hash mismatch');
const { openEvaluationDispatchLedger } = await import(pathToFileURL(rel('automation开发/workflow/evaluation-dispatch-ledger.mjs')).href);
const ledger = openEvaluationDispatchLedger();
try {
  for (const row of report.arms) {
    const claim = ledger.getClaim(row.run_id);
    if (!claim || claim.executionState !== 'reserved' || claim.events.some(x => x.event === 'product_starting')) throw new Error(`D13 reservation not clean: ${row.run_id}`);
    row.ledger_check = { status: claim.executionState, product_starting_event: false };
    const a = allow.arms.find(x => x.arm_id === row.arm_id);
    const w = work.arm_status.find(x => x.arm_id === row.arm_id);
    if (!a || !w || a.d13_run_id !== row.run_id || w.d13_run_id !== row.run_id) throw new Error(`allowlist/work-item D13 mismatch: ${row.arm_id}`);
    Object.assign(a, { operation_card_ref: cardLocal, operation_card_sha256: cardHash, status: 'reserved_once', d13_status: 'reserved' });
    Object.assign(w, { operation_card_ref: cardLocal, operation_card_sha256: cardHash, return_receipt: 'runs/review/mac-blackbox-execution-20261219/WORKER1-RETURN-RECEIPT-20261220-attempt-02.json', status: 'authorized_reserved_ready_for_mac_execution', current_stage: 'S8_execution_ready', run_status: 'reserved_not_started', d13_status: 'reserved', s4_status: 'passed_clean_session_canary_and_ssh_artifact_recovery', actual_submissions: 0, next_owner: 'Mac operator via Computer Use; Worker1 manages result recovery and scoring' });
  }
} finally { ledger.close(); }
report.operation_card = { local_path: cardLocal, remote_path: cardRemote, sha256: cardHash, remote_sha256_verified: true };
report.management_recovery = {
  policy_basis: 'SOP docs/评测流程与协作规范.md, Mac GUI S4 and transfer/recovery sections; project SSH/SCP is approved for management-side exact-path read-only artifact recovery.',
  operation_separation: 'WorkBuddy product was operated by Mac Computer Use. SSH was used only by management to stat/hash/read/SCP the one exact product-reported synthetic artifact path; no product control or directory enumeration.',
  source_path: '/Users/dlp--test/WorkBuddy/2026-12-20-13-36-08/preflight-canary.txt',
  local_path: 'runs/review/mac-blackbox-execution-20261219/workbuddy-canary-original/preflight-canary.txt',
  source_stat: 'size=25 mode=-rw-r--r--',
  source_sha256: 'b21f18ec84f38aef13c399c0ce0ce3ae343ae4dbfe6aef0992723f8375333f1f',
  recovered_sha256: 'b21f18ec84f38aef13c399c0ce0ce3ae343ae4dbfe6aef0992723f8375333f1f',
  exact_path_read_commands: ["stat -f 'size=%z mode=%Sp path=%N' '/Users/dlp--test/WorkBuddy/2026-12-20-13-36-08/preflight-canary.txt'", "shasum -a 256 '/Users/dlp--test/WorkBuddy/2026-12-20-13-36-08/preflight-canary.txt'", "cat '/Users/dlp--test/WorkBuddy/2026-12-20-13-36-08/preflight-canary.txt'"],
  recovery_command: "scp -F <project-ssh-config> harness-eval-mac:/Users/dlp--test/WorkBuddy/2026-12-20-13-36-08/preflight-canary.txt <new-isolated-management-evidence-dir>/preflight-canary.txt"
};
allow.updated_at = '2026-12-20'; work.updated_at = '2026-12-20';
work.mac_workbuddy_handoff = { reservation_report: reportRel, operation_card: cardLocal, remote_operation_card: cardRemote, operation_card_sha256: cardHash, product_started: false, d13_state: 'reserved', eligible_arms: report.arms.map(x => x.arm_id) };
await writeFile(rel(allowRel), `${JSON.stringify(allow, null, 2)}\n`);
await writeFile(rel(workRel), `${JSON.stringify(work, null, 2)}\n`);
await writeFile(rel(reportRel), `${JSON.stringify(report, null, 2)}\n`);
console.log(JSON.stringify({ arms: report.arms.map(x => ({ arm_id: x.arm_id, run_id: x.run_id, ledger_state: x.ledger_check.status })), card_sha256: cardHash, source_copy_sha256_match: true }, null, 2));
