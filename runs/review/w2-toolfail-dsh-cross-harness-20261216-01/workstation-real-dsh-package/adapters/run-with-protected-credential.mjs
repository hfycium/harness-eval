// Workstation-only launcher for one authorized DSH run. Reads the protected
// 0600 credential file into this process; the runner removes it before Docker
// commands and forwards it only to its in-memory credential relay.
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const adapterDir=path.dirname(fileURLToPath(import.meta.url));
const keyPath='/home/cvm-204/.config/harness-eval/chatanywhere.key';
const key=readFileSync(keyPath);
process.env.CHATANYWHERE_API_KEY=key.toString('utf8').trim();
key.fill(0);
process.argv=[process.execPath,path.join(adapterDir,'run-dsh-ce001.mjs'),...process.argv.slice(2)];
await import('./run-dsh-ce001.mjs');
