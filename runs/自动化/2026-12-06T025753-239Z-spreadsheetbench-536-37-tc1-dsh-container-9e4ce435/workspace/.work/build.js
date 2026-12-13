const fs = require('fs');
const path = require('path');
const { readZip, writeZip } = require('./xlsxlib');

const input = 'inputs/1_536-37_input.xlsx';
const output = 'outputs/536-37_1_output.xlsx';

const zip = readZip(input);
const sheetName = 'xl/worksheets/sheet1.xml';
let sheet = zip.files.get(sheetName).toString('utf8');

function colToNum(col) {
  let n = 0;
  for (const ch of col) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}
function numToCol(n) {
  let s = '';
  while (n > 0) {
    const r = (n - 1) % 26;
    s = String.fromCharCode(65 + r) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}
function escapeXml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Parse header row 4
const headerRowMatch = /<row\b[^>]*r="4"[^>]*>([\s\S]*?)<\/row>/.exec(sheet);
if (!headerRowMatch) throw new Error('header row 4 not found');
const headers = new Map(); // header text -> column number
const headerByCol = new Map();
for (const cm of headerRowMatch[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
  const ref = (/r="([A-Z]+)\d+"/.exec(cm[1]) || [])[1];
  if (!ref) continue;
  const t = (/<t\b[^>]*>([\s\S]*?)<\/t>/.exec(cm[2] || '') || [])[1] || '';
  headerByCol.set(colToNum(ref), t);
  if (!headers.has(t)) headers.set(t, colToNum(ref));
}
const noListingCol = headers.get('NO Listing');
if (!noListingCol) throw new Error('NO Listing header missing');
const lastCol = Math.max(...headerByCol.keys());

const rowsOut = [];
const report = [];

sheet = sheet.replace(/<row\b([^>]*)r="(\d+)"([^>]*)>([\s\S]*?)<\/row>/g, (full, pre, rowNum, post, body) => {
  const r = Number(rowNum);
  if (r < 5 || r > 21) return full;

  // Split column A items
  const aCell = /<c\b([^>]*?)r="A\d+"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/.exec(body);
  const aText = aCell ? ((/<t\b[^>]*>([\s\S]*?)<\/t>/.exec(aCell[3] || '') || [])[1] || '') : '';
  const items = aText.split(/[,，]/).map(x => x.trim()).filter(Boolean);

  const values = new Map(); // col -> value
  const noListing = [];
  for (const item of items) {
    if (headers.has(item)) values.set(headers.get(item), item);
    else noListing.push(item);
  }
  if (noListing.length) values.set(noListingCol, noListing.join(', '));

  // Index existing cells
  const existing = new Map(); // col -> {ref, s, xml}
  for (const cm of body.matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const attrs = cm[1];
    const ref = (/r="([A-Z]+)\d+"/.exec(attrs) || [])[1];
    if (!ref) continue;
    const s = (/s="(\d+)"/.exec(attrs) || [])[1];
    existing.set(colToNum(ref), { ref, s, xml: cm[0] });
  }
  const rowStyle = existing.get(2)?.s || existing.get(colToNum('A'))?.s || '22';

  // Keep A exactly as-is at the start, then rebuild B..lastCol in order.
  const parts = [];
  if (aCell) parts.push(aCell[0]);

  for (let c = 2; c <= lastCol; c++) {
    const ref = numToCol(c) + r;
    const ex = existing.get(c);
    const s = ex?.s || rowStyle;
    if (values.has(c)) {
      const val = values.get(c);
      parts.push(`<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${escapeXml(val)}</t></is></c>`);
    } else if (ex) {
      // Clear any stale value from the prior run, keeping the cell style.
      parts.push(`<c r="${ref}" s="${s}" t="n" />`);
    }
  }

  report.push({ row: r, source: aText, items, values: Object.fromEntries([...values].map(([k, v]) => [numToCol(k), v])) });
  return `<row${pre}r="${rowNum}"${post}>${parts.join('')}</row>`;
});

if (!report.length) throw new Error('no data rows transformed');

zip.files.set(sheetName, Buffer.from(sheet, 'utf8'));
fs.mkdirSync(path.dirname(output), { recursive: true });
writeZip(output, [...zip.files].map(([name, data]) => ({ name, data })));
console.log(JSON.stringify(report, null, 2));
console.log('Wrote', output);
