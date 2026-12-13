const fs = require('fs');
const { readZip, writeZip } = require('./ziptool');

const entries = readZip('inputs/283-7_1_input.xlsx');
const byName = new Map(entries.map(e => [e.name, e]));
const sheet1 = byName.get('xl/worksheets/sheet1.xml').data.toString('utf8');
const sheet2 = byName.get('xl/worksheets/sheet2.xml').data.toString('utf8');
const sstXml = byName.get('xl/sharedStrings.xml').data.toString('utf8');

// shared strings in order
const shared = [];
const siRe = /<si>([\s\S]*?)<\/si>/g;
let m;
while ((m = siRe.exec(sstXml))) {
  const texts = [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => x[1]);
  shared.push(texts.join(''));
}
const sIndex = new Map(shared.map((s, i) => [s, i]));

function unescapeXml(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

function parseSheet(xml) {
  const rows = {};
  const rowRe = /<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g;
  let r;
  while ((r = rowRe.exec(xml))) {
    const rowNum = Number(r[1]);
    const cells = {};
    const cellRe = /<c\b([^>]*)>([\s\S]*?)<\/c>|<c\b([^>]*)\/>/g;
    let c;
    while ((c = cellRe.exec(r[2]))) {
      const attrs = c[1] || c[3] || '';
      const col = (attrs.match(/\br="([A-Z]+)\d+"/) || [])[1];
      if (!col) continue;
      const inner = c[2] || '';
      const t = (attrs.match(/\bt="([^"]+)"/) || [])[1];
      const vMatch = inner.match(/<v>([\s\S]*?)<\/v>/);
      const isMatch = inner.match(/<is>([\s\S]*?)<\/is>/);
      let val;
      if (t === 's' && vMatch) val = shared[Number(vMatch[1])];
      else if (t === 'inlineStr' && isMatch) {
        val = [...isMatch[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => unescapeXml(x[1])).join('');
      } else if (t === 'str' && vMatch) val = unescapeXml(vMatch[1]);
      else if (vMatch) val = Number(vMatch[1]);
      cells[col] = val;
    }
    rows[rowNum] = cells;
  }
  return rows;
}

const data = parseSheet(sheet1);
const productCols = ['B','C','D','E','F','G','H'];
const headers = productCols.map(col => data[2][col]);
console.log('headers:', headers);

const records = [];
for (let r = 3; r <= 10; r++) {
  const branch = data[r]['A'];
  for (const col of productCols) {
    records.push({ branch, prds: data[2][col], amount: data[r][col] });
  }
}
console.log('record count:', records.length);
if (records.length !== 56) throw new Error('Expected 56 records');

function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function round2(x) {
  // Convert to fixed 2-decimal decimal representation
  return Number(x).toFixed(2);
}

const rowXml = [];
for (let i = 0; i < records.length; i++) {
  const r = records[i];
  const rowNum = 3 + i;
  const si = sIndex.get(r.branch);
  const pi = sIndex.get(r.prds);
  if (si === undefined || pi === undefined) throw new Error('Missing shared string');
  rowXml.push(
    `<row r="${rowNum}" spans="1:3" x14ac:dyDescent="0.25">` +
    `<c r="A${rowNum}" t="s"><v>${si}</v></c>` +
    `<c r="B${rowNum}" t="s"><v>${pi}</v></c>` +
    `<c r="C${rowNum}"><v>${round2(r.amount)}</v></c>` +
    `</row>`
  );
}

// Replace sheetData content entirely (keep surrounding worksheet markup untouched)
const newSheetData = '<sheetData>' + rowXml.join('') + '</sheetData>';
const newSheet2 = sheet2.replace(/<sheetData>[\s\S]*?<\/sheetData>/, newSheetData);
if (newSheet2 === sheet2) throw new Error('sheetData replacement failed');

// Ensure dimension still A1:C58
console.log('dimension:', (newSheet2.match(/<dimension ref="([^"]+)"/) || [])[1]);

byName.get('xl/worksheets/sheet2.xml').data = Buffer.from(newSheet2, 'utf8');
fs.mkdirSync('outputs', { recursive: true });
writeZip('outputs/283-7_1_output.xlsx', entries);
console.log('written outputs/283-7_1_output.xlsx');
