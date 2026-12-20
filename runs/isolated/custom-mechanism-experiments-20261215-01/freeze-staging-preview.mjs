#!/usr/bin/env node
// Verify product-side allowlists and write evaluator-side index/checksums for a local staging preview.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const args=Object.fromEntries(process.argv.slice(2).reduce((a,x,i,xs)=>x.startsWith('--')?(a.push([x.slice(2),xs[i+1]]),a):a,[]));
if(!args.out){console.error('Usage: node freeze-staging-preview.mjs --out <staging-preview-root>');process.exit(2)}
const root=path.resolve(args.out),hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const expected=['prompt.md','inputs/request.json','inputs/turns.json','tools/ce-tool','tools/ce-tool.cmd','tools/ce-tool.mjs','product-package-manifest.json','SHA256SUMS.txt'];
function walk(dir,rel=''){const out=[];for(const e of fs.readdirSync(dir,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){const p=path.posix.join(rel,e.name),f=path.join(dir,e.name);if(e.isSymbolicLink())throw new Error(`Symlink forbidden: ${p}`);if(e.isDirectory())out.push(...walk(f,p));else if(e.isFile())out.push(p)}return out}
const entries=fs.readdirSync(root,{withFileTypes:true}).filter(x=>x.isDirectory()).sort((a,b)=>a.name.localeCompare(b.name));
if(entries.length!==5)throw new Error(`Expected 5 isolated cases, found ${entries.length}`);
const packages=[];
for(const entry of entries){const dir=path.join(root,entry.name),files=walk(dir),relative=files;const hasTurns=entry.name.startsWith('CE-STATE-001-');const allowed=new Set(hasTurns?expected.filter(x=>x!=='inputs/request.json'):expected.filter(x=>x!=='inputs/turns.json'));
  const actual=relative.filter(x=>x!=='outputs');
  const unexpected=actual.filter(x=>!allowed.has(x));
  const missing=[...allowed].filter(x=>!actual.includes(x));
  if(unexpected.length||missing.length)throw new Error(`${entry.name}: unexpected=[${unexpected}], missing=[${missing}]`);
  for(const file of actual)if(/answer|scorer|controller|calibration|truth|condition|ledger/i.test(file))throw new Error(`${entry.name}: forbidden name ${file}`);
  const productManifest=JSON.parse(fs.readFileSync(path.join(dir,'product-package-manifest.json'),'utf8'));
  for(const item of productManifest.files){if(!fs.existsSync(path.join(dir,item.path))||hash(fs.readFileSync(path.join(dir,item.path)))!==item.sha256)throw new Error(`${entry.name}: product manifest hash mismatch ${item.path}`)}
  const sums=fs.readFileSync(path.join(dir,'SHA256SUMS.txt'),'utf8').split(/\r?\n/).filter(Boolean).map(line=>{const m=line.match(/^([a-f0-9]{64})  (.+)$/);if(!m)throw new Error(`${entry.name}: malformed SHA256SUMS line`);return {sha256:m[1],path:m[2]}});
  for(const item of sums)if(!fs.existsSync(path.join(dir,item.path))||hash(fs.readFileSync(path.join(dir,item.path)))!==item.sha256)throw new Error(`${entry.name}: checksum mismatch ${item.path}`);
  if(sums.length!==files.length-1)throw new Error(`${entry.name}: checksum count mismatch`);
  packages.push({package:entry.name,file_count:files.length,manifest_files:productManifest.files.length,product_manifest_sha256:hash(fs.readFileSync(path.join(dir,'product-package-manifest.json')))})
}
const index=`# Isolated staging preview · local review only\n\nThese are allowlist previews, not uploaded materials and not authorization to execute. Each case folder contains only its fixed prompt, synthetic task input, thin CLI client, empty output directory and per-package hashes. Evaluation truth, scorer, controller, condition configuration and private ledgers remain outside these folders. The five folders represent three CLI candidates and the two CE-STATE-001 condition variants; Mac GUI compatibility is not implied.\n\n| Case package | Files | SHA-256 manifest |\n|---|---:|---|\n${packages.map(x=>`| ${x.package} | ${x.file_count} | \`${x.product_manifest_sha256}\` |`).join('\n')}\n`;
fs.writeFileSync(path.join(root,'README.md'),index);
const manifestFiles=packages.map(p=>({path:`${p.package}/product-package-manifest.json`,sha256:p.product_manifest_sha256}));
const all=walk(root).filter(x=>!['manifest.json','SHA256SUMS.txt'].includes(x)).map(rel=>({path:rel,bytes:fs.statSync(path.join(root,rel)).size,sha256:hash(fs.readFileSync(path.join(root,rel)))}));
const manifest={manifest_version:'1.0.0',scope:'Local staging preview only; no product upload or execution.',generated_at:new Date().toISOString(),packages,files:all};
fs.writeFileSync(path.join(root,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
const sums=[...all,{path:'manifest.json',bytes:fs.statSync(path.join(root,'manifest.json')).size,sha256:hash(fs.readFileSync(path.join(root,'manifest.json')))}].sort((a,b)=>a.path.localeCompare(b.path));
fs.writeFileSync(path.join(root,'SHA256SUMS.txt'),sums.map(x=>`${x.sha256}  ${x.path}`).join('\n')+'\n');
console.log(JSON.stringify({status:'passed',packages:packages.length,files:all.length+1,sha256_file_entries:sums.length},null,2));
