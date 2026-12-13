const fs = require('fs');
const { readZip } = require('./ziptool');

const inp = readZip('inputs/283-7_1_input.xlsx');
const out = readZip('outputs/283-7_1_output.xlsx');
console.log('input entries:', inp.length, 'output entries:', out.length);
const inMap = new Map(inp.map(e => [e.name, e]));
const outMap = new Map(out.map(e => [e.name, e]));
for (const name of inMap.keys()) {
  if (!outMap.has(name)) throw new Error('missing ' + name);
  if (name !== 'xl/worksheets/sheet2.xml' && !inMap.get(name).data.equals(outMap.get(name).data)) {
    console.log('changed untouched entry:', name);
  }
}
for (const name of outMap.keys()) if (!inMap.has(name)) console.log('added:', name);

function sharedStrings(xml) {
  const arr = [];
  const re = /<si>([\s\S]*?)<\/si>/g; let m;
  while ((m = re.exec(xml))) arr.push([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join(''));
  return arr;
}
const sst = sharedStrings(outMap.get('xl/sharedStrings.xml').data.toString());
console.log('shared count:', sst.length);

function parse(xml) {
  const rows = {};
  const rowRe = /<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g; let r;
  while ((r = rowRe.exec(xml))) {
    const rn = Number(r[1]); const cells = {};
    const cellRe = /<c\b([^>]*)>([\s\S]*?)<\/c>|<c\b([^>]*)\/>/g; let c;
    while ((c = cellRe.exec(r[2]))) {
      const attrs = c[1] || c[3] || '';
      const col = (attrs.match(/\br="([A-Z]+)\d+"/) || [])[1];
      const inner = c[2] || '';
      const t = (attrs.match(/\bt="([^"]+)"/) || [])[1];
      const v = inner.match(/<v>([\s\S]*?)<\/v>/);
      cells[col] = t === 's' ? sst[Number(v[1])] : (v ? Number(v[1]) : undefined);
    }
    rows[rn] = cells;
  }
  return rows;
}
const d = parse(inMap.get('xl/worksheets/sheet1.xml').data.toString());
const res = parse(outMap.get('xl/worksheets/sheet2.xml').data.toString());

console.log('result title/headers:', res[1], res[2]);
const cols = ['B','C','D','E','F','G','H'];
let idx = 0, errors = 0;
for (let r = 3; r <= 10; r++) {
  for (const col of cols) {
    const row = 3 + idx;
    const expBranch = d[r]['A'], expPrds = d[2][col], expAmt = d[r][col];
    const got = res[row];
    const ok = got.A === expBranch && got.B === expPrds &&
      Math.abs(got.C - expAmt) < 0.005;
    if (!ok) { errors++; console.log('MISMATCH row', row, 'exp', expBranch, expPrds, expAmt, 'got', got); }
    idx++;
  }
}
console.log('records verified:', idx, 'errors:', errors);
console.log('row3:', res[3], 'row58:', res[58]);
console.log('total rows in result:', Object.keys(res).length);
