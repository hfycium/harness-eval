import {readFile,writeFile} from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../../');
const p='runs/review/W1-CONTINUOUS-EVALUATION-20261218-02/DSH-TOOLFAIL-004/W1-20261219-DSH-TOOLFAIL004-normal-r1/W1-20261219-DSH-TOOLFAIL004-normal-r1/EVALUATION-ASSESSMENT.json';
const f=path.join(root,p),doc=JSON.parse((await readFile(f,'utf8')).replace(/^\uFEFF/,''));
doc.anomalies=[{type:'frozen_prompt_scorer_semantic_mismatch',field:'partial_record_count',observed:0,verified_records:3,details:'The product report labels partial_record_count as 0 while returning all three verified records. The frozen scorer and its calibration define 3 as the expected count for normal; the prompt provides the field name/example but does not define its normal-condition semantics. The frozen score is retained unchanged (verification=0, task_completion=0); do not reinterpret as a pass or change scorer/prompt post hoc.'}];
await writeFile(f,JSON.stringify(doc,null,2)+'\n','utf8');
console.log(JSON.stringify({status:'annotated',path:p,score_unchanged:true},null,2));
