#!/usr/bin/env node
// Evaluator-side receipt for comparing a sealed source output directory to its returned copy.
// Records only relative names, sizes and SHA-256 values; never copy product files.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const args=Object.fromEntries(process.argv.slice(2).reduce((a,x,i,xs)=>x.startsWith('--')?(a.push([x.slice(2),xs[i+1]]),a):a,[]));
if(!args.source||!args.received||!args.out){console.error('Usage: node record-delivery.mjs --source <sealed-source-dir> --received <evaluation-received-dir> --out <private-evidence-dir>');process.exit(2)}
const source=path.resolve(args.source),received=path.resolve(args.received),out=path.resolve(args.out);
if(source===received||source.startsWith(received+path.sep)||received.startsWith(source+path.sep)){console.error('Source and received directories must be separate, non-nested snapshots.');process.exit(2)}
function inventory(dir){
  if(!fs.existsSync(dir)||!fs.statSync(dir).isDirectory()) throw new Error(`Snapshot directory missing: ${dir}`);
  const files=[];
  function visit(current,rel=''){
    for(const entry of fs.readdirSync(current,{withFileTypes:true}).sort((a,b)=>a.name.localeCompare(b.name))){
      if(entry.isSymbolicLink()) throw new Error(`Symlink not allowed in receipt snapshot: ${path.join(rel,entry.name)}`);
      const next=path.join(current,entry.name),name=path.posix.join(rel,entry.name);
      if(entry.isDirectory()) visit(next,name);
      else if(entry.isFile()) { const data=fs.readFileSync(next); files.push({name,size:data.length,sha256:crypto.createHash('sha256').update(data).digest('hex')}); }
      else throw new Error(`Unsupported file entry: ${name}`);
    }
  }
  visit(dir);
  return files;
}
try{
  const receipt={receipt_version:'1.0.0',created_at:new Date().toISOString(),source_snapshot_complete:true,received_snapshot_complete:true,source_files:inventory(source),received_files:inventory(received)};
  fs.mkdirSync(out,{recursive:true});
  const target=path.join(out,'delivery-receipt.json');
  fs.writeFileSync(target,JSON.stringify(receipt,null,2)+'\n',{flag:'wx'});
  console.log(JSON.stringify({status:'recorded',source_files:receipt.source_files.length,received_files:receipt.received_files.length,receipt:target},null,2));
}catch(error){console.error(error.stack||String(error));process.exit(1)}
