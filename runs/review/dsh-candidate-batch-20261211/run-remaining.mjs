import {spawn} from 'node:child_process';
import {createWriteStream} from 'node:fs';
import {mkdir,writeFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const here=path.dirname(fileURLToPath(import.meta.url));
const dir=path.join(here,'launcher-logs'); await mkdir(dir,{recursive:false});
const jobs=[['269-43',2],['269-43',3],...['160-6','283-7','469-9','565-19'].flatMap(t=>[1,2,3].map(i=>[t,i]))];
let failures=[];
for(const [task,index] of jobs){
 const id=`${task}-tc${index}`; console.log(`START ${id}`);
 const log=createWriteStream(path.join(dir,`${id}.log`),{flags:'wx'});
 const exit=await new Promise(resolve=>{const child=spawn(process.execPath,[path.join(here,'launch.mjs'),task,String(index)],{stdio:['ignore','pipe','pipe'],windowsHide:true});
  child.stdout.pipe(log,{end:false});child.stderr.pipe(log,{end:false});child.on('error',()=>resolve(255));child.on('close',code=>resolve(code??255));});
 await new Promise(resolve=>log.end(resolve)); if(exit!==0)failures.push({task,index,exit});
 console.log(`END ${id} exit=${exit}`);
 await writeFile(path.join(dir,'progress.json'),JSON.stringify({completed:jobs.indexOf(jobs.find(x=>x[0]===task&&x[1]===index))+1,total:jobs.length,failures},null,2));
}
console.log(JSON.stringify({total:jobs.length,failures}));
