import fs from 'node:fs';
import {score} from './score-ce001-cross-harness.mjs';
const args=process.argv.slice(2), value=(k)=>{const i=args.indexOf(k);return i>=0?args[i+1]:null;};
const condition=value('--condition'), outputDir=value('--output'), evidenceDir=value('--evidence'), out=value('--out');
if(!condition||!outputDir||!evidenceDir||!out) throw new Error('Usage: run-score.mjs --condition <condition> --output <dir> --evidence <dir> --out <file>');
const result=score({condition,outputDir,evidenceDir});
fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
process.stdout.write(JSON.stringify(result,null,2)+'\n');
if(result.score_status==='scorer_error') process.exitCode=3;
