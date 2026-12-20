import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const lines=(await readFile(path.join(root,'SHA256SUMS.txt'),'utf8')).trim().split(/\r?\n/);
const failures=[];
for(const line of lines){
  const m=line.match(/^([a-f0-9]{64})  (.+)$/);
  if(!m){failures.push({line,error:'parse'});continue;}
  const got=createHash('sha256').update(await readFile(path.join(root,m[2]))).digest('hex');
  if(got!==m[1])failures.push({path:m[2],expected:m[1],actual:got});
}
if(failures.length){console.error(JSON.stringify({status:'failed',failures},null,2));process.exit(1);}
console.log(JSON.stringify({status:'passed',files:lines.length},null,2));
