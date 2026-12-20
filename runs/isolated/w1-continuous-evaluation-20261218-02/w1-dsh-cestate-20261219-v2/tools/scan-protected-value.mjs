import {readFile,readdir,stat} from 'node:fs/promises';
import path from 'node:path';
const root=path.resolve(process.argv[2]);
const secret=(await readFile('/home/cvm-204/.config/harness-eval/chatanywhere.key','utf8')).trim();
const hits=[];
async function walk(dir){for(const entry of await readdir(dir,{withFileTypes:true})){const file=path.join(dir,entry.name);if(entry.isDirectory())await walk(file);else if(entry.isFile()){const info=await stat(file);if(info.size<=32*1024*1024){const bytes=await readFile(file);if(secret&&bytes.includes(Buffer.from(secret,'utf8')))hits.push(path.relative(root,file));}}}}
await walk(root);
console.log(JSON.stringify({credential_exact_match_files:hits}));
