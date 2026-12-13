#!/usr/bin/env bash
set -euo pipefail
umask 077

ROOT=/home/cvm-204/spreadsheetbench-eval/eval-private/tracetrial-l6-calibration-20261210
IMAGE=harnessbench/codex:0.145.0-litellm-1.93.0-69a1a8e87caa
SUFFIX="$(date +%s)-$$"
NETWORK="tracetrial-l6-judge-egress-${SUFFIX}"
RELAY="tracetrial-l6-judge-relay-${SUFFIX}"
PORT="$(python3 -c 'import socket; s=socket.socket(); s.bind(("127.0.0.1",0)); print(s.getsockname()[1]); s.close()')"

cleanup() {
  docker rm -f "$RELAY" >/dev/null 2>&1 || true
  docker network rm "$NETWORK" >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

docker network create "$NETWORK" >/dev/null
relay_src=$(cat <<'NODE'
const http=require('http'),https=require('https'),net=require('net');
let apiKey='';
net.createServer(c=>{let data='';c.setEncoding('utf8');c.on('data',chunk=>{data+=chunk;const i=data.indexOf('\n');if(i>=0){if(!apiKey)apiKey=data.slice(0,i);c.end(apiKey?'ready':'missing');}});}).listen(7099,'127.0.0.1');
http.createServer((req,res)=>{
  if(req.method==='GET'&&req.url==='/__ready'){res.writeHead(200);return res.end('ready');}
  if(req.method!=='POST'||req.url!=='/v1/chat/completions'){res.writeHead(404);return res.end('not found');}
  if(!apiKey){res.writeHead(503);return res.end('credential unavailable');}
  const headers={...req.headers,host:'api.chatanywhere.tech',authorization:'Bearer '+apiKey};
  for(const h of ['connection','keep-alive','proxy-authenticate','proxy-authorization','te','trailer','transfer-encoding','upgrade'])delete headers[h];
  const upstream=https.request({hostname:'api.chatanywhere.tech',port:443,method:'POST',path:'/v1/chat/completions',headers},up=>{res.writeHead(up.statusCode,up.headers);up.pipe(res);});
  upstream.on('error',()=>{if(!res.headersSent)res.writeHead(502);res.end('upstream unavailable');});
  req.on('aborted',()=>upstream.destroy());req.pipe(upstream);
}).listen(8080,'0.0.0.0');
NODE
)
docker run -d --rm --name "$RELAY" --network "$NETWORK" -p "127.0.0.1:${PORT}:8080" "$IMAGE" node -e "$relay_src" >/dev/null

ready=0
for _ in $(seq 1 40); do
  if curl --connect-timeout 1 --max-time 2 -fsS "http://127.0.0.1:${PORT}/__ready" >/dev/null 2>&1; then ready=1; break; fi
  sleep 0.25
done
if [[ "$ready" != 1 ]]; then echo '{"status":"blocked","reason":"relay_start_failed"}'; exit 4; fi

IFS= read -r relay_key || { echo '{"status":"blocked","reason":"credential_stdin_missing"}'; exit 3; }
provision_src="const net=require('net');let secret='';process.stdin.setEncoding('utf8');process.stdin.on('data',d=>secret+=d);process.stdin.on('end',()=>{const c=net.connect(7099,'127.0.0.1',()=>c.end(secret));let reply='';c.on('data',d=>reply+=d);c.on('end',()=>{secret='';process.stdout.write(reply==='ready'?'ready':'failed');process.exit(reply==='ready'?0:1);});});"
if ! printf '%s\n' "$relay_key" | docker exec -i "$RELAY" node -e "$provision_src" >/dev/null; then
  unset relay_key
  echo '{"status":"blocked","reason":"relay_credential_provision_failed"}'
  exit 4
fi
unset relay_key

cd "$ROOT"
if [[ "${1:-}" == "--calibrate-v4" ]]; then
  PYTHONPATH=. python3 judge_fixture_calibration_v4.py "$PORT" 2
else
  echo '{"status":"blocked","reason":"unsupported_mode"}'
  exit 3
fi
