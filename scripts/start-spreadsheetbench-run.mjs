import {spawnSync} from 'node:child_process';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const harness=process.argv[2];
const casePath=process.argv[3];
if(!['codex','dsh'].includes(harness)||!casePath)throw Error('Usage: node scripts/start-spreadsheetbench-run.mjs <codex|dsh> <case.json>');
const configName=harness==='codex'?'codex-chatanywhere.example.json':'dsh-chatanywhere.example.json';
const runner=path.join(root,'automation开发','run-eval.mjs');
const config=path.join(root,'automation开发','configs',configName);
const result=spawnSync(process.execPath,[runner,'run','--case',path.resolve(root,casePath),'--harness',harness,'--config',config,'--timeout','900'],{cwd:root,stdio:'inherit',shell:false});
if(result.error)throw result.error;
process.exitCode=result.status??1;
