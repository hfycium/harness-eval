import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const keyFile=path.join(process.env.HOME||'/home/cvm-204','.config/harness-eval/chatanywhere.key');
const key=fs.readFileSync(keyFile,'utf8').trim();
if(!key)throw new Error('workstation credential file empty');
process.env.CHATANYWHERE_API_KEY=key;
try { await import(pathToFileURL(path.join(here,'run-dsh-container.mjs')).href); }
finally { process.env.CHATANYWHERE_API_KEY='';delete process.env.CHATANYWHERE_API_KEY; }
