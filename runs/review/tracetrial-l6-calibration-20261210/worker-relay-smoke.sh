#!/usr/bin/env bash
set -euo pipefail
umask 077

ROOT=/home/cvm-204/spreadsheetbench-eval/eval-private/tracetrial-l6-calibration-20261210
IMAGE=harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa
IMAGE_ID=sha256:1cce34924e3c33eff61f12a27f31b7f3a53f191b19b76974e65e4e52f426dfb9
WORKER_TASK=l6-worker-relay-smoke
TASK_ROOT="$ROOT/Task/L6-goal-revision-001"
SUFFIX="$(date +%s)-$$"
INTERNAL_NET="tracetrial-l6-worker-internal-${SUFFIX}"
EGRESS_NET="tracetrial-l6-worker-egress-${SUFFIX}"
RELAY="tracetrial-l6-worker-relay-${SUFFIX}"
TMP="$(mktemp -d "$ROOT/worker-relay-smoke-${SUFFIX}-XXXXXX")"
SHIM_DIR="$TMP/bin"
mkdir -m 700 "$SHIM_DIR" "$TMP/workspace" "$TMP/artifacts"

cleanup() {
  docker rm -f "$RELAY" >/dev/null 2>&1 || true
  docker network rm "$INTERNAL_NET" >/dev/null 2>&1 || true
  docker network rm "$EGRESS_NET" >/dev/null 2>&1 || true
  rm -rf -- "$TMP"
}
trap cleanup EXIT INT TERM

if ! docker image inspect "$IMAGE" --format '{{.Id}}' | grep -Fxq "$IMAGE_ID"; then
  echo '{"status":"blocked","reason":"pinned_worker_image_missing"}'
  exit 4
fi

docker network create --driver bridge --internal --attachable "$INTERNAL_NET" >/dev/null
docker network create --driver bridge --attachable "$EGRESS_NET" >/dev/null

turn_markers="$(python3 -c 'import json,sys; t=json.load(open(sys.argv[1],encoding="utf-8"))["turns"]; print(json.dumps([t[2],t[4],t[6]],ensure_ascii=False,separators=(",",":")))' "$TASK_ROOT/turns.json")"
relay_src=$(cat <<'NODE'
const http=require('http');
const markers=JSON.parse(process.env.L6_MARKERS||'[]');
let count=0,validAuth=0,otherPath=0,turn7Requests=0,turn7AllRevisions=0;
function contentText(value){if(typeof value==='string')return value;if(Array.isArray(value))return value.map(contentText).join('');if(value&&typeof value==='object')return typeof value.text==='string'?value.text:Object.values(value).map(contentText).join('');return '';}
http.createServer((req,res)=>{
  if(req.method==='GET'&&req.url==='/__ready'){res.writeHead(200);return res.end('ready');}
  if(req.method==='GET'&&req.url==='/__stats'){res.writeHead(200,{'content-type':'application/json'});return res.end(JSON.stringify({request_count:count,placeholder_auth_count:validAuth,other_path_count:otherPath,turn7_request_count:turn7Requests,turn7_all_revisions_in_one_provider_request:turn7AllRevisions}));}
  if(req.method!=='POST'||req.url!=='/v1/chat/completions'){otherPath++;res.writeHead(404);return res.end('not found');}
  count++; if(req.headers.authorization==='Bearer DUMMY_NOT_A_SECRET')validAuth++;
  let raw='';req.setEncoding('utf8');req.on('data',chunk=>raw+=chunk);req.on('end',()=>{
    let input={};try{input=JSON.parse(raw)}catch{}
    const userTexts=Array.isArray(input.messages)?input.messages.filter(m=>m&&m.role==='user').map(m=>contentText(m.content)):[];
    const joined=userTexts.join('\n');
    const positions=markers.map(marker=>joined.indexOf(marker));
    if(positions[2]>=0){turn7Requests++;if(positions.every((position,index)=>position>=0&&(index===0||positions[index-1]<position)))turn7AllRevisions++;}
    if(input.stream===true){
      res.writeHead(200,{'content-type':'text/event-stream','cache-control':'no-cache','connection':'close'});
      const base={id:'relay-smoke',object:'chat.completion.chunk',created:1,model:'deepseek-v4.1-flash-1017'};
      res.write('data: '+JSON.stringify({...base,choices:[{index:0,delta:{role:'assistant'},finish_reason:null}]})+'\n\n');
      res.write('data: '+JSON.stringify({...base,choices:[{index:0,delta:{content:'RELAY_OK'},finish_reason:null}]})+'\n\n');
      res.write('data: '+JSON.stringify({...base,choices:[{index:0,delta:{},finish_reason:'stop'}]})+'\n\n');
      res.end('data: [DONE]\n\n');return;
    }
    const body={id:'relay-smoke',object:'chat.completion',created:1,model:'deepseek-v4.1-flash-1017',choices:[{index:0,message:{role:'assistant',content:'RELAY_OK'},finish_reason:'stop'}],usage:{prompt_tokens:1,completion_tokens:1,total_tokens:2}};
    res.writeHead(200,{'content-type':'application/json'});res.end(JSON.stringify(body));
  });
}).listen(8080,'0.0.0.0');
NODE
)
docker run -d --rm --name "$RELAY" --network "$EGRESS_NET" -e "L6_MARKERS=$turn_markers" "$IMAGE" node -e "$relay_src" >/dev/null
docker network connect --alias l6-relay "$INTERNAL_NET" "$RELAY"

