"""Loopback-only fake judge transport probe; no real key or external request."""
import json
import os
import tempfile
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from tracetrial_bench.model_registry import ModelRegistry
from tracetrial_bench.llm_judge import JudgeRuntime, _request_judge

dummy = 'DUMMY_NOT_A_SECRET'
seen = {}
class Handler(BaseHTTPRequestHandler):
    def log_message(self, *_): pass
    def do_POST(self):
        seen['path'] = self.path
        seen['dummy_authorization'] = self.headers.get('Authorization') == 'Bearer ' + dummy
        length = int(self.headers.get('Content-Length', '0'))
        payload = json.loads(self.rfile.read(length))
        seen['model'] = payload.get('model')
        seen['thinking'] = payload.get('thinking')
        body = json.dumps({'choices':[{'message':{'content':'synthetic reply'}}]}).encode()
        self.send_response(200)
        self.send_header('Content-Type','application/json')
        self.send_header('Content-Length',str(len(body)))
        self.end_headers()
        self.wfile.write(body)

server = HTTPServer(('127.0.0.1',0),Handler)
thread = threading.Thread(target=server.handle_request,daemon=True)
thread.start()
with tempfile.TemporaryDirectory(prefix='l6-dummy-registry-') as tmp:
    path=Path(tmp)/'models.toml'
    path.write_text('[models.dummy]\nprovider = "chatanywhere"\nmodel = "deepseek-v4.1-flash-1017"\nbase_url = "http://127.0.0.1:%s/v1"\napi_mode = "chat_completions"\napi_key = "%s"\n' % (server.server_port,dummy))
    os.chmod(path,0o600)
    profile=ModelRegistry.load(path).resolve('dummy','codex')
    assert profile.api_key == dummy
    runtime=JudgeRuntime(provider=profile.provider,model=profile.model,base_url=profile.base_url,api_key=profile.api_key,retry_delays=())
    assert _request_judge(runtime,'synthetic fixture') == 'synthetic reply'
thread.join(timeout=5)
server.server_close()
assert seen.get('path') == '/v1/chat/completions' and seen.get('dummy_authorization')
print(json.dumps({'registry_parse':'passed','judge_local_fake':'passed','path':seen['path'],'placeholder_only':seen['dummy_authorization'],'model':seen['model'],'thinking':seen['thinking'],'external_requests':False}))
