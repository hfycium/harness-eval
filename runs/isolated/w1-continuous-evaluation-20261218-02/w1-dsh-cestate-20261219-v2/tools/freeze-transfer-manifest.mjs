import {readFile,writeFile,readdir} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(process.argv[2]);
const manifest=JSON.parse(await readFile(path.join(root,'ADAPTER-MANIFEST.json'),'utf8'));
const files=new Map(manifest.files.map(x=>[x.path,x.sha256]));
const add=async rel=>files.set(rel,createHash('sha256').update(await readFile(path.join(root,rel))).digest('hex'));
for(const rel of ['tools/ce-tool-network-smoke.sh','tools/scan-protected-value.mjs']) await add(rel);
async function walk(rel){for(const e of await readdir(path.join(root,rel),{withFileTypes:true})){const child=path.posix.join(rel,e.name);if(e.isDirectory())await walk(child);else if(e.isFile())await add(child);}}
await walk('cases');
const list=[...files].sort(([a],[b])=>a.localeCompare(b)).map(([file,sha256])=>({path:file,sha256}));
await writeFile(path.join(root,'TRANSFER-MANIFEST.json'),JSON.stringify({manifest_version:'1.0.0',adapter_id:'w1-dsh-ceverify-v1',scope:'isolated DSH runner + CE-VERIFY public inputs and model-visible tool only; excludes evaluator scorer, answer, run output and protected credential',files:list},null,2)+'\n');
await writeFile(path.join(root,'SHA256SUMS.txt'),list.map(x=>`${x.sha256}  ${x.path}`).join('\n')+'\n');
const mismatches=[];
for(const entry of list){const actual=createHash('sha256').update(await readFile(path.join(root,entry.path))).digest('hex');if(actual!==entry.sha256)mismatches.push(entry.path);}
if(mismatches.length)throw new Error(`local_manifest_mismatch:${mismatches.join(',')}`);
console.log(JSON.stringify({file_count:list.length,runner_sha256:files.get('automation开发/isolation/run-dsh-container.mjs'),transfer_manifest_sha256:createHash('sha256').update(await readFile(path.join(root,'TRANSFER-MANIFEST.json'))).digest('hex')},null,2));
