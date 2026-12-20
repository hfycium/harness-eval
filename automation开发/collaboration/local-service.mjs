import { createServer } from 'node:http';
import { randomBytes, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, realpath } from 'node:fs/promises';
import { dirname, basename, resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { openCollaborationRepository, CollaborationServiceError } from './sqlite-repository.mjs';
import { createMcpProtocolHandler, prepareManualHandoff, submitManualResult, manualRelayStatus } from './mcp-server.mjs';
import { materializeTaskDocument } from './task-documents.mjs';
import { buildNativeThreadHandoff } from './native-thread-contract.mjs';
import { buildTodoProjection } from './todo-projection.mjs';

const moduleDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(moduleDir, '../..');
const dashboardRoot = resolve(repoRoot, 'dashboard');
const WEB_ASSETS = new Map([
  ['/collaboration.html', ['collaboration.html', 'text/html; charset=utf-8']],
  ['/collaboration.css', ['collaboration.css', 'text/css; charset=utf-8']],
  ['/collaboration.js', ['collaboration.js', 'text/javascript; charset=utf-8']],
  ['/collaboration-store.js', ['collaboration-store.js', 'text/javascript; charset=utf-8']],
  ['/collaboration-api-store.js', ['collaboration-api-store.js', 'text/javascript; charset=utf-8']]
]);
const MAX_BODY_BYTES = 1024 * 1024;

function json(response, status, body, headers = {}) {
  response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', ...headers });
  response.end(JSON.stringify(body));
}

function readBody(request) {
  return new Promise((resolveBody, reject) => {
    const chunks = [];
    let size = 0;
    request.on('data', chunk => {
      size += chunk.length;
      if (size > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body too large'), { code: 'BODY_TOO_LARGE', status: 413 }));
        request.destroy();
        return;
      }
      chunks.push(chunk);
    });
    request.on('end', () => {
      try { resolveBody(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(Object.assign(new Error('Request body must be valid JSON'), { code: 'INVALID_JSON', status: 400 })); }
    });
    request.on('error', reject);
  });
}

function cookieValue(header, name) {
  for (const pair of String(header || '').split(';')) {
    const index = pair.indexOf('=');
    if (index < 0) continue;
    if (pair.slice(0, index).trim() === name) return decodeURIComponent(pair.slice(index + 1).trim());
  }
  return '';
}

function safeEqual(a, b) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && timingSafeEqual(left, right);
}

function buildError(error) {
  return { code: error.code || 'INTERNAL_ERROR', message: error.message || 'Request failed', details: error.details || undefined };
}

function containsRepositoryPath(path) {
  const rel = relative(repoRoot, resolve(path));
  return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel));
}

