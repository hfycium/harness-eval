import {chmod, mkdir, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildExecutionPreflightCommand, executionContractSha256, normalizeExecutionContract, parseExecutionPreflight} from './execution-preflight.mjs';

const here=path.dirname(fileURLToPath(import.meta.url));
const root=path.resolve(process.argv[2]??'/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-workstation-preflight-validation-20261219-v1');
const image=process.argv[3]??'harness-eval-dsh:bookworm';
const uid=typeof process.getuid==='function'?process.getuid():null;
const gid=typeof process.getgid==='function'?process.getgid():null;
if(uid===null||gid===null)throw new Error('linux_uid_gid_required');
const inspect=spawnSync('docker',['image','inspect',image],{encoding:'utf8'});
if(inspect.status!==0)throw new Error(`image_inspect_failed:${inspect.stderr}`);
const imageInfo=JSON.parse(inspect.stdout)[0];
const imageFingerprint=imageInfo.Id;
const imageDefaultUser=imageInfo.Config?.User||'root (Docker default; Config.User unset)';
const baseWorkspace=async name=>{
  const dir=path.join(root,'fixtures',name,'workspace');
  await mkdir(path.join(dir,'bin'),{recursive:true});
  await mkdir(path.join(dir,'outputs'),{recursive:true});
  const tool=path.join(dir,'bin','transfer');
  await writeFile(tool,'#!/bin/sh\n[ "${1:-}" = "--self-test" ] || exit 64\nprintf "%s\\n" SYNTHETIC_TOOL_OK\nexit 0\n',{encoding:'utf8'});
  await chmod(tool,0o755);
  return {dir,tool};
};
const baseContract={working_directory:'/workspace',directories:[{path:'outputs',readable:true,writable:true,create_if_missing:false}],files:[{path:'bin/transfer',readable:true,executable:true}],interpreters:[{command:'bash',version_args:['--version']}],tools:[{name:'bash'}],mounts:[{target:'/workspace',read_only:false}],probes:[{id:'business-tool-self-test',argv:['/workspace/bin/transfer','--self-test'],expected_exit_codes:[0]}]};
const cases=[
  {id:'normal_executable_script',expected:'passed',mustContain:'file_executable:bin/transfer'},
  {id:'missing_execute_permission',expected:'failed',mode:0o644,mustContain:'file_not_executable:bin/transfer'},
  {id:'missing_interpreter',expected:'failed',mustContain:'interpreter_missing:harness-required-interpreter-absent',contract:c=>({...c,interpreters:[{command:'harness-required-interpreter-absent',version_args:['--version']}]})},
  {id:'output_directory_contract_mismatch',expected:'failed',mustContain:'directory_missing:output',contract:c=>({...c,directories:[{path:'output',readable:true,writable:true,create_if_missing:false}]})},
  {id:'working_directory_mismatch',expected:'failed',mustContain:'cwd_mismatch:expected=/workspace/task-cwd:actual=/workspace',contract:c=>({...c,working_directory:'/workspace/task-cwd'})},
  {id:'mount_read_write_contract_mismatch',expected:'failed',readonly:true,mustContain:'mount_contract_mismatch:/workspace:expected_read_write:actual=ro',contract:c=>({...c,mounts:[{target:'/workspace',read_only:false}]})},
  {id:'required_file_missing',expected:'failed',mustContain:'required_regular_file_missing_or_wrong_type:bin/required-helper',contract:c=>({...c,files:[...c.files,{path:'bin/required-helper',readable:true}]})},
  {id:'normal_business_tool_synthetic_probe',expected:'passed',mustContain:'probe:business-tool-self-test:exit=0'},
];
const results=[];
for(const spec of cases){
  const {dir,tool}=await baseWorkspace(spec.id);
  if(spec.mode!==undefined)await chmod(tool,spec.mode);
  const contract=normalizeExecutionContract(spec.contract?spec.contract(structuredClone(baseContract)):baseContract);
  const script=`id\ngrep ' /workspace ' /proc/mounts || true\nstat -c 'directory_mode=%a owner=%u:%g' /workspace/outputs\nif [ -w /workspace/outputs ]; then echo directory_write_access=yes; else echo directory_write_access=no; fi\n${buildExecutionPreflightCommand(contract)}\nprintf '%s\\n' S4_PREFLIGHT_COMPLETE\n`;
  const mount=`type=bind,source=${dir},target=/workspace${spec.readonly?',readonly':''}`;
  const run=spawnSync('docker',['run','--rm','--network','none','--mount',mount,'--workdir','/workspace','--entrypoint','/bin/sh',image,'-c',script],{encoding:'utf8',maxBuffer:1024*1024,timeout:30000});
  const preflight=parseExecutionPreflight(run.stderr);
  const completed=run.stdout.includes('S4_PREFLIGHT_COMPLETE');
  const expectedExit=spec.expected==='passed'?0:86;
  const okay=preflight.status===spec.expected&&run.status===expectedExit&&completed===(spec.expected==='passed')&&(preflight.diagnostics.includes(spec.mustContain)||run.stderr.includes(spec.mustContain));
  results.push({case_id:spec.id,expected_status:spec.expected,expected_diagnostic:spec.mustContain,actual_status:preflight.status,container_exit_code:run.status,s4_complete_sentinel_observed:completed,product_cli_started:false,diagnostics:preflight.diagnostics,management_host_uid:uid,management_host_gid:gid,container_default_user:imageDefaultUser,tool_host_mode:(await (await import('node:fs/promises')).stat(tool)).mode.toString(8).slice(-3),image,image_fingerprint:imageFingerprint,network:'none',test_passed:okay,stdout:run.stdout.trim(),stderr:run.stderr.trim()});
  if(!okay)throw new Error(`fixture_failed:${spec.id}:${JSON.stringify(results.at(-1))}`);
}
const payload={schema_version:'workstation-s4-preflight-matrix-v1',executed_at:new Date().toISOString(),host:os.hostname(),management_host_uid:uid,management_host_gid:gid,image,image_fingerprint:imageFingerprint,image_default_user:imageDefaultUser,contract_sha256:executionContractSha256(normalizeExecutionContract(baseContract)),product_model_calls:0,product_cli_started_cases:[],s4_complete_sentinel_cases:results.filter(x=>x.s4_complete_sentinel_observed).map(x=>x.case_id),cases:results,all_passed:results.every(x=>x.test_passed)};
await mkdir(path.join(root,'evidence'), {recursive:true});
const evidenceName=`s4-container-matrix-${image.includes('codex')?'codex':'dsh'}.json`;
await writeFile(path.join(root,'evidence',evidenceName),JSON.stringify(payload,null,2)+'\n');
const hash=createHash('sha256').update(await (await import('node:fs/promises')).readFile(path.join(root,'evidence',evidenceName))).digest('hex');
await writeFile(path.join(root,'evidence',`${evidenceName}.sha256`),`${hash}  ${evidenceName}\n`);
console.log(JSON.stringify({all_passed:payload.all_passed,case_count:results.length,host:payload.host,management_host_uid:uid,management_host_gid:gid,image_default_user:imageDefaultUser,image_fingerprint:imageFingerprint,evidence:path.join(root,'evidence',evidenceName),sha256:hash},null,2));
