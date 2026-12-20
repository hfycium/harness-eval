import path from 'node:path';
import { pathToFileURL } from 'node:url';

const modulePath = process.argv[2];
if (!modulePath) throw new Error('loader module path required');
const loader = await import(pathToFileURL(path.resolve(modulePath)).href);
const loaded = await loader.loadChatAnywhereCredentialForRun([
  'run', '--harness', 'codex', '--config', 'automation开发/configs/codex-chatanywhere.example.json'
]);
const result = { loaded: loaded.loaded === true, source: loaded.source ?? null };
loader.clearLoadedChatAnywhereCredential(loaded);
result.secret_cleared_from_process = !process.env.CHATANYWHERE_API_KEY;
console.log(JSON.stringify(result));
if (!result.loaded || !result.secret_cleared_from_process) process.exitCode = 1;
