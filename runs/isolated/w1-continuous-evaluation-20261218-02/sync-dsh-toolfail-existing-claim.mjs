import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openEvaluationDispatchLedger} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../');
const runId=process.argv[2],armId='CE-TOOLFAIL-004-dsh-normal-r1';
const read=async p=>JSON.parse((await readFile(path.join(root,p),'utf8')).replace(/^\uFEFF/,''));
const write=async(p,x)=>writeFile(path.join(root,p),JSON.stringify(x,null,2)+'\n','utf8');
const ledger=openEvaluationDispatchLedger();
try{
  const claim=ledger.getClaim(runId);
  if(!claim||claim.executionState!=='running'||claim.identity?.case_id!=='CE-TOOLFAIL-004'||claim.identity?.condition_id!=='normal')throw new Error('existing_D13_claim_not_expected_running_identity');
  const allowPath='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json';
  const workPath='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json';
  const allow=await read(allowPath),arm=allow.arms.find(x=>x.arm_id===armId);
  if(!arm||arm.d13_run_id!==runId||arm.status!=='running')throw new Error('allowlist_does_not_match_existing_claim');
  const work=await read(workPath),item=work.arm_status.find(x=>x.arm_id===armId);
  if(!item)throw new Error('work_arm_missing');
  Object.assign(item,{status:'running',current_stage:'S8_execution',run_status:'running',d13_status:'running',d13_run_id:runId,actual_submissions:0,s4_status:'passed_exact_runner_and_case_tool_integration',s4_evidence_ref:'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-TOOLFAIL-004/S4/dsh-container-2026-12-18T192322-806Z/run.json',tool_s4_evidence_ref:'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-TOOLFAIL-004/S4/docker-tool-smoke.json',next_owner:'Worker1'});
  await write(workPath,work);
  console.log(JSON.stringify({run_id:runId,d13_status:claim.executionState,actual_submissions:0,allowlist_status:arm.status,work_item_status:item.status},null,2));
}finally{ledger.close();}