export async function createCollaborationHttpService({ repository, taskDocumentRoot = repoRoot, workItemRoot = repoRoot, port = 8787, host = '127.0.0.1', appServerVersion = 'unverified', allowedOrigins = ['http://127.0.0.1:8000', 'http://localhost:8000'] }) {
  if (!['127.0.0.1', '::1', 'localhost'].includes(host)) throw new Error('Collaboration service may only bind to loopback');
  const sessionSecret = randomBytes(32).toString('base64url');
  let listeningPort = port;
  const currentOrigin = () => `http://${host.includes(':') ? `[${host}]` : host}:${listeningPort}`;
  const configuredOrigins = new Set(allowedOrigins);
  for (const origin of configuredOrigins) {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'http:' || !['127.0.0.1', 'localhost', '[::1]'].includes(parsed.hostname)) throw new Error(`Allowed collaboration origin must be loopback HTTP: ${origin}`);
  }
  const serviceOrigins = () => new Set([currentOrigin(), `http://localhost:${listeningPort}`]);
  const isAllowedOrigin = origin => serviceOrigins().has(origin) || configuredOrigins.has(origin);
  const corsHeaders = origin => ({
    'access-control-allow-origin': origin,
    'access-control-allow-credentials': 'true',
    'access-control-allow-methods': 'GET, POST, OPTIONS',
    'access-control-allow-headers': 'content-type',
    'access-control-max-age': '300',
    vary: 'Origin'
  });

  async function serveAsset(pathname, response) {
    const asset = WEB_ASSETS.get(pathname);
    if (!asset) return false;
    const [filename, contentType] = asset;
    let body = await readFile(resolve(dashboardRoot, filename));
    if (pathname === '/collaboration.html') {
      let html = body.toString('utf8');
      html = html.replace(/(<script src="\.\/collaboration-store\.js(?:\?[^\"]*)?" defer><\/script>)/, '<script src="/api-mode.js" defer></script>\n  $1');
      body = Buffer.from(html, 'utf8');
    }
    response.writeHead(200, { 'content-type': contentType, 'cache-control': 'no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' http://127.0.0.1:8787; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'" });
    response.end(body);
    return true;
  }

  async function handle(request, response) {
    const expectedHost = `${host.includes(':') ? `[${host}]` : host}:${listeningPort}`;
    const acceptedHosts = new Set([expectedHost, `127.0.0.1:${listeningPort}`, `localhost:${listeningPort}`]);
    if (!acceptedHosts.has(request.headers.host)) return json(response, 421, { error: { code: 'INVALID_HOST', message: 'Host header is not allowed' } });
    const url = new URL(request.url || '/', `http://${request.headers.host}`);
    const origin = request.headers.origin;
    const isApi = url.pathname.startsWith('/api/');
    if (isApi && origin && !isAllowedOrigin(origin)) return json(response, 403, { error: { code: 'ORIGIN_REJECTED', message: 'Origin is not allowed' } });
    const apiJson = (status, body, headers = {}) => json(response, status, body, { ...(origin && isAllowedOrigin(origin) ? corsHeaders(origin) : {}), ...headers });
    if (isApi && request.method === 'OPTIONS') {
      if (!origin || !isAllowedOrigin(origin)) return json(response, 403, { error: { code: 'ORIGIN_REJECTED', message: 'Origin is not allowed' } });
      if (request.headers['access-control-request-method'] !== 'POST' || request.headers['access-control-request-headers']?.toLowerCase() !== 'content-type') return apiJson(400, { error: { code: 'PREFLIGHT_REJECTED', message: 'Preflight request is not allowed' } });
      response.writeHead(204, { ...corsHeaders(origin), 'cache-control': 'no-store' });
      response.end();
      return;
    }
    if (request.method === 'GET' && url.pathname === '/api/health') return json(response, 200, { status: 'ready', apiVersion: 1, storage: 'sqlite', appServerVersion });
    if (request.method === 'GET' && url.pathname === '/api-mode.js') {
      response.writeHead(200, { 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; script-src 'self'" });
      response.end('window.HARNESS_COLLAB_API_MODE = true; window.HARNESS_COLLAB_API_ORIGIN = window.location.origin;');
      return;
    }
    if (request.method === 'GET' && await serveAsset(url.pathname, response)) return;

    if (request.method === 'POST' && url.pathname === '/api/session') {
      if (!origin || !isAllowedOrigin(origin)) return apiJson(403, { error: { code: 'ORIGIN_REJECTED', message: 'Origin is not allowed' } });
      response.writeHead(204, { ...corsHeaders(origin), 'cache-control': 'no-store', 'set-cookie': `collab_session=${encodeURIComponent(sessionSecret)}; HttpOnly; SameSite=Strict; Path=/api` });
      response.end();
      return;
    }

    if (!url.pathname.startsWith('/api/')) return json(response, 404, { error: { code: 'NOT_FOUND', message: 'Not found' } });
    if (!safeEqual(cookieValue(request.headers.cookie, 'collab_session'), sessionSecret)) return json(response, 401, { error: { code: 'UNAUTHENTICATED', message: 'Local browser session is missing or expired' } });
    if (request.method !== 'GET' && (!origin || !isAllowedOrigin(origin))) return apiJson(403, { error: { code: 'ORIGIN_REJECTED', message: 'Origin is not allowed' } });

    try {
      if (request.method === 'GET' && url.pathname === '/api/state') return apiJson(200, { snapshot: repository.getSnapshot(), apiVersion: 1 });
      if (request.method === 'GET' && url.pathname === '/api/todos') return apiJson(200, { todos: await buildTodoProjection(repository.getSnapshot(), workItemRoot), apiVersion: 1 });
      if (request.method === 'GET' && url.pathname === '/api/threads') return apiJson(405, { error: { code: 'METHOD_NOT_ALLOWED', message: 'Thread enumeration is disabled' } }, { allow: 'POST' });
      if (request.method === 'GET' && /^\/api\/tasks\/[^/]+\/dispatches$/.test(url.pathname)) {
        const taskId = decodeURIComponent(url.pathname.split('/')[3]);
        return apiJson(200, { dispatches: repository.listDispatches(taskId) });
      }
      if (request.method === 'POST' && url.pathname === '/api/command') {
        if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') return apiJson(415, { error: { code: 'JSON_REQUIRED', message: 'Content-Type must be application/json' } });
        const body = await readBody(request);
        const actor = { role: 'primary', name: '本机协作看板' };
        const { command, args = {}, expectedRevision } = body;
        let result;
        switch (command) {
          case 'createTask': result = await repository.createTask(args.task, actor, expectedRevision); break;
          case 'updateTask': result = await repository.updateTask(args.taskId, args.patch, actor, expectedRevision); break;
          case 'assignTask': result = await repository.assignTask(args.taskId, args.owner, actor, expectedRevision); break;
          case 'transition': result = await repository.transition(args.taskId, args.status, actor, expectedRevision, args.reason); break;
          case 'submitResult': {
            const task = repository.getTask(args.taskId);
            result = await repository.submitResult(args.taskId, args.submission, { role: 'executor', name: task.executorThread || task.owner || '执行对话' }, expectedRevision);
            break;
          }
          case 'acceptResult': result = await repository.acceptResult(args.taskId, args.note, actor, expectedRevision); break;
          case 'requestChanges': result = await repository.requestChanges(args.taskId, args.reason, actor, expectedRevision); break;
          case 'cancelTask': result = await repository.cancelTask(args.taskId, args.reason, actor, expectedRevision); break;
          case 'previewImport': result = repository.previewImport(args.raw); break;
          case 'importJSON': result = await repository.importJSON(args.raw, actor, expectedRevision); break;
          case 'enqueueThreadTask': result = await repository.enqueueThreadTask(args.taskId, args.threadId); break;
          case 'buildHandoffPrompt': {            const task = repository.getTask(args.taskId);
            const document = await materializeTaskDocument(task, taskDocumentRoot);
            result = { ...buildNativeThreadHandoff({ task, taskFilePath: document.filePath, resultFilePath: document.resultFilePath }), taskFilePath: document.filePath, resultFilePath: document.resultFilePath, taskDocumentSha256: document.sha256 };
            break;
          }
          default: return apiJson(404, { error: { code: 'COMMAND_NOT_FOUND', message: 'Unknown collaboration command' } });
        }
        const snapshot = repository.getSnapshot();
        return apiJson(200, { snapshot, result: result?.result ?? result });
      }
      if (request.method === 'POST' && url.pathname === '/api/thread-binding') {
        const body = await readBody(request);
        if (body.confirmation !== 'CONFIRM_EXISTING_THREAD') return apiJson(400, { error: { code: 'THREAD_CONFIRMATION_REQUIRED', message: '需要明确确认已有 Thread ID' } });
        const changed = await repository.bindExistingThread(body.taskId, body.threadId, body.profileLabel, { role: 'primary', name: '本机协作看板' }, body.expectedRevision);
        return apiJson(200, { snapshot: repository.getSnapshot(), result: changed });
      }
      if (request.method === 'GET' && url.pathname === '/api/manual/status') {
        const status = await manualRelayStatus(repository, {
          threadId: url.searchParams.get('threadId') || null,
          includeSettled: url.searchParams.get('includeSettled') === '1'
        }, repoRoot, { includePreview: url.searchParams.get('includePreview') === '1' });
        return apiJson(200, { ...status, apiVersion: 1 });
      }
      if (request.method === 'POST' && url.pathname === '/api/manual/handoff') {
        if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') return apiJson(415, { error: { code: 'JSON_REQUIRED', message: 'Content-Type must be application/json' } });
        const body = await readBody(request);
        const result = await prepareManualHandoff(repository, {
          taskId: body.taskId,
          threadId: body.threadId,
          workerLabel: body.workerLabel,
          confirmation: body.confirmation,
          observedState: body.observedState || 'idle',
          observedAt: body.observedAt || new Date().toISOString(),
          idempotencyKey: body.idempotencyKey
        }, repoRoot, repoRoot);
        return apiJson(200, { snapshot: repository.getSnapshot(), result });
      }
      if (request.method === 'POST' && url.pathname === '/api/manual/result') {
        if (request.headers['content-type']?.split(';')[0].trim() !== 'application/json') return apiJson(415, { error: { code: 'JSON_REQUIRED', message: 'Content-Type must be application/json' } });
        const body = await readBody(request);
        const result = await submitManualResult(repository, {
          taskId: body.taskId,
          dispatchId: body.dispatchId,
          threadId: body.threadId,
          workerLabel: body.workerLabel,
          confirmation: body.confirmation,
          replyText: body.replyText
        }, repoRoot);
        return apiJson(200, { snapshot: repository.getSnapshot(), result });
      }
      return apiJson(404, { error: { code: 'NOT_FOUND', message: 'Not found' } });
    } catch (error) {
      const normalized = buildError(error);
      return apiJson(error.status || 500, { error: normalized });
    }
  }

  const server = createServer((request, response) => { void handle(request, response).catch(error => json(response, 500, { error: buildError(error) })); });
  await new Promise((resolveListen, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => { server.removeListener('error', reject); listeningPort = server.address().port; resolveListen(); });
  });
  return Object.freeze({ server, origin: `http://${host.includes(':') ? `[${host}]` : host}:${listeningPort}`, close: () => new Promise(resolveClose => server.close(resolveClose)) });
}

export async function resolveDatabasePath() {
  const configured = process.env.COLLAB_DB_PATH;
  const appData = process.env.LOCALAPPDATA || process.env.XDG_DATA_HOME || process.env.HOME;
  if (!configured && !appData) throw new Error('Set LOCALAPPDATA/XDG_DATA_HOME or COLLAB_DB_PATH');
  const path = resolve(configured || resolve(appData, 'HarnessEval', 'collaboration.sqlite'));
  await mkdir(dirname(path), { recursive: true });
  let canonicalPath = resolve(await realpath(dirname(path)), basename(path));
  try { canonicalPath = await realpath(path); }
  catch (error) { if (error.code !== 'ENOENT') throw error; }
  if (configured && (containsRepositoryPath(path) || containsRepositoryPath(canonicalPath)) && process.env.COLLAB_ALLOW_REPO_DB !== '1') throw new Error('COLLAB_DB_PATH must be outside the repository to protect evaluation data');
  return path;
}

export async function startLocalService(options = {}) {
  const databasePath = options.databasePath || await resolveDatabasePath();
  const repository = options.repository || openCollaborationRepository(databasePath);
  await repository.recoverStaleDispatches();
  const http = await createCollaborationHttpService({ repository, port: options.port ?? Number(process.env.COLLAB_PORT || 8787), host: options.host || '127.0.0.1', appServerVersion: options.appServerVersion || 'codex-cli 0.172.0 (experimental; real thread verification pending)' });
  return { repository, http, close() { repository.close(); return http.close(); } };
}

export async function startMcpServer(options = {}) {
  const databasePath = options.databasePath || await resolveDatabasePath();
  const repository = options.repository || openCollaborationRepository(databasePath);
  await repository.recoverStaleDispatches();
  const { ExistingThreadDispatcher } = await import('./dispatcher.mjs');
  const { AppServerClient } = await import('./app-server-client.mjs');
  const dispatcher = new ExistingThreadDispatcher({
    repository,
    appServerFactory: () => new AppServerClient(),
    gates: {
      appServerVerified: process.env.COLLAB_APP_SERVER_VERIFIED === '1',
      isolationCanaryPassed: process.env.COLLAB_ISOLATION_CANARY_PASSED === '1',
      allowRealDispatch: process.env.COLLAB_ALLOW_REAL_DISPATCH === '1'
    }
  });
  const { runMcpStdio } = await import('./mcp-server.mjs');
  await runMcpStdio({ repository, dispatcher, taskDocumentRoot: repoRoot });
  repository.close();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (process.argv.includes('--mcp')) {
    await startMcpServer();
  } else {
    const service = await startLocalService();
    console.log(`Harness collaboration service ready: ${service.http.origin}/collaboration.html`);
    console.log('SQLite is stored in the current user data directory; MCP mode: node local-service.mjs --mcp');
    const shutdown = async () => { await service.close(); process.exit(0); };
    process.once('SIGINT', shutdown);
    process.once('SIGTERM', shutdown);
  }
}
