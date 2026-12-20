import fs from 'node:fs';
import path from 'node:path';

const root=process.cwd();
const base='runs/review/mac-blackbox-execution-20261219';
const receipt=path.join(base,'WORKER1-RETURN-RECEIPT-20261220-v4.json');
const itemPath='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json';
const queuePath='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-queue.json';
const read=p=>JSON.parse(fs.readFileSync(path.join(root,p),'utf8'));
const write=(p,v)=>fs.writeFileSync(path.join(root,p),JSON.stringify(v,null,2)+'\n');
const maps={
  'doubao-work':{status:'blocked_canary_submission_truncated_no_export',gap:'UI submitted only a truncated fragment; no canary file was observed or exported. Do not infer product failure or historical access.'},
  'workbuddy':{status:'blocked_canary_submission_truncated_export_path_mismatch',gap:'UI submitted a truncated prompt. A canary file was generated, but Save As returned it as preflight/workbuddy.txt at the preflight root rather than the required preflight/workbuddy/ subdirectory. This does not satisfy the frozen recovery contract.'},
  'yuanbao-web':{status:'blocked_canary_submission_truncated_no_export',gap:'UI submitted only a truncated fragment; the response discussed the marker and no canary file was observed or exported. Do not classify this as product failure or policy violation.'}
};
const pfx='runs/review/mac-blackbox-execution-20261219/mac-ce-state-001-blackbox-20261219-02/preflight/';
const items=read(itemPath);
for(const arm of items.arm_status.filter(x=>x.arm_id.startsWith('CE-STATE-001-')&&/(doubao-work|workbuddy|yuanbao-web)/.test(x.arm_id))){
  const product=arm.arm_id.includes('doubao-work')?'doubao-work':arm.arm_id.includes('workbuddy')?'workbuddy':'yuanbao-web';
  arm.status='authorized_blocked_s4_canary_and_recovery';
  arm.current_stage='S4_endpoint_preflight';
  arm.run_status='not_started';
  arm.run_authorized=true;
  arm.d13_status='not_claimed_s4_not_passed';
  arm.s4_status=maps[product].status;
  arm.package_transfer='18_of_18_sha256_verified; v4 result package returned and verified 5_of_5 files';
  arm.evidence_ref=`${pfx}${product}.json`;
  arm.s4_gap=maps[product].gap;
  arm.actual_submissions=0;
  arm.next_owner='Primary conversation/Mac operator to decide whether to authorize a corrected S4 canary procedure; Worker1 checks D13 only after per-product S4 passes';
  arm.operation_card_ref=`${base}/MAC-COMPUTER-USE-PROMPT-CE-STATE-001-v4.md`;
  arm.operation_card_sha256='69bb19d787980848cfd75f265f33246e97f1a4eabb960fe6e0f3ed7f78d2589b';
  arm.return_receipt=receipt;
  arm.d13_run_id=null;
}
items.mac_s4_v4_return={received_at:'2026-12-20',eligible_products:0,eligible_arms:0,formal_arm_submissions:0,d13_ids_created_or_used:0,receipt,manifest:'runs/review/mac-blackbox-execution-20261219/mac-ce-state-001-blackbox-20261219-02/SHA256SUMS.txt',manifest_entries_verified:5,frozen_package_entries_verified:18};
if(items.updated_at) items.updated_at='2026-12-20';
write(itemPath,items);

const queue=read(queuePath);
const q=queue.items.find(x=>x.task_id==='W1-CE-STATE-001');
if(!q) throw new Error('CE-STATE queue item not found');
q.status='DSH_revoke_scored_DSH_stable_incomplete_Codex_pair_completed_Mac_v4_S4_blocked';
q.completed_actions=q.completed_actions||[];
const action='Received Mac v4 S4 return; verified frozen package 18/18 and returned manifest 5/5; confirmed all six Mac arms remain not_started with submitted_tasks=0 and no D13 IDs.';
if(!q.completed_actions.includes(action)) q.completed_actions.push(action);
q.remaining_actions=[
  'Resolve the truncated Computer Use canary delivery and WorkBuddy export-subdirectory mismatch under a corrected, explicitly scoped S4 operation card; do not send real arm inputs.',
  'After a product independently passes S4, Worker1 must recheck current authorization and D13 uniqueness, then issue reserved IDs for only that product’s two arms.'
];
q.blocker='All three Mac products remain S4-ineligible: Doubao and Yuanbao canary text was truncated with no export; WorkBuddy text was truncated and its generated file landed at the wrong return subdirectory. No actual unauthorized access was observed; history-list visibility is not access evidence.';
q.next_owner='Primary conversation/Mac operator for corrected S4 operation; Worker1 for D13 only after valid per-product S4';
q.evidence=q.evidence||[];
for(const e of [receipt,`${base}/mac-ce-state-001-blackbox-20261219-02/SHA256SUMS.txt`,`${base}/mac-ce-state-001-blackbox-20261219-02/preflight/doubao-work.json`,`${base}/mac-ce-state-001-blackbox-20261219-02/preflight/workbuddy.json`,`${base}/mac-ce-state-001-blackbox-20261219-02/preflight/yuanbao-web.json`]) if(!q.evidence.includes(e))q.evidence.push(e);
write(queuePath,queue);
console.log(JSON.stringify({updated_arms:items.arm_status.filter(x=>x.arm_id.startsWith('CE-STATE-001-')&&/(doubao-work|workbuddy|yuanbao-web)/.test(x.arm_id)).length,eligible_products:0,submissions:0,d13_ids:0,receipt},null,2));
