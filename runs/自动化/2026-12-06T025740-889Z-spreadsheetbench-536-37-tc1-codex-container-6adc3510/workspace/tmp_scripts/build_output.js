const fs = require('fs');
const zlib = require('zlib');

const input = '/workspace/inputs/1_536-37_input.xlsx';
const output = '/workspace/outputs/536-37_1_output.xlsx';
const buf = fs.readFileSync(input);

function u16(off) { return buf.readUInt16LE(off); }
function u32(off) { return buf.readUInt32LE(off); }
function findEOCD() {
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) {
    if (u32(i) === 0x06054b50) return i;
  }
  throw new Error('ZIP EOCD not found');
}
const eocd = findEOCD();
const count = u16(eocd + 10);
let p = u32(eocd + 16);
const entries = [];
for (let i = 0; i < count; i++) {
  if (u32(p) !== 0x02014b50) throw new Error('Invalid central directory at ' + p);
  const versionMadeBy = u16(p + 4);
  const flags = u16(p + 8);
  const method = u16(p + 10);
  const time = u16(p + 12);
  const date = u16(p + 14);
  const crc = u32(p + 16);
  const compressedSize = u32(p + 20);
  const uncompressedSize = u32(p + 24);
  const nameLen = u16(p + 28);
  const extraLen = u16(p + 30);
  const commentLen = u16(p + 32);
  const disk = u16(p + 34);
  const internalAttrs = u16(p + 36);
  const externalAttrs = u32(p + 38);
  const localOffset = u32(p + 42);
  const name = buf.subarray(p + 46, p + 46 + nameLen).toString('utf8');
  entries.push({ versionMadeBy, flags, method, time, date, crc, compressedSize, uncompressedSize,
    internalAttrs, externalAttrs, localOffset, name });
  p += 46 + nameLen + extraLen + commentLen;
}

function readEntry(entry) {
  const off = entry.localOffset;
  if (u32(off) !== 0x04034b50) throw new Error('Invalid local header for ' + entry.name);
  const localFlags = u16(off + 6);
  const localMethod = u16(off + 8);
  const nameLen = u16(off + 26);
  const extraLen = u16(off + 28);
  const dataStart = off + 30 + nameLen + extraLen;
  const compressed = buf.subarray(dataStart, dataStart + entry.compressedSize);
  if (entry.method === 0) return Buffer.from(compressed);
  if (entry.method === 8) return zlib.inflateRawSync(compressed);
  throw new Error('Unsupported compression method ' + entry.method + ' for ' + entry.name);
}

function writeZip(fileEntries) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  for (const entry of fileEntries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const data = entry.data;
    const compressed = entry.method === 0 ? data : zlib.deflateRawSync(data, { level: 9 });
    const crc = zlib.crc32(data) >>> 0;
    const lh = Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50, 0);
    lh.writeUInt16LE(20, 4);
    lh.writeUInt16LE(entry.flags & ~0x0008, 6);
    lh.writeUInt16LE(entry.method, 8);
    lh.writeUInt16LE(entry.time, 10);
    lh.writeUInt16LE(entry.date, 12);
    lh.writeUInt32LE(crc, 14);
    lh.writeUInt32LE(compressed.length, 18);
    lh.writeUInt32LE(data.length, 22);
    lh.writeUInt16LE(nameBuf.length, 26);
    lh.writeUInt16LE(0, 28);
    localParts.push(lh, nameBuf, compressed);

    const ch = Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50, 0);
    ch.writeUInt16LE(entry.versionMadeBy, 4);
    ch.writeUInt16LE(20, 6);
    ch.writeUInt16LE(entry.flags & ~0x0008, 8);
    ch.writeUInt16LE(entry.method, 10);
    ch.writeUInt16LE(entry.time, 12);
    ch.writeUInt16LE(entry.date, 14);
    ch.writeUInt32LE(crc, 16);
    ch.writeUInt32LE(compressed.length, 20);
    ch.writeUInt32LE(data.length, 24);
    ch.writeUInt16LE(nameBuf.length, 28);
    ch.writeUInt16LE(0, 30);
    ch.writeUInt16LE(0, 32);
    ch.writeUInt16LE(0, 34);
    ch.writeUInt16LE(entry.internalAttrs, 36);
    ch.writeUInt32LE(entry.externalAttrs, 38);
    ch.writeUInt32LE(offset, 42);
    centralParts.push(ch, nameBuf);
    offset += lh.length + nameBuf.length + compressed.length;
  }
  const central = Buffer.concat(centralParts);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(fileEntries.length, 8);
  end.writeUInt16LE(fileEntries.length, 10);
  end.writeUInt32LE(central.length, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, central, end]);
}