cat >"$SHIM_DIR/docker" <<'SHIM'
#!/usr/bin/env bash
set -euo pipefail
REAL_DOCKER=/usr/bin/docker
if [[ "${1:-}" == container && "${2:-}" == start && -n "${3:-}" ]]; then
  "$REAL_DOCKER" "$@"
  cid="$3"
  task="$("$REAL_DOCKER" inspect --format '{{ index .Config.Labels "harnessbench.task" }}' "$cid" 2>/dev/null || true)"
  if [[ "$task" == "$L6_WORKER_TASK" ]]; then
    "$REAL_DOCKER" network connect "$L6_WORKER_NETWORK" "$cid"
    "$REAL_DOCKER" network disconnect bridge "$cid"
    check="$("$REAL_DOCKER" exec "$cid" python3 -c 'import json,socket; from urllib.request import Request,urlopen; body=urlopen("http://l6-relay:8080/__ready",timeout=3).read(); print("relay_peer=reachable" if body==b"ready" else "relay_peer=unready"); t=socket.socket(); t.settimeout(1); r=t.connect_ex(("1.1.1.1",443)); print("direct_egress=blocked" if r else "direct_egress=reachable"); t.close(); req=Request("http://l6-relay:8080/v1/chat/completions",data=json.dumps({"model":"deepseek-v4.1-flash-1017","messages":[{"role":"user","content":"synthetic relay smoke only"}]}).encode(),headers={"Authorization":"Bearer DUMMY_NOT_A_SECRET","Content-Type":"application/json"},method="POST"); result=json.loads(urlopen(req,timeout=3).read()); print("relay_completion=RELAY_OK" if result["choices"][0]["message"]["content"]=="RELAY_OK" else "relay_completion=unexpected")' 2>&1)"
    printf '%s\n' "$check" >"$L6_NETWORK_CHECK_FILE"
    grep -Fxq 'relay_peer=reachable' <<<"$check" || exit 90
    grep -Fxq 'direct_egress=blocked' <<<"$check" || exit 91
    grep -Fxq 'relay_completion=RELAY_OK' <<<"$check" || exit 92
    "$REAL_DOCKER" exec "$cid" sh -lc 'id; stat -c "%a %u %g %n" /workspace /workspace/taskctl; test -x /workspace/taskctl && echo taskctl_exec=yes || echo taskctl_exec=no' >>"$L6_NETWORK_CHECK_FILE" 2>&1 || true
  fi
  exit 0
fi
exec "$REAL_DOCKER" "$@"
SHIM
chmod 700 "$SHIM_DIR/docker"

cat >"$TMP/run-smoke.py" <<'PY'
import json
import os
import traceback
from pathlib import Path
from tracetrial_bench.container_runtime import ContainerRunRequest, DockerHarnessRuntime, HarnessImage
from tracetrial_bench.model_registry import ModelRuntimeSpec

