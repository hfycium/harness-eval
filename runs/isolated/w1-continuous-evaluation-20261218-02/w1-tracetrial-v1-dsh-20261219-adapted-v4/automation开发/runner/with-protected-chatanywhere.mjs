import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Reuse the authorized workstation-only protected credential loader. The
// credential stays in this process and is consumed by the runner's relay.
const credentialPath='/home/cvm-204/.config/harness-eval/chatanywhere.key';
let credential;
try { credential=(await readFile(credentialPath,'utf8')).trim(); }
catch { console.error(JSON.stringify({status:'blocked',reason:'credential_unavailable'})); process.exit(3); }
if(!credential){ console.error(JSON.stringify({status:'blocked',reason:'credential_empty'})); process.exit(3); }
process.env.CHATANYWHERE_API_KEY=credential;
credential=undefined;
const adapterDir=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const runnerPath=process.env.W1_DSH_RUNNER??path.join(adapterDir,'isolation','run-dsh-container.mjs');
await import(pathToFileURL(runnerPath));
