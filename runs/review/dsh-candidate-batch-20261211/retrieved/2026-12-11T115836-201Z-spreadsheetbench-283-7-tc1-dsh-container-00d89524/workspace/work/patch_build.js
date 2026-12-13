const fs = require('fs');
const { readZip, writeZip } = require('./ziptool');

const entries = readZip('inputs/283-7_1_input.xlsx');
const byName = new Map(entries.map(e => [e.name, e]));
const sheet1 = byName.get('xl/worksheets/sheet1.xml').data.toString('utf8');
const sheet2 = byName.get('xl/worksheets/sheet2.xml').data.toString('utf8');
const sstXml = byName.get('xl/sharedStrings.xml').data.toString('utf8');

const shared = [];
const siRe = /<si>([\s\S]*?)<\/si>/g; let m;
while ((m = siRe.exec(sstXml))) shared.push([...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]).join(''));
const sIndex = new Map(shared.map((s, i) => [s, i]));

function parseSheet(xml) {
  const rows = {};
  const rowRe = /<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g; let r;
  while ((r = rowRe.exec(xml))) {
    const rn = Number(r[1]); const cells = {};
    const cellRe = /<c\b([^>]*)>([\s\S]*?)<\/c>|<c\b([^>]*)\/>/g; let c;
    while ((c = cellRe.exec(r[2]))) {
      const attrs = c[1] || c[3] || '';
      const col = (attrs.match(/\br="([A-Z]+)\d+"/) || [])[1];
      if (!col) continue;
      const inner = c[2] || '';
      const t = (attrs.match(/\bt="([^"]+)"/) || [])[1];
      const v = inner.match(/<v>([\s\S]*?)<\/v>/);
      cells[col] = t === 's' ? shared[Number(v[1])] : (v ? Number(v[1]) : undefined);
    }
    rows[rn] = cells;
  }
  return rows;
}

const data = parseSheet(sheet1);
const cols = ['B','C','D','E','F','G','H'];
const records = [];
for (let r = 3; r <= 10; r++) {
  const branch = data[r]['A'];
  for (const col of cols) records.push({ branch, prds: data[2][col], amount: data[r][col] });
}
if (records.length !== 56) throw new Error('Expected 56');

const rowXml = [];
for (let i = 0; i < records.length; i++) {
  const r = records[i], rowNum = 3 + i;
  const si = sIndex.get(r.branch), pi = sIndex.get(r.prds);
  if (si === undefined || pi === undefined) throw new Error('Missing shared string');
  rowXml.push(`<row r="${rowNum}" spans="1:3" x14ac:dyDescent="0.25">` +
    `<c r="A${rowNum}" t="s"><v>${si}</v></c>` +
    `<c r="B${rowNum}" t="s"><v>${pi}</v></c>` +
    `<c r="C${rowNum}"><v>${Number(r.amount).toFixed(2)}</v></c></row>`);
}

// Preserve original row 1 and row 2 exactly
function getRow(xml, num) {
  const re = new RegExp(`<row\\b[^>]*\\br="${num}"[^>]*>[\\s\\S]*?<\\/row>`);
  const found = xml.match(re);
  if (!found) throw new Error('row ' + num + ' not found');
  return found[0];
}
const row1 = getRow(sheet2, 1);
const row2 = getRow(sheet2, 2);

const newSheetData = '<sheetData>' + row1 + row2 + rowXml.join('') + '</sheetData>';
const newSheet2 = sheet2.replace(/<sheetData>[\s\S]*?<\/sheetData>/, newSheetData);
if (newSheet2 === sheet2) throw new Error('replacement failed');
byName.get('xl/worksheets/sheet2.xml').data = Buffer.from(newSheet2, 'utf8');

fs.mkdirSync('outputs', { recursive: true });
writeZip('outputs/283-7_1_output.xlsx', entries);
console.log('written, rows 1-2 preserved');
