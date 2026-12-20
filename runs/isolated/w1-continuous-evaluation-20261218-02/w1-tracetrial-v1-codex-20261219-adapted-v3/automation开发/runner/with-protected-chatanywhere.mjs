import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const keyPath='/home/cvm-204/.config/harness-eval/chatanywhere.key';
let key;try{key=(await readFile(keyPath,'utf8')).trim()}catch{console.error(JSON.stringify({status:'blocked',reason:'credential_unavailable'}));process.exit(3)}
if(!key){console.error(JSON.stringify({status:'blocked',reason:'credential_empty'}));process.exit(3)}
process.env.CHATANYWHERE_API_KEY=key;key=undefined;
const base=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const runner=process.env.W1_CODEX_RUNNER??path.join(base,'isolation','run-codex-container.mjs');
await import(pathToFileURL(runner));
