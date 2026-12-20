import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(here,'../../../..');
const batch='runs/isolated/w1-continuous-evaluation-20261218-02';
const product=process.argv[2],runId=process.argv[3];
if(!['codex','dsh'].includes(product)||!runId)throw new Error('usage: claim-adapted-arm.mjs <codex|dsh> <run_id>');
const auto='automation开发';
const {buildRunIdentity,effectiveRunConfiguration,openEvaluationDispatchLedger}=await import(pathToFileURL(path.join(root,auto,'workflow/evaluation-dispatch-ledger.mjs')).href);
const read=async rel=>JSON.parse(await readFile(path.join(root,rel),'utf8'));
const sha=async rel=>createHash('sha256').update(await readFile(path.join(root,rel))).digest('hex');
const suffix=product==='codex'?'codex':'dsh';
const adapterRel=`${batch}/w1-tracetrial-v1-${suffix}-20261219-adapted-v4`;
const caseRel=`${adapterRel}/cases/V1-refund-batch-001/case-${suffix}.json`;
const manifestRel=`${adapterRel}/ADAPTER-MANIFEST.json`;
const runnerRel=`${adapterRel}/automation开发/isolation/run-${suffix}-container.mjs`;
const caseDoc=await read(caseRel),manifest=await read(manifestRel);
for(const file of manifest.files)if(await sha(`${adapterRel}/${file.path}`)!==file.sha256)throw new Error(`adapter_manifest_mismatch:${file.path}`);
const s4Rel=`runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/${product}-S4-EXACT-PACKAGE.json`;
const s4=await read(s4Rel);
if(s4.passed!==true||s4.product_cli_started!==false||s4.model_calls!==0||s4.case_version!==caseDoc.case_version||s4.case_sha256!==await sha(caseRel))throw new Error('exact_package_S4_not_passed_or_case_mismatch');
let adapterConfig={},patchText='',boundaryRef=null;
if(product==='codex'){
  adapterConfig=await read(`${adapterRel}/automation开发/configs/codex-chatanywhere.example.json`);
}else{
  patchText=await readFile(path.join(root,adapterRel,'automation开发/configs/dsh.chatanywhere-high.patch.yml'),'utf8');
  boundaryRef='dsh-container-2026-12-19T122301-259Z';
  const boundary=await read('runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH-boundary-S4-run.json').catch(()=>null);
  if(!boundary||boundary.verdict!=='boundary_holds'||boundary.adapter?.launcher_implementation_sha256!==await sha(runnerRel)||boundary.execution?.status!=='completed')throw new Error('exact_DSH_boundary_S4_missing_or_mismatched');
}
const localS4Path=product==='dsh'?'runs/review/work-items/W1-V1-ADAPTED-COMPARISON-20261219/evidence/DSH-boundary-S4-run.json':null;
const runnerHash=await sha(runnerRel);
const dockerfileHash=await sha(`${adapterRel}/automation开发/isolation/${product}-image/Dockerfile`);
const helperHash=await sha(`${adapterRel}/automation开发/isolation/execution-preflight.mjs`);
const protectedLauncherHash=await sha(`${adapterRel}/automation开发/runner/with-protected-chatanywhere.mjs`);
const configDoc=effectiveRunConfiguration({adapter_id:`${product}-container-cli`,adapter_revision:manifest.adapter_id,launcher_sha256:runnerHash,adapter_manifest_sha256:await sha(manifestRel),execution_preflight_helper_sha256:helperHash,execution_contract_sha256:s4.contract_sha256,dockerfile_sha256:dockerfileHash,credential_loader_sha256:await sha(`${adapterRel}/automation开发/runner/chatanywhere-credential.mjs`),protected_launcher_sha256:protectedLauncherHash,docker_image_id:s4.image_id,cli_version:product==='codex'?'0.172.0':'@deepseek-ai/dsh@0.2.2-rc.5',model_patch_sha256:product==='dsh'?await sha(`${adapterRel}/automation开发/configs/dsh.chatanywhere-high.patch.yml`):null,requested_model:product==='dsh'?(patchText.match(/^\s+model:\s*(\S+)/m)?.[1]??'unknown'):(adapterConfig.model??'unknown'),reasoning_effort:product==='dsh'?(patchText.match(/^\s+reasoningEffort:\s*(\S+)/m)?.[1]??'high'):(adapterConfig.reasoning_effort??'unknown'),network_mode:'restricted',isolation_preflight_ref:boundaryRef,task_s4_ref:s4Rel,profile:product==='dsh'?'headless':'container-cli-exec',profile_source:product==='dsh'?'existing isolated headless profile seed':'per-run empty CODEX_HOME',profile_tree_sha256:'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',timeout_seconds:2400,turn_count:10,tool_calls_limit:90,turns_are_complete_user_messages:true,local_adaptation:'V1 executable mode 0755; required output directory output/; DSH cwd /workspace'}, {profile:product==='dsh'?'headless':'container-cli-exec',timeoutSeconds:2400,tempWorkspace:true});
const identity=buildRunIdentity({caseDocument:caseDoc,productId:product,instanceId:`V1-refund-batch-001-${product}-local-adaptation-r1`,conditionId:caseDoc.experiment_condition_id,repeatIndex:1,runConfiguration:configDoc});
if(identity.status!=='known')throw new Error(`run_identity_unknown:${identity.missing.join(',')}`);
const allowRel='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-allowlist.json';
const workRel='runs/review/work-items/W1-CONTINUOUS-EVALUATION-20261218-02-work-items.json';
const allow=await read(allowRel),work=await read(workRel);
const armId=`V1-refund-batch-001-${product}-local-adaptation-v1-r1`;
let arm=allow.arms.find(x=>x.arm_id===armId);
if(!arm){arm={arm_id:armId,case_id:caseDoc.dataset_task_id,case_version:caseDoc.case_version,product_id:product,condition_id:caseDoc.experiment_condition_id,repeat_index:1,max_submissions:1,run_authorized:true,status:'authorized_pending_S4_and_D13',actual_submissions:0,authorization_source:'W1-V1-ADAPTED-COMPARISON-20261219 explicit user authorization',adaptation_class:'local_adaptation'};allow.arms.push(arm);}
if(arm.run_authorized!==true||arm.max_submissions!==1||arm.actual_submissions!==0||!['authorized_pending_S4_and_D13','pending_S4_and_D13'].includes(arm.status))throw new Error(`arm_not_executable:${arm.status}`);
const ledger=openEvaluationDispatchLedger();
try{
  const prior=ledger.getClaimsForIdentity(identity);
  if(prior.length)throw new Error(`D13_identity_already_claimed:${prior.map(x=>x.runId+':'+x.executionState).join(',')}`);
  const claim=ledger.claim({runId,identity});
  ledger.appendEvent(runId,'adapted_V1_frozen_case_and_S4_verified',{task_id:caseDoc.dataset_task_id,case_version:caseDoc.case_version,condition_id:caseDoc.experiment_condition_id,case_sha256:await sha(caseRel),adapter_manifest_sha256:await sha(manifestRel),runner_sha256:runnerHash,task_s4_sha256:await sha(s4Rel),boundary_s4_ref:boundaryRef,tool_call_limit:90,wall_clock_timeout_seconds:2400,product_cli_runs_authorized:1});
  const started=ledger.startClaim({runId,identity});
  Object.assign(arm,{status:'running',d13_run_id:runId,identity_key:identity.key,actual_submissions:0,adapter_sha256:runnerHash,adapter_ref:adapterRel,task_s4_evidence:s4Rel,boundary_s4_ref:localS4Path,run_configuration:configDoc});
  await writeFile(path.join(root,allowRel),JSON.stringify(allow,null,2)+'\n');
  let item=work.arm_status.find(x=>x.arm_id===armId);
  if(!item){item={arm_id:armId};work.arm_status.push(item);}
  Object.assign(item,{status:'running',current_stage:'S8_execution',run_status:'running',run_authorized:true,d13_status:'running',d13_run_id:runId,actual_submissions:0,s4_status:'passed_exact_adapted_package; DSH boundary_holds required',s4_evidence_ref:s4Rel,boundary_s4_ref:localS4Path,adapter_ref:adapterRel,adapter_sha256:runnerHash,case_version:caseDoc.case_version,condition_id:caseDoc.experiment_condition_id,next_owner:'Worker1'});
  await writeFile(path.join(root,workRel),JSON.stringify(work,null,2)+'\n');
  console.log(JSON.stringify({arm_id:armId,run_id:runId,identity_key:identity.key,claim:claim.status,execution:started.status,runner_sha256:runnerHash,case_sha256:await sha(caseRel),task_s4:s4Rel,boundary_s4_ref:boundaryRef},null,2));
}finally{ledger.close();}
