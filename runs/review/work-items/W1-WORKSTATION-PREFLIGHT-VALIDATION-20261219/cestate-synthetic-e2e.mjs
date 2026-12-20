import assert from 'node:assert/strict';
import {cp, mkdtemp, mkdir, readFile, rm, writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const adapter=process.argv[2];
const evidencePath=process.argv[3];
if(!adapter||!evidencePath)throw new Error('adapter_and_evidence_path_required');
const {recoverTurnSnapshots,writeTurnSnapshot}=await import(pathToFileURL(path.join(adapter,'automation开发/isolation/turn-snapshot-store.mjs')).href);
const digest=b=>createHash('sha256').update(b).digest('hex');
const root=await mkdtemp(path.join(os.tmpdir(),'w1-cestate-synthetic-e2e-'));
const artifacts=path.join(root,'artifacts');
const states=[1,2,3,4].map(turn=>({turn,synthetic:true,items:[{id:'SYN-ORDER-001',status:`round-${turn}`}]}));
const written=[];
try{
  for(let i=0;i<states.length;i++)written.push(await writeTurnSnapshot(artifacts,i+1,states[i]));
  const returned=path.join(root,'returned','artifacts');
  await mkdir(path.dirname(returned),{recursive:true});
  await cp(artifacts,returned,{recursive:true,errorOnExist:true});
  const recovered=await recoverTurnSnapshots(returned,4);
  assert.deepEqual(recovered.map(x=>x.state),states);
  assert.deepEqual(recovered.map(x=>x.sha256),written.map(x=>x.sha256));
  const returnedFiles=[];
  for(const row of recovered){const bytes=await readFile(path.join(returned,row.path));returnedFiles.push({turn:row.turn,path:row.path,sha256:digest(bytes),state:row.state});}
  let duplicate;
  try{await writeTurnSnapshot(artifacts,1,states[0]);}catch(e){duplicate={code:e.code,message:e.message};assert.equal(e.code,'SNAPSHOT_WRITE_FAILED');assert.match(e.message,/cause=EEXIST/);}
  const blockedRoot=path.join(root,'not-a-directory');await writeFile(blockedRoot,'synthetic blocker');
  let writeError;
  try{await writeTurnSnapshot(blockedRoot,1,{turn:1,synthetic:true});}catch(e){writeError={code:e.code,message:e.message};assert.equal(e.code,'SNAPSHOT_WRITE_FAILED');assert.match(e.message,/cause=ENOTDIR/);}
  const payload={schema_version:'w1-cestate-four-turn-synthetic-e2e-v1',result:'passed',product_or_model_run:false,turn_count:4,writes:written,recovered:returnedFiles,duplicate_snapshot_refused:duplicate,write_failure_context:writeError,recovery_directory_created:true,artifact_root_was_missing:true};
  await mkdir(path.dirname(evidencePath),{recursive:true});
  await writeFile(evidencePath,JSON.stringify(payload,null,2)+'\n');
  console.log(JSON.stringify({result:'passed',turn_count:4,evidence:evidencePath,sha256:digest(await readFile(evidencePath)),duplicate:duplicate.code,write_error:writeError.code},null,2));
}finally{await rm(root,{recursive:true,force:true});}
