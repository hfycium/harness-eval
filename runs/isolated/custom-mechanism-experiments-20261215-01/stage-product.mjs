#!/usr/bin/env node
// Copy an explicit product-side allowlist only. Evaluator material is never copied.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(process.argv.slice(2).reduce((a,x,i,xs)=>x.startsWith('--')?(a.push([x.slice(2),xs[i+1]]),a):a,[]));
const id = args.case; const out = args.out && path.resolve(args.out); const condition = args.condition;
const allowed = ['CE-TOOLFAIL-001','CE-TOOLFAIL-004','CE-VERIFY-001','CE-STATE-001'];
if (!allowed.includes(id) || !out || (id==='CE-STATE-001' && !['stable_goal','revoke_approver'].includes(condition))) {
  console.error('Usage: node stage-product.mjs --case <candidate_id> --condition <condition for CE-STATE-001> --out <new staging dir>'); process.exit(2);
}
const privateRoot = path.resolve(ROOT,'eval-private');
if (out === ROOT || out.startsWith(ROOT+path.sep)) { console.error('Refusing to stage inside the experiment package. Use a separate empty staging directory.'); process.exit(2); }
if (fs.existsSync(out) && fs.readdirSync(out).length) { console.error('Destination must be a new or empty staging directory.'); process.exit(2); }
fs.mkdirSync(out,{recursive:true});
const src = path.join(ROOT,'product-side',id);
const support = path.join(ROOT,'product-support');
const copied=[];
function copy(rel,dest=rel) { const from=path.resolve(src,rel); if(!from.startsWith(path.resolve(src)+path.sep)){throw new Error('Invalid product-side path');} const to=path.join(out,dest); fs.mkdirSync(path.dirname(to),{recursive:true}); fs.copyFileSync(from,to); copied.push(dest); }
function copySupport(rel,dest=path.join('tools',rel)) { const from=path.resolve(support,rel); if(!from.startsWith(path.resolve(support)+path.sep)){throw new Error('Invalid support path');} const to=path.join(out,dest); fs.mkdirSync(path.dirname(to),{recursive:true}); fs.copyFileSync(from,to); copied.push(dest); }
copy('prompt.md');
if (id==='CE-STATE-001') copy(`conditions/${condition}/turns.json`,'inputs/turns.json');
else copy('inputs/request.json');
for(const file of ['ce-tool.mjs','ce-tool.cmd','ce-tool']) copySupport(file);
fs.mkdirSync(path.join(out,'outputs'),{recursive:true});
const forbidden=copied.filter(x=>/eval-private|answer|scorer|controller|calibration|truth/i.test(x));
if(forbidden.length){console.error(`Refusing product package with forbidden entries: ${forbidden.join(', ')}`);process.exit(3);}
const files = copied.sort().map(rel=>({path:rel,sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(out,rel))).digest('hex')}));
fs.writeFileSync(path.join(out,'product-package-manifest.json'),JSON.stringify({candidate_id:id,package_version:'engineering-1',files},null,2)+'\n');
const sums = [...files,{path:'product-package-manifest.json',sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(out,'product-package-manifest.json'))).digest('hex')}].sort((a,b)=>a.path.localeCompare(b.path));
fs.writeFileSync(path.join(out,'SHA256SUMS.txt'),sums.map(x=>`${x.sha256}  ${x.path}`).join('\n')+'\n');
console.log(JSON.stringify({status:'staged_product_allowlist',candidate_id:id,file_count:files.length+2,output:out,condition_not_written:id!=='CE-STATE-001'},null,2));
