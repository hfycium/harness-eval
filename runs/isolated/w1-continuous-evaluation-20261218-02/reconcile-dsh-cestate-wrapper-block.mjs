import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openEvaluationDispatchLedger} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../');
const runId=process.argv[2],armId='CE-STATE-001-dsh-stable_goal-r1';
const rel='runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-STATE/S4/stable-attempt02-wrapper-blocked.json';
if(!runId)throw new Error('usage: node reconcile-dsh-cestate-wrapper-block.mjs <run_id>');
const bytes=await readFile(path.join(root,rel)),record=JSON.parse(bytes.toString('utf8'));
const sha=createHash('sha256').update(bytes).digest('hex');
if(record.run_id!==runId||record.arm_id!==armId||record.wrapper_output?.reason!=='missing_case_argument'||record.submitted_task!==false||record.actual_submissions!==0)throw new Error('pre_product_block_evidence_invalid');
const ledger=openEvaluationDispatchLedger();
try{const prior=ledger.getClaim(runId);if(!prior||prior.executionState!=='running'||!prior.events.some(e=>e.event==='product_starting'))throw new Error(`d13_claim_not_running:${prior?.executionState??'missing'}`);ledger.reconcileExecutionState({runId,state:'failed',evidenceRef:rel,evidenceSha256:sha,verifiedBy:'Worker1',reason:'The protected wrapper rejected the invocation for missing --case before the candidate Runner or DSH process started; no task/session was submitted.'});}finally{ledger.close();}
const parse=async p=>JSON.parse(await readFile(path.join(root,p),'utf8'));
const save=async(p,d)=>writeFile(path.join(root,p),JSON.stringify(d,null,2)+'\n');
const ap='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json',allow=await parse(ap),arm=allow.arms.find(x=>x.arm_id===armId);
if(!arm||arm.d13_run_id!==runId||arm.status!=='running'||arm.actual_submissions!==0)throw new Error('allowlist_attempt_mismatch');
Object.assign(arm,{status:'pending_S4_and_D13',last_prestart_dispatch_run_id:runId,last_prestart_dispatch_status:'failed_before_runner_invocation',last_prestart_evidence:rel,actual_submissions:0});await save(ap,allow);
const wp='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json',work=await parse(wp),item=work.arm_status.find(x=>x.arm_id===armId);
if(!item||item.d13_run_id!==runId||item.status!=='running')throw new Error('work_item_attempt_mismatch');
item.attempts=[...(item.attempts||[]),{run_id:runId,status:'failed_before_runner_invocation',actual_submissions:0,evidence_ref:rel,evidence_sha256:sha}];
Object.assign(item,{status:'authorized_pending_S4_and_D13',current_stage:'S4_exact_invocation_corrected',run_status:'not_started',d13_status:'failed_prestart_attempt_recorded',actual_submissions:0,prestart_evidence:rel,s4_status:'passed_exact_runner',s4_evidence_ref:'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-STATE/S4/dsh-container-2026-12-18T172857-117Z/run.json',next_owner:'Worker1'});await save(wp,work);
console.log(JSON.stringify({run_id:runId,d13_state:'failed',actual_submissions:0,allowlist_status:arm.status,work_item_status:item.status,evidence_sha256:sha},null,2));
