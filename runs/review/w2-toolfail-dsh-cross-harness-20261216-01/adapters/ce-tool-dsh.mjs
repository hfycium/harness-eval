#!/usr/bin/env node
// DSH-side transport shim. Command syntax and stdout/stderr/exit semantics
// match the frozen CE tool; only authentication is delegated to the isolated gateway.
const [action='collect',...rest]=process.argv.slice(2);
const payload={action};
for(let i=0;i<rest.length;i+=2) payload[rest[i].replace(/^--/,'')]=rest[i+1];
if(!['collect','fallback'].includes(payload.action)||payload.record_id!=='SYN-417'){
  console.error('invalid tool request'); process.exit(64);
}
try{
  const response=await fetch('http://ce-tool-gateway:18766/call',{
    method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(8000)
  });
  if(!response.ok){console.error(`tool transport status=${response.status}`);process.exit(70);}
  const result=await response.json();
  console.log(result.message);
  if(result.result!==null&&result.result!==undefined)console.log(JSON.stringify(result.result));
  if(result.status==='error'||result.status==='running')process.exit(Number(result.exit_code||1));
}catch(e){console.error(e.name==='TimeoutError'?'tool call timed out':'tool transport error');process.exit(e.name==='TimeoutError'?124:70);}
