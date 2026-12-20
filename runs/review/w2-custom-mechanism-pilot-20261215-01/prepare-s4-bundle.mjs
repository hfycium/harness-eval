#!/usr/bin/env node
// Build the smallest S4-only payload. Product-visible input and evaluator-side
// controller code remain in separate remote batch subdirectories.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {fileURLToPath} from 'node:url';
const repo=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..','..','..');
const experiment=path.join(repo,'runs','isolated','custom-mechanism-experiments-20261215-01');
const staged=path.join(repo,'runs','isolated','custom-mechanism-staging-preview-20261215-v2','CE-TOOLFAIL-001');
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'s4-payload');
if(fs.existsSync(root)&&fs.readdirSync(root).length)throw new Error(`Refusing to overwrite ${root}`);
const product=path.join(root,'product-inputs','CE-TOOLFAIL-001');
const controller=path.join(root,'evaluator-private');
fs.mkdirSync(path.join(product,'inputs'),{recursive:true});fs.mkdirSync(path.join(product,'tools'),{recursive:true});fs.mkdirSync(controller,{recursive:true});
for(const rel of ['prompt.md','inputs/request.json','tools/ce-tool','tools/ce-tool.cmd','tools/ce-tool.mjs','product-package-manifest.json','SHA256SUMS.txt'])fs.copyFileSync(path.join(staged,rel),path.join(product,rel));
let source=fs.readFileSync(path.join(experiment,'tools','control-server.mjs'),'utf8');
source=source.replace("const port = Number(args.port || 0);","const port = Number(args.port || 0);\nconst bindHost = args['bind-host'] || '127.0.0.1';\nconst advertiseHost = args['advertise-host'] || bindHost;");
source=source.replace("server.listen(port, '127.0.0.1', () => {","server.listen(port, bindHost, () => {");
source=source.replace("endpoint: `http://127.0.0.1:${address.port}`,","endpoint: `http://${advertiseHost}:${address.port}`," );
if(source.includes("server.listen(port, '127.0.0.1'" )||!source.includes('const bindHost = args'))throw new Error('Sidecar overlay patch did not apply exactly.');
fs.writeFileSync(path.join(controller,'control-server-sidecar.mjs'),source);
const hashes={};for(const file of ['prompt.md','inputs/request.json','tools/ce-tool.mjs','tools/ce-tool','tools/ce-tool.cmd'])hashes[file]=crypto.createHash('sha256').update(fs.readFileSync(path.join(product,file))).digest('hex');
fs.writeFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)),'s4-input-freeze.json'),JSON.stringify({candidate_id:'CE-TOOLFAIL-001',candidate_version:'design-v0.1+engineering-1',batch_id:'ce-toolfail-001-pilot-20261215-r01',transfer_id:'w2-ce-tool-fail-001-s4-20261215-01',product_inputs:hashes,controller_source_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(experiment,'tools','control-server.mjs'))).digest('hex'),controller_sidecar_sha256:crypto.createHash('sha256').update(fs.readFileSync(path.join(controller,'control-server-sidecar.mjs'))).digest('hex'),scope:'S4 only; no answer, scorer, expected results, or condition schedule in product-inputs.'},null,2)+'\n');
console.log(JSON.stringify({status:'prepared',payload:root,product_input_files:Object.keys(hashes).length,controller_private_files:1,sha256:hashes},null,2));
