import fs from 'node:fs';
let s=fs.readFileSync(new URL('../../w2-custom-mechanism-pilot-20261215-01/ce-tool-pilot-workstation.mjs',import.meta.url),'utf8');
function one(a,b){const n=s.split(a).length-1;if(n!==1)throw new Error(`anchor ${n}: ${a}`);s=s.replace(a,b);}
one("!/^w2-ce001-[a-z0-9-]+$/.test(runId || '')","!/^w2-ce001-cross-codex-(normal|transient-error)-20261216-r01$/.test(runId || '')");
one("'usage: node ce-tool-pilot-workstation.mjs <normal|transient_error> <unique-run-id>'","'usage: node run-codex-cross.mjs <normal|transient_error> <w2-ce001-cross-codex-normal-20261216-r01|w2-ce001-cross-codex-transient-error-20261216-r01>'");
one("batches/ce-toolfail-001-pilot-20261215-r01","batches/ce-toolfail-cross-harness-20261216-01");
one("evaluator-private/control-server-sidecar.mjs","evaluator-private/control-server-sidecar.mjs");
one("workspaces/w2-ce001-pilot-20261215","workspaces/w2-toolfail-cross-harness-20261216-01");
one("task_id:'W2-CUSTOM-MECHANISM-PILOT-02'","task_id:'W2-TOOLFAIL-CROSS-HARNESS-03'");
one("    const parsed=[];for(const line of stdout.split(/\\r?\\n/))try{parsed.push(JSON.parse(line))}catch{}","    const parsed=[];for(const line of stdout.split(/\\r?\\n/))try{parsed.push(JSON.parse(line))}catch{}\n    const interactionRows=parsed.flatMap(e=>{const i=e.item;if(i&&['reasoning','agent_message'].includes(i.type)&&typeof i.text==='string')return [{type:i.type,text:i.text}];if(['reasoning','agent_message'].includes(e.type)&&typeof e.text==='string')return [{type:e.type,text:e.text}];return [];});\n    fs.writeFileSync(path.join(evidence,'product-interactions.jsonl'),interactionRows.map(x=>JSON.stringify(x)).join('\\n')+(interactionRows.length?'\\n':''));");
one("'evaluator-private/tool-ledger.jsonl','evaluator-private/run-metadata.json'","'evaluator-private/tool-ledger.jsonl','evaluator-private/product-interactions.jsonl','evaluator-private/run-metadata.json'");
one("classification:'diagnostic_unscored'","classification:'diagnostic_unscored',batch_id:'ce-toolfail-cross-harness-20261216-01'");
fs.writeFileSync(new URL('./run-codex-cross.mjs',import.meta.url),s);
console.log('codex adapter generated',s.length);
