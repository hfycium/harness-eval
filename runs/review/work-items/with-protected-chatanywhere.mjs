import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';

// Load the existing workstation-only credential into this process's memory.
// Never print, persist, or forward the credential through argv or run metadata.
const credentialPath = '/home/cvm-204/.config/harness-eval/chatanywhere.key';
let credential;
try {
  credential = (await readFile(credentialPath, 'utf8')).trim();
} catch {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_unavailable'}));
  process.exit(3);
}
if (!credential) {
  console.error(JSON.stringify({status: 'blocked', reason: 'credential_empty'}));
  process.exit(3);
}
process.env.CHATANYWHERE_API_KEY = credential;
credential = undefined;
const runnerPath = process.env.W1_DSH_RUNNER
  ?? '/home/cvm-204/HarnessEval-Execution/workspaces/runner-versions/w1-dsh-e7-20261218-v1/automation开发/isolation/run-dsh-container.mjs';
await import(pathToFileURL(runnerPath));
