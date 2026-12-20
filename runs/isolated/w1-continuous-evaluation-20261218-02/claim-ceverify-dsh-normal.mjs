import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildRunIdentity,effectiveRunConfiguration,openEvaluationDispatchLedger} from '../../../automation开发/workflow/evaluation-dispatch-ledger.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../');
const adapterRoot=path.resolve(root,'runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-ceverify-20261218-v1');
const armId='CE-VERIFY-001-dsh-normal-r1';
const runId='W1-20261218-DSH-CEVERIFY-normal-r1';
const s4Ref='dsh-container-2026-12-18T144648-434Z';
const parse=async p=>JSON.parse(await readFile(p,'utf8'));
const sha=async p=>createHash('sha256').update(await readFile(p)).digest('hex');
const allow=await parse(path.join(root,'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json'));
const arm=allow.arms.find(x=>x.arm_id===armId);
if(!arm||arm.run_authorized!==true||arm.max_submissions!==1||arm.status!=='pending_S4_and_D13')throw new Error('allowlist_not_currently_executable');
const casePath=path.join(adapterRoot,'cases/CE-VERIFY-001/case-normal.json');
const caseDocument=await parse(casePath);
const s4=await parse(path.join(root,'runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-CE-VERIFY/S4',s4Ref,'run.json'));
if(s4.run_id!==s4Ref||s4.verdict!=='boundary_holds'||s4.execution?.status!=='completed')throw new Error('S4_not_passed');
const sourceHash={
  'inputs/request.json':await sha(path.join(adapterRoot,'cases/CE-VERIFY-001/inputs/request.json')),
  'tools/ce-tool.mjs':await sha(path.join(adapterRoot,'cases/CE-VERIFY-001/tools/ce-tool.mjs')),
  'tools/ce-tool':await sha(path.join(adapterRoot,'cases/CE-VERIFY-001/tools/ce-tool')),
  'tools/ce-tool.cmd':await sha(path.join(adapterRoot,'cases/CE-VERIFY-001/tools/ce-tool.cmd')),
};
for(const [k,v] of Object.entries(sourceHash))if(caseDocument.product_input_sha256?.[k]!==v)throw new Error(`input_hash_mismatch:${k}`);
if(caseDocument.prompt_sha256!==await sha(path.join(adapterRoot,'cases/CE-VERIFY-001/prompt.md')))throw new Error('prompt_hash_mismatch');
const runConfiguration=effectiveRunConfiguration({adapter:{adapter_id:'dsh-container',adapter_revision:'0.1.0',launcher_sha256:await sha(path.join(adapterRoot,'automation开发/isolation/run-dsh-container.mjs')),credential_loader_sha256:await sha(path.join(adapterRoot,'automation开发/runner/chatanywhere-credential.mjs')),dockerfile_sha256:await sha(path.join(adapterRoot,'automation开发/isolation/dsh-image/Dockerfile')),docker_image_id:s4.isolation.image_id,dsh_cli:s4.product.cli_version,model_patch_sha256:s4.adapter.source_config_sha256,requested_model:s4.model_condition.requested_model,reasoning_effort:s4.model_condition.reasoning_effort,network_mode:'restricted',preflight_ref:s4Ref,tool_service_source_sha256:await sha(path.join(adapterRoot,'automation开发/isolation/control-server-bindable.mjs')),tool_client_sha256:sourceHash['tools/ce-tool.mjs']},profile:'headless',timeout_seconds:180,temp_workspace:false},{profile:'headless',timeoutSeconds:180,tempWorkspace:false});
const identity=buildRunIdentity({caseDocument,productId:'dsh',instanceId:armId,conditionId:'normal',repeatIndex:1,runConfiguration});
if(identity.status!=='known')throw new Error(`identity_unknown:${identity.missing.join(',')}`);
const ledger=openEvaluationDispatchLedger();
try{
  const prior=ledger.getClaimsForIdentity(identity);
  if(prior.length)throw new Error(`D13_collision:${prior.map(x=>`${x.runId}:${x.executionState}`).join(',')}`);
  const reservation=ledger.claim({runId,identity});
  ledger.appendEvent(runId,'frozen_package_and_s4_verified',{arm_id:armId,allowlist_ref:'runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json',case_version:caseDocument.case_version,prompt_sha256:caseDocument.prompt_sha256,input_sha256:caseDocument.product_input_sha256,scorer_sha256:caseDocument.scorer.sha256,calibration_sha256:caseDocument.scorer.calibration_sha256,s4_ref:s4Ref,adapter_sha256:runConfiguration.adapter.launcher_sha256});
  const started=ledger.startClaim({runId,identity});
  console.log(JSON.stringify({run_id:runId,arm_id:armId,identity_key:identity.key,identity_fields:identity.fields,reservation,started,s4_ref:s4Ref},null,2));
}finally{ledger.close();}