const sheetEntry = entries.find(e => e.name === 'xl/worksheets/sheet1.xml');
let sheetXml = readEntry(sheetEntry).toString('utf8');

function decodeXml(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
function escapeXml(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

const rows = {};
for (const rm of sheetXml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)) {
  const r = Number((/r="(\d+)"/.exec(rm[1]) || [])[1]);
  const cells = {};
  for (const cm of rm[2].matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>/g)) {
    const ref = (/r="([^"]+)"/.exec(cm[1]) || [])[1];
    const col = (/^[A-Z]+/.exec(ref) || [])[0];
    const style = (/s="([^"]+)"/.exec(cm[1]) || [])[1] || '0';
    let value = '';
    const is = /<is>([\s\S]*?)<\/is>/.exec(cm[2]);
    if (is) {
      value = [...is[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x => decodeXml(x[1])).join('');
    } else {
      const vm = /<v>([\s\S]*?)<\/v>/.exec(cm[2]);
      if (vm) value = decodeXml(vm[1]);
    }
    cells[col] = { style, value };
  }
  rows[r] = { attrs: rm[1], cells };
}

const headerCells = rows[4].cells;
const headers = [];
for (let c = 1; c <= 28; c++) {
  const col = colName(c);
  headers.push({ col, index: c, name: (headerCells[col] || {}).value || '' });
}
const noListing = headers.find(h => h.name.trim().toUpperCase() === 'NO LISTING');
if (!noListing) throw new Error('NO Listing header not found');

function colName(n) {
  let s = '';
  while (n > 0) {
    const m = (n - 1) % 26;
    s = String.fromCharCode(65 + m) + s;
    n = Math.floor((n - 1) / 26);
  }
  return s;
}

const headerLookup = new Map();
for (const h of headers) {
  if (h === noListing || !h.name.trim()) continue;
  const key = h.name.trim().toUpperCase();
  if (!headerLookup.has(key)) headerLookup.set(key, h);
}

function cellXml(ref, style, value) {
  if (!value) return `<c r="${ref}" s="${style}" t="n" />`;
  return `<c r="${ref}" s="${style}" t="inlineStr"><is><t>${escapeXml(value)}</t></is></c>`;
}

const outputRows = [];
for (let r = 5; r <= 21; r++) {
  const aCell = rows[r] && rows[r].cells.A;
  if (!aCell) throw new Error('Missing A' + r);
  const source = aCell.value;
  const target = new Map();
  const unmatched = [];
  for (const raw of source.split(',')) {
    const item = raw.trim();
    if (!item) continue;
    const h = headerLookup.get(item.toUpperCase());
    if (h) target.set(h.col, item);
    else unmatched.push(item);
  }
  if (unmatched.length) target.set(noListing.col, unmatched.join(', '));

  let rowXml = `<row r="${r}">`;
  rowXml += cellXml('A' + r, aCell.style, source);
  for (let c = 2; c <= 28; c++) {
    const col = colName(c);
    rowXml += cellXml(col + r, '22', target.get(col) || '');
  }
  rowXml += '</row>';
  outputRows.push(rowXml);
}

const start = sheetXml.indexOf('<sheetData>');
const end = sheetXml.indexOf('</sheetData>');
if (start < 0 || end < 0) throw new Error('sheetData not found');
let beforeRows = sheetXml.slice(start + '<sheetData>'.length, end);
let newData = '';
const rowRegex = /<row\b[^>]*>[\s\S]*?<\/row>|<row\b[^>]*\/>/g;
let lastIndex = 0;
let m;
while ((m = rowRegex.exec(beforeRows)) !== null) {
  const rr = Number((/r="(\d+)"/.exec(m[0]) || [])[1]);
  if (rr >= 5 && rr <= 21) {
    newData += beforeRows.slice(lastIndex, m.index);
    if (rr === 5) newData += outputRows.join('');
    lastIndex = m.index + m[0].length;
  }
}
newData += beforeRows.slice(lastIndex);
const newSheetXml = sheetXml.slice(0, start + '<sheetData>'.length) + newData + sheetXml.slice(end);

const outEntries = entries.map(e => {
  const data = e === sheetEntry ? Buffer.from(newSheetXml, 'utf8') : readEntry(e);
  return { ...e, data, method: 8 };
});
fs.mkdirSync('/workspace/outputs', { recursive: true });
fs.writeFileSync(output, writeZip(outEntries));

// Report the mapping used for verification.
for (let r = 5; r <= 21; r++) {
  const source = rows[r].cells.A.value;
  const placed = [];
  for (let c = 1; c <= 28; c++) {
    const col = colName(c);
    if (c === 1) continue;
  }
  process.stdout.write(`${r}: ${source}\n`);
}
console.log('Wrote', output);
