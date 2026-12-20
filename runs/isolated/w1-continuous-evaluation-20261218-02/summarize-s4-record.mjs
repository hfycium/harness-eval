import {readFile} from 'node:fs/promises';
const r=JSON.parse(await readFile(process.argv[2],'utf8'));
console.log(JSON.stringify({run_id:r.run_id,verdict:r.verdict,execution:r.execution,model_condition:r.model_condition,adapter:r.adapter,verification:r.verification,usage:r.usage||null},null,2));
