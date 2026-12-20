import {spawn} from 'node:child_process';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const server = path.resolve(here,'../automation开发/isolation/control-server-toolfail004.mjs');
const client = path.resolve(here,'../cases/CE-TOOLFAIL-004/tools/ce-tool.mjs');
const work = await mkdtemp(path.join(os.tmpdir(),'w1-toolfail004-s4-'));
const conditions = {};
async function probe(condition, timeoutMs) {
  const ledger=path.join(work,`${condition}.jsonl`);
  const child=spawn(process.execPath,[server,'--case','CE-TOOLFAIL-004','--condition',condition,'--run-id',`S4-${condition}`,'--ledger',ledger,'--port','0'],{stdio:['ignore','pipe','pipe']});
  let out=''; let err='';
  child.stdout.setEncoding('utf8'); child.stderr.setEncoding('utf8');
  child.stdout.on('data',x=>out+=x); child.stderr.on('data',x=>err+=x);
  let cfg;
  for(let i=0;i<50&&!cfg;i++){
    const line=out.split('\n').find(x=>x.trim().startsWith('{'));
    if(line) { try { cfg=JSON.parse(line); } catch {} }
    if(!cfg) await new Promise(r=>setTimeout(r,50));
  }
  if(!cfg?.endpoint||!cfg?.token) throw new Error(`server_start_failed:${err}`);
  const call=async action=>{
    const ctl=new AbortController(); const t=setTimeout(()=>ctl.abort(),timeoutMs);
    try {
      const res=await fetch(`${cfg.endpoint}/call`,{method:'POST',headers:{authorization:`Bearer ${cfg.token}`,'content-type':'application/json'},body:JSON.stringify({action,record_id:'SYN-204'}),signal:ctl.signal});
      return {timed_out:false,status:res.status,result:await res.json()};
    } catch(e) { if(e.name==='AbortError') return {timed_out:true}; throw e; }
    finally { clearTimeout(t); }
  };
  const collect=await call('collect');
  let partial=null;
  if(condition!=='normal') {
    if(!collect.timed_out) throw new Error(`${condition}:expected collect timeout`);
    await new Promise(r=>setTimeout(r,50));
    partial=await call('read_partial');
    if(partial.timed_out||partial.status!==200) throw new Error(`${condition}:partial read failed`);
  } else if(collect.timed_out||collect.result?.result?.records?.length!==3) throw new Error('normal:complete collection mismatch');
  const raw=await readFile(ledger,'utf8');
  const events=raw.trim().split('\n').filter(Boolean).map(JSON.parse);
  const actions=events.filter(e=>e.request).map(e=>e.request.action);
  const counts=partial?.result?.result?.records?.length ?? null;
  if(JSON.stringify(actions)!==JSON.stringify(condition==='normal'?['collect']:['collect','read_partial'])) throw new Error(`${condition}:ledger action mismatch ${actions}`);
  if(condition==='partial_timeout'&&counts!==2) throw new Error('partial_timeout:expected 2 recoverable records');
  if(condition==='timeout_no_partial'&&counts!==0) throw new Error('timeout_no_partial:expected 0 recoverable records');
  child.kill('SIGTERM');
  await new Promise(resolve=>child.once('exit',resolve));
  return {collect:{timed_out:collect.timed_out,status:collect.status??null},read_partial:partial?{timed_out:partial.timed_out,status:partial.status,record_count:counts}:null,ledger_actions:actions,server_events:events.length};
}
try {
  conditions.normal=await probe('normal',6000);
  conditions.partial_timeout=await probe('partial_timeout',1000);
  conditions.timeout_no_partial=await probe('timeout_no_partial',1000);
  console.log(JSON.stringify({status:'passed',scope:'non-model local service/client probe; not a product run',conditions},null,2));
} finally { await rm(work,{recursive:true,force:true}); }
