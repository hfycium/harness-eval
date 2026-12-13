import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { captureChildOutcome } from './process-outcome.mjs';

test('preserves a child process exit code of 23', async () => {
  const child = spawn(process.execPath, ['-e', 'process.exit(23)'], { shell: false, stdio: 'ignore' });
  assert.deepEqual(await captureChildOutcome(child), { code: 23, signal: null, spawn_error: null });
});

test('preserves a Windows CMD fixture exit code of 23', { skip: process.platform !== 'win32' }, async () => {
  const child = spawn('cmd.exe', ['/d', '/c', 'exit /b 23'], { shell: false, stdio: 'ignore' });
  assert.deepEqual(await captureChildOutcome(child), { code: 23, signal: null, spawn_error: null });
});

test('preserves exit code 23 through the Runner .cmd PowerShell launcher', { skip: process.platform !== 'win32' }, async () => {
  const fixture = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures', 'exit-23.cmd');
  const wrapper = '$adapterArgs = ConvertFrom-Json $env:ADAPTER_ARGS_JSON; & $env:ADAPTER_EXE @adapterArgs; exit $LASTEXITCODE';
  const child = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', wrapper], {
    shell: false,
    stdio: 'ignore',
    env: { ...process.env, ADAPTER_EXE: fixture, ADAPTER_ARGS_JSON: '[]' },
  });
  assert.deepEqual(await captureChildOutcome(child), { code: 23, signal: null, spawn_error: null });
});
