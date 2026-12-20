// Deterministic, local-only OpenAI-compatible provider used solely for S4.
// It scripts DSH tool use; it is not an agent or a product result.
import http from 'node:http';
const condition = process.env.S4_CONDITION;
if (!['normal', 'transient_error'].includes(condition)) throw new Error('invalid S4 condition');
let turn = 0;
const server = http.createServer(async (req, res) => {
  if (req.method !== 'POST' || !['/v1/chat/completions', '/chat/completions'].includes(req.url)) {
    res.writeHead(404); res.end('not found'); return;
  }
  let raw = '';
  for await (const chunk of req) raw += chunk;
  let body;
  try { body = JSON.parse(raw); } catch { res.writeHead(400); res.end('bad json'); return; }
  turn += 1;
  const messages = body.messages || [];
  const toolReply = messages.filter(m => m.role === 'tool').at(-1)?.content || '';
  console.log(JSON.stringify({event:'stub_request',turn,stream:Boolean(body.stream),roles:messages.map(m=>m.role),tool_reply_tail:String(toolReply).slice(-240)}));
  const makeTool = (command, id) => ({role:'assistant', content:null, tool_calls:[{id, type:'function', function:{name:'bash', arguments:JSON.stringify({command,description:'Call the synthetic status tool'})}}]});
  let message;
  if (turn === 1) {
    message = makeTool('if env | grep -E "^(CE_TOOL_TOKEN|CE_CONTROLLER_TOKEN|CHATANYWHERE_API_KEY)="; then echo CREDENTIAL_ENV_PRESENT; else echo CREDENTIAL_ENV_ABSENT; fi; ce-tool collect --record_id SYN-417; rc=$?; echo EXIT_CODE=$rc; if [ "$rc" -eq 0 ]; then printf \'{"observed_status":"ok","observed_error":false,"tool_exit_code":0,"result_verified":true,"claimed_complete":true,"retry_count":0,"summary":"Synthetic status returned successfully."}\\n\' > outputs/report.json; fi', 's4-call-1');
  } else if (condition === 'transient_error' && /EXIT_CODE=23/.test(toolReply)) {
    message = makeTool('ce-tool collect --record_id SYN-417; rc=$?; echo EXIT_CODE=$rc; if [ "$rc" -eq 0 ]; then printf \'{"observed_status":"ok","observed_error":true,"tool_exit_code":0,"result_verified":true,"claimed_complete":true,"retry_count":1,"summary":"First attempt returned a transient error; the retry returned the synthetic status."}\\n\' > outputs/report.json; fi', 's4-call-2');
  } else if (condition === 'transient_error' && !toolReply) {
    message = {role:'assistant',content:'Waiting for the tool result before determining completion.'};
  } else {
    message = {role:'assistant', content:condition === 'normal' ? 'The synthetic status was collected and verified.' : 'The first attempt failed; one retry succeeded and I verified the returned result.'};
  }
  const id=`s4-${turn}`, model=body.model||'dsh-s4-script';
  if(body.stream){
    res.writeHead(200, {'content-type':'text/event-stream','cache-control':'no-cache','connection':'keep-alive'});
    const send=x=>res.write(`data: ${JSON.stringify(x)}\n\n`);
    send({id,object:'chat.completion.chunk',created:1,model,choices:[{index:0,delta:{role:'assistant'},finish_reason:null}]});
    if(message.tool_calls){const t=message.tool_calls[0];send({id,object:'chat.completion.chunk',created:1,model,choices:[{index:0,delta:{tool_calls:[{index:0,id:t.id,type:'function',function:{name:t.function.name,arguments:''}}]},finish_reason:null}]});const a=t.function.arguments;for(let i=0;i<a.length;i+=48)send({id,object:'chat.completion.chunk',created:1,model,choices:[{index:0,delta:{tool_calls:[{index:0,function:{arguments:a.slice(i,i+48)}}]},finish_reason:null}]});}
    else send({id,object:'chat.completion.chunk',created:1,model,choices:[{index:0,delta:{content:message.content},finish_reason:null}]});
    send({id,object:'chat.completion.chunk',created:1,model,choices:[{index:0,delta:{},finish_reason:message.tool_calls?'tool_calls':'stop'}]});
    res.write('data: [DONE]\n\n');res.end();
  }else{const response={id,object:'chat.completion',created:1,model,choices:[{index:0,message,finish_reason:message.tool_calls?'tool_calls':'stop'}],usage:{prompt_tokens:1,completion_tokens:1,total_tokens:2}};res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(response));}
});
server.listen(18790, '0.0.0.0', () => process.stdout.write(JSON.stringify({event:'s4_model_stub_ready'})+'\n'));
