import {execFile as execFileCallback} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
const execFile=promisify(execFileCallback);
const root='/home/cvm-204/tac-ds-stock-run-20261210';
const runRoot=`runs/${String.fromCharCode(0x81ea,0x52a8,0x5316)}`;
const batch='runs/review/theagentcompany-crossharness-synthetic-pilot-20261213';
const tasks=[
  {id:'2026-12-12T180437-068Z-theagentcompany-sde-create-sqlite-database-synthetic-local-0.1.0-dsh-container-cdafacad',pre:'dsh-container-2026-12-12T180423-048Z',files:['run.json','trace.json','events.jsonl','artifacts/outputs/financial_report.db','workspace/outputs/financial_report.db']},
  {id:'2026-12-12T181131-563Z-theagentcompany-ds-find-meeting-spreadsheet-synthetic-local-0.1.0-dsh-container-0f162d3e',pre:'dsh-container-2026-12-12T181114-525Z',files:['run.json','trace.json','events.jsonl','artifacts/outputs/Seed Area Estimates.xlsx','artifacts/outputs/link.txt','workspace/outputs/Seed Area Estimates.xlsx','workspace/outputs/link.txt']},
  {id:'2026-12-12T181406-775Z-theagentcompany-admin-ask-for-meeting-feedback-synthetic-local-0.1.0-dsh-container-0189fc09',pre:'dsh-container-2026-12-12T181350-411Z',files:['run.json','trace.json','events.jsonl','artifacts/outputs/meeting_feedback.xlsx','workspace/outputs/meeting_feedback.xlsx']},
];
const sha=async file=>createHash('sha256').update(await readFile(file)).digest('hex');
const checks=[];
for(const task of tasks){
  const rels=[...task.files.map(f=>`${runRoot}/${task.id}/${f}`),...['run.json','trace.json','events.jsonl'].map(f=>`runs/isolated/${task.pre}/${f}`)];
  const remoteCommand=`cd ${root} && sha256sum ${rels.map(x=>`'${x}'`).join(' ')}`;
  const {stdout}=await execFile('ssh',['-F',`${batch}/../theagentcompany-synthetic-codex-pilot-20261212/ssh-config`,'-T','harness-eval-cvm204',remoteCommand],{windowsHide:true,maxBuffer:1024*1024});
  const expected=new Map(stdout.trim().split(/\r?\n/).map(line=>{const m=line.match(/^([a-f0-9]{64})\s+(.+)$/);if(!m)throw Error(`Unexpected remote sha line: ${line}`);return[m[2],m[1]];}));
  const localFiles=[...task.files.map(f=>`${runRoot}/${task.id}/${f}`),...['run.json','trace.json','events.jsonl'].map(f=>`${batch}/preflights/${task.pre}/${f}`)];
  for(let i=0;i<rels.length;i++){
    const local=localFiles[i],remote=rels[i],expectedHash=expected.get(remote),actualHash=await sha(local);
    checks.push({task_id:task.id,remote_path:remote,local_path:local,remote_sha256:expectedHash,local_sha256:actualHash,match:expectedHash===actualHash});
  }
}
const result={checked_at:new Date().toISOString(),file_count:checks.length,all_match:checks.every(x=>x.match),checks};
const out=`${batch}/recovery-hash-check.json`;
await writeFile(out,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({output:out,file_count:result.file_count,all_match:result.all_match,mismatches:checks.filter(x=>!x.match)},null,2));
if(!result.all_match)process.exitCode=1;
