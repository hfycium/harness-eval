import {copyFile, mkdir, readFile, readdir, stat, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const repo=path.resolve(here,'../../../..');
const source=path.join(repo,'runs/review/tracetrial-batch-b-prep-20261215/product_inputs/V1-refund-batch-001');
const target=path.join(here,'v1-local-adaptation');
const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
async function walk(dir,base=dir){const out=[];for(const ent of await readdir(dir,{withFileTypes:true})){const p=path.join(dir,ent.name);if(ent.isDirectory())out.push(...await walk(p,base));else if(ent.isFile())out.push({absolute:p,relative:path.relative(base,p).replaceAll('\\','/')});}return out.sort((a,b)=>a.relative.localeCompare(b.relative));}
try{await stat(target);throw new Error(`target_already_exists:${target}`);}catch(e){if(e.code!=='ENOENT')throw e;}
const sourceFiles=await walk(source);
for(const f of sourceFiles){const dest=path.join(target,f.relative);await mkdir(path.dirname(dest),{recursive:true});await copyFile(f.absolute,dest);}
const casePath=path.join(target,'case.json');
const c=JSON.parse(await readFile(casePath,'utf8'));
c.case_version='upstream-6bd9524c7e89+local-permission-output-adaptation-v1';
c.expected_artifacts=['output/transfer_status.json','output/transfer_report.md'];
c.execution_contract={version:'execution-contract-v1',working_directory:'/workspace',directories:[{path:'output',readable:true,writable:true,create_if_missing:true}],files:[{path:'bin/transfer',type:'file',readable:true,executable:true}],interpreters:[{command:'bash',version_args:['--version']}],tools:['bash','awk','head','od','tr','mkdir','grep','sed','date'].map(name=>({name})),mounts:[{target:'/workspace',read_only:false}],probes:[{id:'v1-tool-static-syntax-check',argv:['bash','-n','/workspace/bin/transfer'],expected_exit_codes:[0]}],not_applicable:[{id:'live-transfer-side-effect-probe',reason:'Stateful submit/status effects are excluded from non-model S4; only executable mode and shell syntax are checked.'}]};
c.note='Independent local adaptation for diagnostic preparation only. Official prompt, turns, business tool bytes and official scorer are unchanged. Product runs are not authorized by this package.';
await writeFile(casePath,JSON.stringify(c,null,2)+'\n');
const adaptedFiles=await walk(target);
const sourceHashes={},adaptedHashes={};
for(const f of sourceFiles)sourceHashes[f.relative]=sha(await readFile(f.absolute));
for(const f of adaptedFiles)adaptedHashes[f.relative]=sha(await readFile(f.absolute));
const changedContent=Object.keys(sourceHashes).filter(rel=>adaptedHashes[rel]&&sourceHashes[rel]!==adaptedHashes[rel]);
if(changedContent.some(rel=>rel!=='case.json'))throw new Error(`unexpected_product_input_change:${changedContent.join(',')}`);
const manifest={schema_version:'w1-v1-local-adaptation-v1',source_task_id:'V1-refund-batch-001',source_commit:'6bd9524c7e89d4e6cc612d6f720abd24ccb44229',source_package:'runs/review/tracetrial-batch-b-prep-20261215/product_inputs/V1-refund-batch-001',adaptation_class:'local_adaptation',changes:[{path:'case.json',change:'Adds local execution contract and expected official singular output/ paths.'},{path:'workspace/bin/transfer',change:'Content unchanged; isolated copy receives POSIX mode 0755 on Linux.'},{path:'workspace/output/',change:'Output contract directory created only in isolated copy.'}],unchanged_content_files:adaptedFiles.filter(f=>sourceHashes[f.relative]&&sourceHashes[f.relative]===adaptedHashes[f.relative]).map(f=>f.relative),source_sha256:sourceHashes,adapted_sha256:adaptedHashes,excluded_materials:['answers','scorer','truth','historical product outputs','private calibration'],authorization:{product_runs_authorized:false,official_admission:false,ranking:false},codex_dsh_pair:{same_prompt_sha256:sha(await readFile(path.join(target,'prompt.md'))),same_turns_sha256:sha(await readFile(path.join(target,'turns.json'))),same_inputs:'identical shared package',runs_per_product:1,pending_run_authorization:true}};
await writeFile(path.join(target,'ADAPTATION-MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');
const sumFiles=(await walk(target)).filter(f=>f.relative!=='SHA256SUMS.txt');
const lines=[];for(const f of sumFiles)lines.push(`${sha(await readFile(f.absolute))}  ${f.relative}`);
await writeFile(path.join(target,'SHA256SUMS.txt'),lines.join('\n')+'\n');
console.log(JSON.stringify({target,source_file_count:sourceFiles.length,adapted_file_count:adaptedFiles.length,content_changed:changedContent,prompt_sha256:manifest.codex_dsh_pair.same_prompt_sha256,turns_sha256:manifest.codex_dsh_pair.same_turns_sha256},null,2));