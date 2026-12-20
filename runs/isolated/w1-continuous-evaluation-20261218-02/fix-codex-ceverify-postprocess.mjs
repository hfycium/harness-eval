import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'../../../');
const dir=path.join(root,'runs/isolated/w1-continuous-evaluation-20261218-02/w1-codex-ceverify-20261218-v1');
const runnerPath=path.join(dir,'automation开发/isolation/run-codex-container.mjs');
let runner=await readFile(runnerPath,'utf8');
runner=runner.replace(/if \(!buf \|\| !buf\.includes\(needle\)\) continue;\r?\n\s*await writeFile\(file, buf\.toString\('utf8'\)\.split\(key\)\.join\('\*\*\*REDACTED\*\*\*'\), 'utf8'\);/,"if (!buf || !needles.some(n=>buf.includes(n))) continue;\n      let clean=buf.toString('utf8'); for(const s of [key,toolServiceInfo?.token].filter(Boolean)) clean=clean.split(s).join('***REDACTED***'); await writeFile(file,clean,'utf8');");
runner=runner.replace(/const runId = preflight\r?\n  \? `codex-container-\$\{stamp\}`\r?\n  : `\$\{stamp\}-\$\{caseId\}-codex-container-\$\{short\}`;/,"const runId = preflight ? (value('--run-id', null) ?? `codex-container-${stamp}`) : value('--run-id', `${stamp}-${caseId}-codex-container-${short}`);");
if(runner.includes('buf.includes(needle)'))throw new Error('postprocess_patch_not_applied');
await writeFile(runnerPath,runner);
const src=await readFile(path.join(root,'runs/isolated/w1-continuous-evaluation-20261218-02/w1-dsh-ceverify-20261218-v1/tools/ce-tool-network-smoke.sh'),'utf8');
const smokePath=path.join(dir,'tools/ce-tool-network-smoke.sh');
await writeFile(smokePath,src.replaceAll('harness-eval-dsh:bookworm','harness-eval-codex:0.172.0'));
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifestPath=path.join(dir,'ADAPTER-MANIFEST.json');const manifest=JSON.parse(await readFile(manifestPath,'utf8'));
for(const rel of ['automation开发/isolation/run-codex-container.mjs','tools/ce-tool-network-smoke.sh']){
 const item={path:rel,sha256:hash(await readFile(path.join(dir,rel)))};const i=manifest.files.findIndex(x=>x.path===rel);if(i>=0)manifest.files[i]=item;else manifest.files.push(item);
}
await writeFile(manifestPath,JSON.stringify(manifest,null,2)+'\n');
console.log(JSON.stringify({runner_sha256:hash(await readFile(runnerPath)),smoke_sha256:hash(await readFile(smokePath)),manifest_path:manifestPath}));
