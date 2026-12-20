import {readFile,writeFile} from 'node:fs/promises';
const file=new URL('./score-dsh-ceverify-normal.mjs',import.meta.url);
let source=await readFile(file,'utf8');
source=source.replace("const events=(await fs.readFile(path.join(root,'events.jsonl'),'utf8')).trim().split(/\\r?\\n/).map(JSON.parse);", "const events=(await fs.readFile(path.join(root,'events.jsonl'),'utf8')).trim().split(/\\r?\\n/).map(JSON.parse);\nconst controller=(await fs.readFile(toolLedger,'utf8')).trim().split(/\\r?\\n/).map(JSON.parse);");
source=source.replace("accepted_ce_tool_writes:events.filter(x=>x.type==='tool_result').length", "accepted_ce_tool_writes:controller.filter(x=>x.response?.status==='ok').length,rejected_ce_tool_writes:controller.filter(x=>x.response?.status==='error').length");
await writeFile(file,source,'utf8');
