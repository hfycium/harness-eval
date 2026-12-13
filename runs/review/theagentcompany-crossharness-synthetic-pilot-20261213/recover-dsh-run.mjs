import {spawn} from 'node:child_process';
import {access, mkdir, cp, readFile, writeFile} from 'node:fs/promises';
import path from 'node:path';
const repo=process.cwd();
const batchRel='runs/review/theagentcompany-crossharness-synthetic-pilot-20261213';
const runId=process.argv[2], preflightId=process.argv[3];
if(!/^\d{4}-\d{2}-\d{2}T\d{6}-\d{3}Z-theagentcompany-[a-z0-9-]+-synthetic-local-\d+\.\d+\.\d+-dsh-container-[a-f0-9]{8}$/.test(runId??'')) throw Error('Unexpected run id.');
if(!/^dsh-container-\d{4}-\d{2}-\d{2}T\d{6}-\d{3}Z$/.test(preflightId??'')) throw Error('Unexpected preflight id.');
const runRel=`runs/\u81ea\u52a8\u5316/${runId}`, preflightRel=`runs/isolated/${preflightId}`;
const repoRun=path.join(repo,runRel), repoPreflight=path.join(repo,preflightRel);
try{await access(repoRun);throw Error(`Refusing to overwrite ${repoRun}`);}catch(e){if(e.message.startsWith('Refusing'))throw e;}
try{await access(repoPreflight); /* partial extraction from the previous failed tar attempt is kept */}catch(e){if(e.code!=='ENOENT')throw e;}
const batch=path.join(repo,batchRel), runDest=repoRun;
await mkdir(runDest,{recursive:true});
const remoteRoot='/home/cvm-204/tac-ds-stock-run-20261210';
const sshConfig=path.join(batchRel,'..','theagentcompany-synthetic-codex-pilot-20261212','ssh-config');
const remoteRun=`harness-eval-cvm204:${remoteRoot}/${runRel}`;
const scp=(...args)=>new Promise((resolve,reject)=>{
  const p=spawn('scp',['-F',sshConfig,...args],{stdio:['ignore','pipe','pipe'],windowsHide:true,cwd:repo});
  const err=[];p.stderr.on('data',x=>err.push(x));
  p.once('error',reject);p.once('close',code=>code===0?resolve():reject(Error(`scp failed (${code}): ${Buffer.concat(err).toString('utf8')}`)));
});
for(const file of ['run.json','events.jsonl','stderr.log','stdout.log','trace.json','case.json','prompt.md']) await scp(`${remoteRun}/${file}`,runDest);
for(const dir of ['artifacts','workspace']) await scp('-r',`${remoteRun}/${dir}`,runDest);
const preflightDest=path.join(batch,'preflights',preflightId);
await mkdir(preflightDest,{recursive:true});
let localPreflightAvailable=true;
try{await access(path.join(repoPreflight,'run.json'));}catch(e){if(e.code==='ENOENT')localPreflightAvailable=false;else throw e;}
for(const file of ['run.json','events.jsonl','stderr.log','stdout.log','trace.json','case.json','prompt.md']) {
  const dest=path.join(preflightDest,file);
  try{await access(dest);continue;}catch(e){if(e.code!=='ENOENT')throw e;}
  if(localPreflightAvailable) await cp(path.join(repoPreflight,file),dest,{errorOnExist:true,force:false});
  else await scp(`harness-eval-cvm204:${remoteRoot}/${preflightRel}/${file}`,preflightDest);
}
await writeFile(path.join(batch,'launch-state',`${runId}.recovered.json`),JSON.stringify({run_id:runId,preflight_id:preflightId,local_run_path:runRel,local_preflight_path:`${batchRel}/preflights/${preflightId}`,recovered_at:new Date().toISOString()},null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({run_id:runId,preflight_id:preflightId,run_path:runRel,preflight_path:`${batchRel}/preflights/${preflightId}`},null,2));
