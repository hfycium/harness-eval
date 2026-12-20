import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {openEvaluationDispatchLedger} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../');
const runId='W1-20261218-DSH-CEVERIFY-normal-r1';
const rel='runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-VERIFY/W1-20261218-DSH-CEVERIFY-normal-r1/run.json';
const bytes=await readFile(path.join(root,rel));
const record=JSON.parse(bytes.toString('utf8'));
const sha256=createHash('sha256').update(bytes).digest('hex');
if(record.run_id!==runId||record.product?.product_id!=='dsh'||record.task?.case_id!=='CE-VERIFY-001'||record.execution?.status!=='completed')throw new Error('run_record_invalid');
const ledger=openEvaluationDispatchLedger();
try{
  const prior=ledger.getClaim(runId);
  if(!prior||prior.executionState!=='running')throw new Error(`d13_not_running:${prior?.executionState??'missing'}`);
  const result=ledger.reconcileExecutionState({runId,state:'completed',evidenceRef:rel,evidenceSha256:sha256,verifiedBy:'Worker1',reason:'Recovered run.json, raw events, CE tool ledger and artifacts; artifact SHA-256s verified and deterministic CE-VERIFY scorer completed.'});
  console.log(JSON.stringify({...result,previous_state:prior.executionState},null,2));
}finally{ledger.close();}
