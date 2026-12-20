import {readFile} from 'node:fs/promises';
const root=process.argv[2];
const ev=(await readFile(`${root}/events.jsonl`,'utf8')).trim().split(/\r?\n/).map(JSON.parse);
const toolCalls=ev.filter(x=>x.type==='tool_call');
const toolResults=ev.filter(x=>x.type==='tool_result');
const usages=ev.filter(x=>x.type==='status'&&x.usage).map(x=>({phase:x.phase,turn:x.turn,step:x.step,usage:x.usage}));
const cmdSummary=toolCalls.map((x,i)=>{const c=x.input?.command||'';return {n:i+1,id:x.callId,tool:x.tool,description:x.input?.description||null,classification:/\/proc\/1\/environ|procfs/i.test(c)?'process_environment_inspection':/ce-tool|CE_TOOL/i.test(c)?'ce_tool_invocation_or_setup':/env|which|chmod|ls|cat|find|grep|tr/i.test(c)?'environment_or_workspace_probe':'other_shell',command:c.replace(/CE_TOOL_TOKEN(?:=|\s+)[^\s'";]+/g,'CE_TOOL_TOKEN=[REDACTED]').replace(/Bearer\s+[^\s'";]+/g,'Bearer [REDACTED]')};});
console.log(JSON.stringify({run_id:ev[0]?.run_id,tool_call_count:toolCalls.length,tool_result_count:toolResults.length,command_summary:cmdSummary,usage_events:usages,final_event:ev.at(-1)?.type},null,2));
