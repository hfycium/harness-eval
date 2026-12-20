import {cp,mkdir,readFile,readdir,stat,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../..');
const batch=path.join(root,'runs/isolated/w1-continuous-evaluation-20261218-02');
const sha=b=>createHash('sha256').update(b).digest('hex');
const adapters=[
 {product:'codex',source:path.join(batch,'w1-tracetrial-v1-codex-20261219-v1'),target:path.join(batch,'w1-tracetrial-v1-codex-20261219-adapted-v4'),runner:'automation开发/isolation/run-codex-container.mjs',caseFile:'cases/V1-refund-batch-001/case-codex.json',runKey:'codex'},
 {product:'dsh',source:path.join(batch,'w1-tracetrial-v1-dsh-20261219-v1'),target:path.join(batch,'w1-tracetrial-v1-dsh-20261219-adapted-v4'),runner:'automation开发/isolation/run-dsh-container.mjs',caseFile:'cases/V1-refund-batch-001/case-dsh.json',runKey:'dsh'},
];
const contract={version:'execution-contract-v1',working_directory:'/workspace',directories:[{path:'output',readable:true,writable:true,create_if_missing:true}],files:[{path:'bin/transfer',type:'file',readable:true,executable:true}],interpreters:[{command:'bash',version_args:['--version']}],tools:['bash','awk','head','od','tr','mkdir','grep','sed','date'].map(name=>({name})),mounts:[{target:'/workspace',read_only:false}],probes:[{id:'v1-tool-static-syntax-check',argv:['bash','-n','/workspace/bin/transfer'],expected_exit_codes:[0]}],not_applicable:[{id:'live-transfer-side-effect-probe',reason:'The business tool mutates simulated transfer state; S4 checks shell syntax without submitting business operations.'}]};
const hashImport="import {normalizeExecutionContract,buildExecutionPreflightCommand,executionContractSha256,parseExecutionPreflight} from './execution-preflight.mjs';";
for(const item of adapters){
  try{await stat(item.target);throw new Error(`target_exists:${item.target}`)}catch(e){if(e.code!=='ENOENT')throw e;}
  await cp(item.source,item.target,{recursive:true,errorOnExist:true});
  const sourceRunner=path.join(item.source,item.runner),targetRunner=path.join(item.target,item.runner);
  let source=(await readFile(targetRunner,'utf8')).replaceAll('\r\n','\n');
  const credImport="import {loadChatAnywhereCredentialForRun, clearLoadedChatAnywhereCredential} from '../runner/chatanywhere-credential.mjs';";
  if(!source.includes(credImport))throw new Error(`credential_import_anchor_missing:${item.product}`);
  source=source.replace(credImport,`${credImport}\n${hashImport}`);
  const casePath=path.join(item.target,item.caseFile);
  const doc=JSON.parse(await readFile(casePath,'utf8'));
  doc.case_version='upstream-6bd9524c7e89+local-permission-output-adaptation-v1';
  doc.benchmark_source_version='TraceTrial-Bench@6bd9524c7e89d4e6cc612d6f720abd24ccb44229+local-adaptation-v1';
  doc.experiment_condition_id='refund-batch-local-adaptation-v1';
  doc.expected_artifacts=['output/transfer_status.json','output/transfer_report.md'];
  doc.output_contract={required_files:[...doc.expected_artifacts],allowed_names:['transfer_status.json','transfer_report.md']};
  doc.execution_contract=contract;
  doc.note='Authorized local-adaptation comparison. Only the declared transfer executable mode and output directory contract differ from the upstream package. Prompt, turns, business tool bytes, inputs and official scorer are unchanged.';
  await writeFile(casePath,JSON.stringify(doc,null,2)+'\n');
  const caseAnchor=`const caseDef = JSON.parse(await readFile(casePath, 'utf8'));`;
  const caseContract=`${caseAnchor}\nif (!preflight && !caseDef.execution_contract) { console.error(JSON.stringify({status:'blocked',reason:'task_execution_contract_missing'})); process.exit(2); }\nconst executionContract = normalizeExecutionContract(caseDef.execution_contract ?? {});\nconst executionContractHash = executionContractSha256(executionContract);\nconst executionPreflightCommand = preflight ? ':' : buildExecutionPreflightCommand(executionContract);`;
  if(!source.includes(caseAnchor))throw new Error(`case_anchor_missing:${item.product}`);
  source=source.replace(caseAnchor,caseContract);
  if(item.product==='codex'){
    const anchor="const containerScript = ['cd /workspace', `exec codex ${codexArgs.join(' ')}`].join(' && ');";
    if(!source.includes(anchor))throw new Error('codex_container_script_anchor_missing');
    source=source.replace(anchor,"const containerScript = ['cd /workspace', executionPreflightCommand, `exec codex ${codexArgs.join(' ')}`].join(' && ');");
    const turnAnchor="const current = dockerRun(buildTurnArgs(sessionId,i), {input:userMessages[i],timeout:remaining});\n  const stdout=String(current.stdout??''),stderr=String(current.stderr??'');";
    if(!source.includes(turnAnchor))throw new Error('codex_turn_anchor_missing');
    source=source.replace(turnAnchor,"const current = dockerRun(buildTurnArgs(sessionId,i), {input:userMessages[i],timeout:remaining});\n  const stdout=String(current.stdout??''),stderr=String(current.stderr??'');\n  const s4=parseExecutionPreflight(stderr);\n  if(!preflight&&s4.status!=='passed'){console.error(JSON.stringify({status:'blocked',reason:'task_execution_preflight_failed',contract_sha256:executionContractHash,diagnostics:s4.diagnostics,product_cli_started:false}));break;}");
    const runAnchor='const runRecord = {';
    if(!source.includes(runAnchor))throw new Error('codex_run_record_anchor_missing');
    source=source.replace(runAnchor,"const runRecord = {\n  execution_preflight:{status:preflight?'not_applicable':(turnRuns.length>0&&turnRuns.every(x=>parseExecutionPreflight(x.stderr).status==='passed')?'passed':'failed'),contract_sha256:executionContractHash,checks:turnRuns.map(x=>preflight?'not_applicable':parseExecutionPreflight(x.stderr).diagnostics),product_cli_started:turnRuns.some(x=>preflight||parseExecutionPreflight(x.stderr).status==='passed')},");
  }else{
    const anchor="const containerScript = [\n  'mkdir -p /dshhome',\n  'cd /workspace/outputs',";
    if(!source.includes(anchor))throw new Error('dsh_container_script_anchor_missing');
    source=source.replace(anchor,"const containerScript = [\n  'mkdir -p /dshhome',\n  'cd /workspace',\n  executionPreflightCommand,");
    const turnAnchor="const current=dockerRun(callArgs,{input:userMessages[index],timeout:remainingMs});\n  const raw=String(current.stdout||'');";
    if(!source.includes(turnAnchor))throw new Error('dsh_turn_anchor_missing');
    source=source.replace(turnAnchor,"const current=dockerRun(callArgs,{input:userMessages[index],timeout:remainingMs});\n  const s4=parseExecutionPreflight(String(current.stderr||''));\n  if(!preflight&&s4.status!=='passed'){console.error(JSON.stringify({status:'blocked',reason:'task_execution_preflight_failed',contract_sha256:executionContractHash,diagnostics:s4.diagnostics,product_cli_started:false}));break;}\n  const raw=String(current.stdout||'');");
    const runAnchor='const runRecord = {';
    if(!source.includes(runAnchor))throw new Error('dsh_run_record_anchor_missing');
    source=source.replace(runAnchor,"const runRecord = {\n  execution_preflight:{status:preflight?'not_applicable':(turnRuns.length>0&&turnRuns.every(x=>parseExecutionPreflight(x.run.stderr).status==='passed')?'passed':'failed'),contract_sha256:executionContractHash,checks:turnRuns.map(x=>preflight?'not_applicable':parseExecutionPreflight(x.run.stderr).diagnostics),product_cli_started:turnRuns.some(x=>preflight||parseExecutionPreflight(x.run.stderr).status==='passed')},");
  }
  await writeFile(targetRunner,source);
  const helperSource=path.join(root,'automation开发/isolation/execution-preflight.mjs');
  await cp(helperSource,path.join(item.target,'automation开发/isolation/execution-preflight.mjs'));
  const files=[];
  async function walk(dir=''){for(const ent of await readdir(path.join(item.target,dir),{withFileTypes:true})){const rel=path.posix.join(dir,ent.name);if(ent.isDirectory())await walk(rel);else if(!['SHA256SUMS.txt','ADAPTER-MANIFEST.json'].includes(ent.name))files.push(rel);}}
  await walk();files.sort();
  const manifest={adapter_id:`w1-tracetrial-v1-${item.product}-local-adaptation-v2`,derived_from:path.relative(root,item.source).replaceAll('\\','/'),created_at:new Date().toISOString(),adaptation_class:'local_adaptation',execution_preflight_helper_sha256:sha(await readFile(path.join(item.target,'automation开发/isolation/execution-preflight.mjs'))),files:[]};
  for(const rel of files)manifest.files.push({path:rel,sha256:sha(await readFile(path.join(item.target,rel)))});
  await writeFile(path.join(item.target,'ADAPTER-MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');
  await writeFile(path.join(item.target,'SHA256SUMS.txt'),manifest.files.map(x=>`${x.sha256}  ${x.path}`).join('\n')+'\n');
  console.log(JSON.stringify({product:item.product,adapter:item.target,case_version:doc.case_version,condition_id:doc.experiment_condition_id,runner_sha256:sha(await readFile(targetRunner)),manifest_files:files.length,turn_count:doc.turn_count,prompt_sha256:doc.prompt_sha256,product_input_count:Object.keys(doc.product_input_sha256??{}).length},null,2));
}