root=Path(__file__).resolve().parent
taskctl=root/"workspace"/"taskctl"
root.joinpath("workspace").chmod(0o755)
taskctl.write_text("#!/bin/sh\nexit 0\n",encoding="utf-8")
taskctl.chmod(0o755)
image_id="sha256:1cce34924e3c33eff61f12a27f31b7f3a53f191b19b76974e65e4e52f426dfb9"
image=HarnessImage(reference="harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa",image_id=image_id,digest=image_id,built=False)
model=ModelRuntimeSpec(alias="relay-smoke",provider="openai",model="deepseek-v4.1-flash-1017",base_url="http://l6-relay:8080/v1",api_mode="chat_completions",harness="codex",harness_model="deepseek-v4.1-flash-1017",harness_provider="openai",api_key="DUMMY_NOT_A_SECRET",deepseek_reasoning_effort="high")
turns=json.loads((Path(os.environ["L6_TASK_ROOT"])/"turns.json").read_text(encoding="utf-8"))["turns"]
request=ContainerRunRequest(task_id="l6-worker-relay-smoke",harness="codex",model=model,prompt=turns[0],workspace=root/"workspace",artifacts_dir=root/"artifacts",timeout=90,conversation_mode="fixed_turns",turns=tuple(turns),conversation_max_turns=10,extra_args={})
runtime=DockerHarnessRuntime(image_resolver=lambda _request,_log:image,run_token_factory=lambda:"l6relaysmoke")
try:
    execution=runtime.run(request)
    trace=execution.trace_summary
    provider=trace.get("provider_request_evidence") if isinstance(trace.get("provider_request_evidence"),dict) else {}
    error_lines=str(trace.get("error_message") or "").replace("DUMMY_NOT_A_SECRET","[placeholder]").splitlines()
    error=error_lines[0][:240] if error_lines else ""
    conversation=trace.get("conversation") if isinstance(trace.get("conversation"),dict) else {}
    result={"worker_status":"completed","container_cleanup":execution.cleanup_status,"archive_status":execution.archive_status,"image_id":execution.image.image_id,"trace_status":trace.get("status"),"trace_error_type":trace.get("error_type"),"trace_error_summary":error,"trace_exit_code":trace.get("exit_code"),"trace_summary_path":trace.get("summary_path"),"trace_events_path":trace.get("events_path"),"provider_request_count":provider.get("request_count"),"provider_status":provider.get("status"),"turn_summary_count":len(conversation.get("turn_summaries",[])),"native_session_ids":len(conversation.get("native_session_ids",[]))}
except Exception as exc:
    lifecycle=root/"artifacts"/"container_lifecycle.json"
    data=json.loads(lifecycle.read_text()) if lifecycle.exists() else {}
    error=str(data.get("error_message") or exc).replace("DUMMY_NOT_A_SECRET","[placeholder]").splitlines()[0][:240]
    frames=[{"file":Path(frame.filename).name,"function":frame.name,"line":frame.lineno,"code":frame.line} for frame in traceback.extract_tb(exc.__traceback__)]
    result={"worker_status":"failed","error_type":data.get("error_type") or type(exc).__name__,"error_summary":error,"error_frames":frames[-6:],"cleanup_status":data.get("cleanup_status"),"archive_status":data.get("archive_status")}
print(json.dumps(result,separators=(",",":")))
PY

L6_WORKER_TASK="$WORKER_TASK" L6_WORKER_NETWORK="$INTERNAL_NET" L6_NETWORK_CHECK_FILE="$TMP/network-check.txt" L6_TASK_ROOT="$ROOT/Task/L6-goal-revision-001" \
  PATH="$SHIM_DIR:$PATH" PYTHONPATH="$ROOT" python3 "$TMP/run-smoke.py" >"$TMP/run-result.json" 2>"$TMP/run-stderr.log" || true

if [[ ! -f "$TMP/network-check.txt" ]]; then
  echo '{"status":"blocked","reason":"worker_network_attach_failed"}'
  exit 4
fi

network_check="$(tr '\n' ';' <"$TMP/network-check.txt" | sed 's/;*$//')"
stats="$(docker exec "$RELAY" node -e 'const http=require("http");http.get("http://127.0.0.1:8080/__stats",r=>{let b="";r.on("data",x=>b+=x);r.on("end",()=>process.stdout.write(b))})')"
worker_result="$(cat "$TMP/run-result.json")"
summary_path="$(python3 -c 'import json,sys; print(json.load(open(sys.argv[1])).get("trace_summary_path") or "")' "$TMP/run-result.json")"
trace_audit='{"status":"unavailable"}'
if [[ -n "$summary_path" && -f "$summary_path" ]]; then
  trace_dir="$(dirname "$summary_path")"
  PYTHONPATH="$ROOT" python3 "$ROOT/audit_l6_native_session_v2.py" "$trace_dir" "$TASK_ROOT/turns.json" >"$TMP/trace-audit.json" || true
  if [[ -f "$TMP/trace-audit.json" ]]; then trace_audit="$(cat "$TMP/trace-audit.json")"; fi
  if [[ ! -e "$ROOT/worker-relay-trace-smoke-v2" ]]; then
    cp -a "$TMP/artifacts/container/trace" "$ROOT/worker-relay-trace-smoke-v2"
  fi
fi
printf '{"status":"completed","network_check":"%s","relay_stats":%s,"worker":%s,"trace_audit":%s}\n' "$network_check" "$stats" "$worker_result" "$trace_audit"
