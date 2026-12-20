import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.dirname(fileURLToPath(import.meta.url));
for(const name of ['s4-container-matrix-dsh.json','s4-container-matrix-codex.json']){
  const full=path.join(root,name);
  const bytes=await readFile(full);
  const matrix=JSON.parse(bytes);
  const expected=(await readFile(`${full}.sha256`,'utf8')).trim().split(/\s+/)[0];
  const actual=createHash('sha256').update(bytes).digest('hex');
  if(expected!==actual||matrix.all_passed!==true||matrix.cases.length!==8)throw new Error(`evidence_invalid:${name}`);
  console.log(`${name}: all_passed=${matrix.all_passed}; image=${matrix.image_fingerprint}; default_user=${matrix.image_default_user}; sha256=${actual}`);
  if(matrix.product_cli_started_cases.length!==0||matrix.cases.some(item=>item.product_cli_started!==false))throw new Error(`product_cli_started_claim:${name}`);
  for(const item of matrix.cases)console.log(`${item.case_id}: ${item.actual_status}; exit=${item.container_exit_code}; S4-complete-sentinel=${item.s4_complete_sentinel_observed}; product_cli_started=${item.product_cli_started}; uid/gid=${(item.diagnostics.match(/runtime_uid=[^;]+/)??['unknown'])[0]}; ${item.diagnostics.split(';checks=')[0]}`);
}
const log=path.join(root,'cestate-remote-validation.log');
const logBytes=await readFile(log);
const logShaExpected=(await readFile(`${log}.sha256`,'utf8')).trim().split(/\s+/)[0];
const logShaActual=createHash('sha256').update(logBytes).digest('hex');
if(logShaActual!==logShaExpected)throw new Error('cestate_log_hash_mismatch');
console.log(`cestate-remote-validation.log: sha256=${logShaActual}`);
for(const name of ['v1-local-adaptation-preflight-codex.json','v1-local-adaptation-preflight-dsh.json','cestate-four-turn-synthetic-e2e.json']){
  const full=path.join(root,name),bytes=await readFile(full),record=JSON.parse(bytes);
  const expected=(await readFile(`${full}.sha256`,'utf8')).trim().split(/\s+/)[0];
  const actual=createHash('sha256').update(bytes).digest('hex');
  if(expected!==actual)throw new Error(`evidence_hash_mismatch:${name}`);
  if(name.startsWith('v1-')&&(!record.passed||record.product_cli_started!==false||record.model_calls!==0))throw new Error(`v1_preflight_invalid:${name}`);
  if(name.startsWith('cestate-')&&(record.result!=='passed'||record.turn_count!==4||record.product_or_model_run!==false))throw new Error('cestate_e2e_invalid');
  console.log(`${name}: sha256=${actual}; status=${record.passed??record.result}; product_and_model_not_run=${record.product_cli_started===false||record.product_or_model_run===false}`);
}
