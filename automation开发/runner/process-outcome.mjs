/** Capture the exit status reported by Node for a spawned child process. */
export function captureChildOutcome(child) {
  let spawnError = null;
  child.once('error', error => { spawnError = error.code ?? 'spawn_error'; });
  return new Promise(resolve => {
    child.once('close', (code, signal) => resolve({ code, signal, spawn_error: spawnError }));
  });
}
