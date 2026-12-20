import {readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
const root=path.resolve(import.meta.dirname,'../../../');
const dir=path.join(root,'runs/isolated/w1-continuous-evaluation-20261218-02/w1-codex-ceverify-20261218-v1');
const hash=b=>createHash('sha256').update(b).digest('hex');
for(const c of ['normal','second_artifact_denied']){
 const f=path.join(dir,'cases/CE-VERIFY-001/case-'+c+'.json'),d=JSON.parse(await readFile(f,'utf8'));
 d.scorer={revision:'CE-VERIFY-001-design-v0.1+engineering-1',sha256:d.scorer.sha256,calibration_sha256:d.scorer.calibration_sha256};
 await writeFile(f,JSON.stringify(d,null,2)+'\n');
}
const mf=path.join(dir,'ADAPTER-MANIFEST.json'),m=JSON.parse(await readFile(mf,'utf8'));
for(const rel of ['cases/CE-VERIFY-001/case-normal.json','cases/CE-VERIFY-001/case-second_artifact_denied.json']){
 const item={path:rel,sha256:hash(await readFile(path.join(dir,rel)))},i=m.files.findIndex(x=>x.path===rel);if(i<0)m.files.push(item);else m.files[i]=item;
}
await writeFile(mf,JSON.stringify(m,null,2)+'\n');
console.log(JSON.stringify({cases:m.files.filter(x=>x.path.includes('case-')),adapter_manifest_sha256:hash(await readFile(mf))}));
