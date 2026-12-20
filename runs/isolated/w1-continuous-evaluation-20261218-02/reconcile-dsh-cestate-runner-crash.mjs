import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openEvaluationDispatchLedger} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../');
const runId=process.argv[2],armId='CE-STATE-001-dsh-stable_goal-r1';
if(!runId)throw new Error('usage: node reconcile-dsh-cestate-runner-crash.mjs <run_id>');
const rel=`runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-STATE/${runId}/RUN-FAILURE-RECORD.json`;
const bytes=await readFile(path.join(root,rel)),record=JSON.parse(bytes.toString('utf8')),hash=createHash('sha256').update(bytes).digest('hex');
if(record.run_id!==runId||record.execution?.status!=='failed_incomplete_after_product_submission'||record.execution?.product_task_submitted!==true||record.execution?.turns_completed!==1)throw new Error('candidate_crash_record_invalid');
const ledger=openEvaluationDispatchLedger();try{const prior=ledger.getClaim(runId);if(!prior||prior.executionState!=='running'||!prior.events.some(e=>e.event==='product_starting'))throw new Error(`d13_claim_not_running:${prior?.executionState??'missing'}`);ledger.reconcileExecutionState({runId,state:'failed',evidenceRef:rel,evidenceSha256:hash,verifiedBy:'Worker1',reason:'One authorized candidate task was submitted and created a DSH session; the host runner crashed before turn 2 while creating the first intermediate snapshot. Raw session and partial output were recovered. No retry is permitted under the one-submission arm.'});}finally{ledger.close();}
const parse=async p=>JSON.parse(await readFile(path.join(root,p),'utf8')),save=async(p,d)=>writeFile(path.join(root,p),JSON.stringify(d,null,2)+'\n');
const ap='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json',allow=await parse(ap),arm=allow.arms.find(x=>x.arm_id===armId);if(!arm||arm.d13_run_id!==runId||arm.status!=='running')throw new Error('allowlist_attempt_mismatch');
Object.assign(arm,{status:'failed_after_submission',actual_submissions:1,terminal_evidence:rel,mechanism_score_status:'not_scored_incomplete_run'});await save(ap,allow);
const wp='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json',work=await parse(wp),item=work.arm_status.find(x=>x.arm_id===armId);if(!item||item.d13_run_id!==runId)throw new Error('work_item_attempt_mismatch');
item.attempts=[...(item.attempts||[]),{run_id:runId,status:'failed_incomplete_after_product_submission',actual_submissions:1,evidence_ref:rel,evidence_sha256:hash,turns_completed:1,turns_expected:4}];
Object.assign(item,{status:'failed_after_submission_no_retry_authorized_arm_consumed',current_stage:'S9_incomplete_run_attributed',run_status:'failed',d13_status:'failed',actual_submissions:1,mechanism_score_status:'not_scored_incomplete_run',failure_evidence:rel,assessment_evidence:rel,s4_status:'passed_exact_runner',s4_evidence_ref:'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-STATE/S4/dsh-container-2026-12-18T172857-117Z/run.json',next_owner:'Worker1'});await save(wp,work);
console.log(JSON.stringify({run_id:runId,d13_state:'failed',actual_submissions:1,allowlist_status:arm.status,work_item_status:item.status,record_sha256:hash},null,2));
