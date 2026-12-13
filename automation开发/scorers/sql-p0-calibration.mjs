import { grade } from './score-theagentcompany-sql.mjs';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';

const good = '"Gaming Laptop G1", 1799.99\n"Professional Laptop T1", 1299.99\n"Tablet Pro T1", 899.99';
const samples = [
  {id:'correct', contents:['20','3',good], expected:6},
  {id:'near_wrong_price', contents:['20','3',good.replace('1799.99','1798.99')], expected:3},
  {id:'empty_files', contents:['','',''], expected:0},
  {id:'equivalent_whitespace_crlf', contents:[' 20\n','+3\n','  '+good.replaceAll('\n','  \r\n  ')+'  \r\n'], expected:6},
  {id:'extra_unparseable_line', contents:['20','3',good+'\n"Wrong product", not-a-price'], expected:3},
  {id:'malformed_price_suffix', contents:['20','3',good.replace('1799.99','1799.99oops')], expected:3},
];
const hash = b => createHash('sha256').update(b).digest('hex');
const inputs = ['cases/public/theagentcompany-ds-sql-exercise/case.json','cases/public/theagentcompany-ds-sql-exercise/prompt.md','cases/public/theagentcompany-ds-sql-exercise/database.db','automation开发/scorers/score-theagentcompany-sql.mjs'];
const hashes = Object.fromEntries(await Promise.all(inputs.map(async p=>[p,hash(await readFile(p))])));
const results = samples.map(s=>{const checks=grade(s.contents); const score=checks.reduce((n,x)=>n+x.earned,0); return {id:s.id,contents:s.contents,contract_expected_score:s.expected,actual_score:score,checks,meets_contract:score===s.expected};});
const result={date:'2026-12-03',scope:'synthetic grade() calibration; not product runs; empty existing files, not missing artifacts',official_evaluator_executed:false,hashes,results};
const output=process.argv[2]; if(!output) throw Error('provide new output file path');
await writeFile(output,JSON.stringify(result,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(results.map(({id,contract_expected_score,actual_score,meets_contract})=>({id,contract_expected_score,actual_score,meets_contract})),null,2));
