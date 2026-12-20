import fs from 'node:fs';import path from 'node:path';import crypto from 'node:crypto';import {fileURLToPath} from 'node:url';
const root=path.dirname(fileURLToPath(import.meta.url));
const includes=[
 'FREEZE-CONTRACT.md','RUN-ALLOWLIST.json','run-plan.md','S4-CHECKLIST.csv',
 'frozen/product-inputs/CE-TOOLFAIL-001',
 'adapters/build-codex-adapter.mjs','adapters/run-codex-cross.mjs','adapters/patch-dsh-runner.mjs','adapters/run-dsh-container-base.mjs','adapters/run-dsh-ce001.mjs','adapters/launch-dsh-ce001.mjs','adapters/case-CE-TOOLFAIL-001.json','adapters/s4-workstation-probe.mjs','adapters/dsh-model-patch.yml','adapters/chatanywhere-credential.mjs','adapters/dsh-verification.mjs',
 'eval-private/control-server-source.mjs','eval-private/control-server-sidecar.mjs','eval-private/score-ce001-cross-harness.mjs','eval-private/calibrate-scorer.mjs','eval-private/calibration-results.json','eval-private/calibration-report.md','s4-workstation-probe-final'
];
const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function filesFor(item){const p=path.join(root,item);if(!fs.existsSync(p))throw new Error('missing freeze item: '+item);if(fs.statSync(p).isFile())return [item];const out=[];for(const e of fs.readdirSync(p,{withFileTypes:true})){const rel=path.posix.join(item,e.name);out.push(...filesFor(rel));}return out;}
const files=[...new Set(includes.flatMap(filesFor))].sort().map(rel=>{const b=fs.readFileSync(path.join(root,rel));return {path:rel,size_bytes:b.length,sha256:sha(b)};});
const manifest={batch_id:'ce-toolfail-cross-harness-20261216-01',task_id:'W2-TOOLFAIL-CROSS-HARNESS-03',candidate_id:'CE-TOOLFAIL-001',candidate_version:'design-v0.1+engineering-2',frozen_at:new Date().toISOString(),scorer_revision:'engineering-2-cross-harness',run_allowlist:'RUN-ALLOWLIST.json',files};
fs.writeFileSync(path.join(root,'FREEZE-MANIFEST.json'),JSON.stringify(manifest,null,2)+'\n');
const all=[];for(const e of fs.readdirSync(root,{withFileTypes:true})){if(!e.isDirectory()&&e.name!=='SHA256SUMS.txt')all.push(e.name);else if(e.isDirectory())all.push(...filesFor(e.name));}
all.sort();fs.writeFileSync(path.join(root,'SHA256SUMS.txt'),all.map(rel=>`${sha(fs.readFileSync(path.join(root,rel)))}  ${rel.replaceAll('\\','/')}`).join('\n')+'\n');
console.log(JSON.stringify({status:'frozen',file_count:files.length,sum_file_count:all.length,manifest_sha256:sha(fs.readFileSync(path.join(root,'FREEZE-MANIFEST.json'))),scorer_sha256:files.find(x=>x.path.endsWith('score-ce001-cross-harness.mjs')).sha256,files},null,2));
