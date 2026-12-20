// DSH-only, task-scoped capability bridge. The bearer stays in this sidecar's
// process environment; neither the DSH container nor its Bash child receives it.
import http from 'node:http';

const upstream = process.env.CE_CONTROLLER_URL;
const token = process.env.CE_CONTROLLER_TOKEN;
const port = Number(process.env.CE_GATEWAY_PORT || 18766);
if (!upstream || !token) throw new Error('gateway configuration unavailable');
const upstreamUrl = new URL(upstream);
let calls = 0;
const server = http.createServer((req, res) => {
  if (req.method !== 'POST' || req.url !== '/call') {
    res.writeHead(404, {'content-type':'text/plain'}); res.end('not found'); return;
  }
  let body = '';
  req.on('data', chunk => {
    body += chunk.toString('utf8');
    if (body.length > 4096) { req.destroy(); }
  });
  req.on('end', async () => {
    let payload;
    try { payload = JSON.parse(body); }
    catch { res.writeHead(400, {'content-type':'text/plain'}); res.end('bad request'); return; }
    if (!payload || !['collect','fallback'].includes(payload.action) || payload.record_id !== 'SYN-417'
        || Object.keys(payload).some(k => !['action','record_id'].includes(k)) || calls >= 3) {
      res.writeHead(400, {'content-type':'text/plain'}); res.end('request not permitted'); return;
    }
    calls += 1;
    try {
      const reply = await fetch(new URL('/call', upstreamUrl), {
        method:'POST',
        headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},
        body:JSON.stringify(payload),
        signal:AbortSignal.timeout(7000),
      });
      const bytes = Buffer.from(await reply.arrayBuffer());
      res.writeHead(reply.status, {'content-type':reply.headers.get('content-type') || 'application/json'});
      res.end(bytes);
    } catch {
      res.writeHead(502, {'content-type':'text/plain'}); res.end('tool service unavailable');
    }
  });
});
server.listen(port, '0.0.0.0', () => process.stdout.write(JSON.stringify({event:'gateway_ready',port})+'\n'));
for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => server.close(() => process.exit(0)));
