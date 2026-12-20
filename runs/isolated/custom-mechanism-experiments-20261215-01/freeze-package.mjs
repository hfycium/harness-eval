#!/usr/bin/env node
// Freeze every regular file in this experiment package except the manifest and its checksum list.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const ROOT=path.dirname(fileURLToPath(import.meta.url));
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
function walk(dir,rel=''){
  const entries=fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name));const out=[];
  for(const entry of entries){const name=path.posix.join(rel,entry.name),full=path.join(dir,entry.name);if(entry.isSymbolicLink())throw new Error(`Symlink not allowed: ${name}`);if(entry.isDirectory())out.push(...walk(full,name));else if(entry.isFile())out.push({path:name,bytes:fs.statSync(full).size,sha256:hash(fs.readFileSync(full))});else throw new Error(`Unsupported entry: ${name}`)}
  return out;
}
function category(p){if(p.startsWith('product-side/')||p.startsWith('product-support/'))return 'product-visible-source';if(p.startsWith('eval-private/'))return 'evaluation-private';if(p.startsWith('calibration/'))return 'calibration-evidence';if(p.startsWith('docs/'))return 'experiment-documents';if(p.startsWith('work-items/'))return 'lifecycle-records';return 'package-support';}
const files=walk(ROOT).filter(x=>!['manifest.json','SHA256SUMS.txt'].includes(x.path)).map(x=>({...x,category:category(x.path)}));
const manifest={manifest_version:'1.0.0',package_id:'W2-CUSTOM-MECHANISM-ENGINEERING-01',package_version:'design-v0.1+engineering-1',generated_at:new Date().toISOString(),scope:'Complete isolated experiment package; manifest excludes itself and SHA256SUMS.txt; product-visible source files are explicitly tagged and separately allowlist-staged.',file_count:files.length,files};
fs.writeFileSync(path.join(ROOT,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const all=[...files,{path:'manifest.json',bytes:fs.statSync(path.join(ROOT,'manifest.json')).size,sha256:hash(fs.readFileSync(path.join(ROOT,'manifest.json'))),category:'package-integrity'}].sort((a,b)=>a.path.localeCompare(b.path));
fs.writeFileSync(path.join(ROOT,'SHA256SUMS.txt'),all.map(x=>`${x.sha256}  ${x.path}`).join('\n')+'\n');
const actual=walk(ROOT).filter(x=>!['SHA256SUMS.txt'].includes(x.path));
if(actual.length!==all.length||actual.some((x,i)=>x.path!==all[i].path||x.sha256!==all[i].sha256))throw new Error('post-freeze inventory verification failed');
console.log(JSON.stringify({status:'passed',files:files.length,checksums:all.length,manifest_sha256:hash(fs.readFileSync(path.join(ROOT,'manifest.json'))),checksum_file_sha256:hash(fs.readFileSync(path.join(ROOT,'SHA256SUMS.txt')))},null,2));
