import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { EventEmitter } from 'node:events';
import readline from 'node:readline';

function spawnCodexAppServer() {
  if (process.platform === 'win32') {
    const comspec = process.env.ComSpec || 'cmd.exe';
    return spawn(comspec, ['/d', '/s', '/c', 'codex app-server --listen stdio://'], { stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true });
  }
  return spawn(process.env.CODEX_BIN || 'codex', ['app-server', '--listen', 'stdio://'], { stdio: ['pipe', 'pipe', 'pipe'] });
}

export class AppServerClient extends EventEmitter {
  constructor({ spawnProcess = spawnCodexAppServer, timeoutMs = 15000 } = {}) {
    super();
    this.spawnProcess = spawnProcess;
    this.timeoutMs = timeoutMs;
    this.child = null;
    this.nextId = 0;
    this.pending = new Map();
    this.closed = false;
  }

  async start() {
    if (this.child) return;
    this.child = this.spawnProcess();
    this.child.stderr?.on('data', chunk => this.emit('stderr', String(chunk)));
    this.child.on('error', error => this._failAll(error));
    this.child.on('exit', (code, signal) => {
      this.closed = true;
      this._failAll(Object.assign(new Error(`App Server exited (${code ?? signal})`), { code: 'APP_SERVER_EXITED' }));
      this.emit('exit', { code, signal });
    });
    const lines = readline.createInterface({ input: this.child.stdout });
    lines.on('line', line => this._onLine(line));
    await this.request('initialize', {
      clientInfo: { name: 'harness-collaboration-dispatcher', version: '0.1.0' },
      capabilities: {}
    });
    this.notify('initialized', {});
  }

  request(method, params = {}) {
    if (!this.child || this.closed) return Promise.reject(Object.assign(new Error('App Server is not running'), { code: 'APP_SERVER_NOT_RUNNING' }));
    const id = `collab-${++this.nextId}`;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(Object.assign(new Error(`App Server request timed out: ${method}`), { code: 'APP_SERVER_TIMEOUT', method }));
      }, this.timeoutMs);
      this.pending.set(id, { resolve, reject, timer, method });
      this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', id, method, params })}\n`, error => {
        if (error) {
          clearTimeout(timer);
          this.pending.delete(id);
          reject(Object.assign(error, { code: 'APP_SERVER_WRITE_FAILED', method }));
        }
      });
    });
  }

  notify(method, params = {}) {
    if (!this.child || this.closed) throw Object.assign(new Error('App Server is not running'), { code: 'APP_SERVER_NOT_RUNNING' });
    this.child.stdin.write(`${JSON.stringify({ jsonrpc: '2.0', method, params })}\n`);
  }

  _onLine(line) {
    let message;
    try { message = JSON.parse(line); } catch { this.emit('protocolError', { reason: 'invalid_json_line' }); return; }
    if (message.id != null) {
      const pending = this.pending.get(String(message.id));
      if (!pending) return;
      clearTimeout(pending.timer);
      this.pending.delete(String(message.id));
      if (message.error) pending.reject(Object.assign(new Error(message.error.message || 'App Server request failed'), { code: 'APP_SERVER_REMOTE_ERROR', remote: message.error, method: pending.method }));
      else pending.resolve(message.result);
      return;
    }
    if (typeof message.method === 'string') this.emit('notification', message);
  }

  _failAll(error) {
    for (const [id, pending] of this.pending) {
      clearTimeout(pending.timer);
      pending.reject(error);
      this.pending.delete(id);
    }
  }

  async close() {
    if (!this.child || this.closed) return;
    try { this.child.stdin.end(); } catch { /* child may have exited */ }
    const child = this.child;
    await Promise.race([new Promise(resolve => child.once('exit', resolve)), new Promise(resolve => setTimeout(resolve, 1500))]);
    if (!this.closed) child.kill();
    this.closed = true;
    this._failAll(Object.assign(new Error('App Server client closed'), { code: 'APP_SERVER_CLOSED' }));
  }
}

export function extractFinalAssistantText(turn) {
  if (!turn || !Array.isArray(turn.items)) return null;
  const parts = [];
  for (const item of turn.items) {
    if (item?.type === 'agentMessage' && typeof item.text === 'string') parts.push(item.text);
    else if (item?.type === 'agent_message' && typeof item.message === 'string') parts.push(item.message);
  }
  return parts.length ? parts.at(-1) : null;
}

export function createIdempotencyKey() { return randomUUID(); }
