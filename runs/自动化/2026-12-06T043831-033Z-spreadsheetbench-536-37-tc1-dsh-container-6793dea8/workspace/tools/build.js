const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { readZip } = require('./zipread.js');

const INPUT = 'inputs/1_536-37_input.xlsx';
const OUTPUT = 'outputs/536-37_1_output.xlsx';

// ---------- zip writing ----------
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function writeZip(entries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const e of entries) {
    const name = Buffer.from(e.name, 'utf8');
    const data = e.data;
    const comp = zlib.deflateRawSync(data, { level: 9 });
    const crc = crc32(data);
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt16LE(8, 8);
    lh.writeUInt16LE(0, 10);
    lh.writeUInt16LE(0x21, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(comp.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(name.length, 26);
    lh.writeUInt16LE(0, 28);
    localParts.push(lh, name, comp);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(20, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt16LE(8, 10);
    ch.writeUInt16LE(0, 12);
    ch.writeUInt16LE(0x21, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(comp.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(name.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(0, 36);
    ch.writeUInt32LE(0, 38);
    ch.writeUInt32LE(offset, 42);
    centralParts.push(ch, name);

    offset += 30 + name.length + comp.length;
  }
  const central = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(central.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, central, eocd]);
}

// ---------- helpers ----------
function colLetter(n) {
  let s = '';
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
function colNumber(s) {
  let n = 0;
  for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}
function unescapeXml(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>')
          .replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
                  .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}
function cellValue(body) {
  const is = /<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/.exec(body || '');
  if (is) return unescapeXml(is[1]);
  const v = /<v>([\s\S]*?)<\/v>/.exec(body || '');
  if (v) return unescapeXml(v[1]);
  return '';
}
function norm(s) { return s.trim().replace(/\s+/g, ' ').toUpperCase(); }

// ---------- read workbook ----------
const zip = readZip(INPUT);
const sheetEntry = zip.entries.find(e => e.name === 'xl/worksheets/sheet1.xml');
if (!sheetEntry) throw new Error('sheet1.xml not found');
let sheetXml = zip.extract(sheetEntry).toString('utf8');

// Parse rows into a model, retaining raw XML for untouched rows.
const rowRe = /<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;
const rows = [];
let m;
while ((m = rowRe.exec(sheetXml))) {
  const attrs = m[1];
  const inner = m[2] || '';
  const rn = Number(/\br="(\d+)"/.exec(attrs)[1]);
  const cells = [];
  const cellRe = /<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;
  let c;
  while ((c = cellRe.exec(inner))) {
    const ca = c[1];
    const ref = /\br="([A-Z]+)(\d+)"/.exec(ca);
    const sMatch = /\bs="([^"]+)"/.exec(ca);
    cells.push({
      col: colNumber(ref[1]),
      s: sMatch ? sMatch[1] : null,
      value: cellValue(c[2] || ''),
      raw: c[0]
    });
  }
  rows.push({ r: rn, attrs, inner, cells, raw: m[0], start: m.index, end: m.index + m[0].length });
}
if (!rows.length) throw new Error('no rows parsed');

const byRow = new Map(rows.map(r => [r.r, r]));
const headerRow = byRow.get(4);
if (!headerRow) throw new Error('header row 4 not found');
const headers = new Map(); // normalized heading -> column number (first occurrence)
const HEADER_START = colNumber('B');
const HEADER_END = colNumber('AB');
const NO_LIST_COL = colNumber('AB');
for (const cell of headerRow.cells) {
  if (cell.col >= HEADER_START && cell.col < NO_LIST_COL) {
    const key = norm(cell.value);
    if (key && !headers.has(key)) headers.set(key, cell.col);
  }
}

// ---------- compute and rewrite target rows ----------
const DATA_START = 5, DATA_END = 21;
const newRowXml = new Map();
for (let r = DATA_START; r <= DATA_END; r++) {
  const row = byRow.get(r);
  if (!row) continue;
  const aCell = row.cells.find(c => c.col === 1);
  const source = aCell ? aCell.value : '';
  const values = new Map();
  const noListing = [];
  for (const part of source.split(',')) {
    const item = part.trim().replace(/\s+/g, ' ');
    if (!item) continue;
    const target = headers.get(norm(item));
    if (target) values.set(target, item);
    else noListing.push(item);
  }
  if (noListing.length) values.set(NO_LIST_COL, noListing.join(', '));

  // Existing cell styles; infer a fallback from column B, then any cell.
  const styleByCol = new Map();
  for (const c of row.cells) if (c.s != null) styleByCol.set(c.col, c.s);
  const fallbackStyle = styleByCol.get(colNumber('B')) || styleByCol.values().next().value || '1';

  const cellXml = [];
  // Preserve column A exactly.
  if (aCell) cellXml.push(aCell.raw);
  for (let col = HEADER_START; col <= HEADER_END; col++) {
    const ref = colLetter(col) + r;
    const s = styleByCol.get(col) || fallbackStyle;
    const val = values.get(col) || '';
    if (val) {
      cellXml.push(`<c r="${ref}" s="${s}" t="inlineStr"><is><t>${escapeXml(val)}</t></is></c>`);
    } else {
      cellXml.push(`<c r="${ref}" s="${s}" t="n" />`);
    }
  }
  const attrs = row.attrs.replace(/\s*\/\s*$/, '');
  newRowXml.set(r, `<row${attrs}>${cellXml.join('')}</row>`);
}

// Rebuild sheet XML by replacing only target rows.
let out = '';
let last = 0;
for (const row of rows) {
  if (!newRowXml.has(row.r)) continue;
  out += sheetXml.slice(last, row.start) + newRowXml.get(row.r);
  last = row.end;
}
out += sheetXml.slice(last);

// ---------- assemble output zip ----------
const newEntries = zip.entries.map(e => ({
  name: e.name,
  data: e.name === 'xl/worksheets/sheet1.xml' ? Buffer.from(out, 'utf8') : zip.extract(e)
}));
fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, writeZip(newEntries));
console.log('Wrote', OUTPUT);
