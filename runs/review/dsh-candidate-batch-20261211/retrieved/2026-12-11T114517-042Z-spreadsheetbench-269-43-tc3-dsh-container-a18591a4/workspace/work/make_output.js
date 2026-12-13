const fs = require('fs');
const zlib = require('zlib');

// ---------- CRC32 ----------
const crcTable = (() => {
  const t = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c;
  }
  return t;
})();
function crc32(buf) {
  let c = -1;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}

// ---------- ZIP reader ----------
const src = fs.readFileSync('/workspace/inputs/3_269-43_input.xlsx');
let eocd = -1;
for (let i = src.length - 22; i >= 0; i--) {
  if (src.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
}
if (eocd < 0) throw new Error('EOCD not found');
const count = src.readUInt16LE(eocd + 10);
const cdOffset = src.readUInt32LE(eocd + 16);
let p = cdOffset;
const entries = [];
for (let i = 0; i < count; i++) {
  if (src.readUInt32LE(p) !== 0x02014b50) throw new Error('bad central directory at ' + p);
  const method = src.readUInt16LE(p + 10);
  const time = src.readUInt16LE(p + 12);
  const date = src.readUInt16LE(p + 14);
  const csize = src.readUInt32LE(p + 20);
  const usize = src.readUInt32LE(p + 24);
  const nlen = src.readUInt16LE(p + 28);
  const elen = src.readUInt16LE(p + 30);
  const clen = src.readUInt16LE(p + 32);
  const lho = src.readUInt32LE(p + 42);
  const name = src.toString('utf8', p + 46, p + 46 + nlen);
  if (src.readUInt32LE(lho) !== 0x04034b50) throw new Error('bad local header');
  const lnlen = src.readUInt16LE(lho + 26);
  const lelen = src.readUInt16LE(lho + 28);
  const dstart = lho + 30 + lnlen + lelen;
  const raw = src.subarray(dstart, dstart + csize);
  let data;
  if (method === 0) data = Buffer.from(raw);
  else if (method === 8) data = zlib.inflateRawSync(raw);
  else throw new Error('unsupported method ' + method);
  entries.push({ name, data, time, date });
  p += 46 + nlen + elen + clen;
}

// ---------- Modify worksheet ----------
const sheetEntry = entries.find(e => e.name === 'xl/worksheets/sheet1.xml');
if (!sheetEntry) throw new Error('sheet1.xml missing');
let xml = sheetEntry.data.toString('utf8');

const rowRe = /<row\b[^>]*>[\s\S]*?<\/row>/g;
const rows = xml.match(rowRe);
if (!rows) throw new Error('no rows found');

const deleteRows = new Set([4, 7]);
const kept = [];
for (const row of rows) {
  const m = row.match(/^<row\b[^>]*\br="(\d+)"/);
  if (!m) throw new Error('row without r attribute');
  const orig = parseInt(m[1], 10);
  if (!deleteRows.has(orig)) kept.push({ orig, row });
}

let newRowNum = 0;
const rebuilt = kept.map(({ orig, row }) => {
  newRowNum += 1;
  let out = row.replace(/^<row\b([^>]*?)\br="\d+"/, `<row$1r="${newRowNum}"`);
  // Renumber every cell reference's row part.
  out = out.replace(/<c\b([^>]*?)\br="([A-Z]+)\d+"/g, `<c$1r="$2${newRowNum}"`);
  return out;
});

// Preserve everything before the first row and after the last row.
const firstIdx = xml.indexOf(rows[0]);
const lastRow = rows[rows.length - 1];
const lastIdx = xml.indexOf(lastRow) + lastRow.length;
const pre = xml.slice(0, firstIdx);
const post = xml.slice(lastIdx);
xml = pre + rebuilt.join('') + post;

// Dimension must match the data after deletion.
const newDimension = `A1:I${newRowNum}`;
if (!/<dimension ref="A1:I7"\/>/.test(xml)) throw new Error('unexpected dimension');
xml = xml.replace(/<dimension ref="A1:I7"\/>/, `<dimension ref="${newDimension}"/>`);

// Keep the active cell inside the used range.
xml = xml.replace(/<selection activeCell="H12" sqref="H12"\/>/, '<selection activeCell="A1" sqref="A1"/>');
xml = xml.replace(/topLeftCell="B1"/, 'topLeftCell="A1"');

sheetEntry.data = Buffer.from(xml, 'utf8');

// Keep the shared-string reference count consistent with the remaining cells.
const sstEntry = entries.find(e => e.name === 'xl/sharedStrings.xml');
if (!sstEntry) throw new Error('sharedStrings.xml missing');
let sst = sstEntry.data.toString('utf8');
const usedStringCells = (xml.match(/<c\b[^>]*\bt="s"/g) || []).length;
if (!/<sst\b[^>]*\bcount="\d+"/.test(sst)) throw new Error('unexpected sst header');
sst = sst.replace(/(<sst\b[^>]*\bcount=")\d+(")/, `$1${usedStringCells}$2`);
sstEntry.data = Buffer.from(sst, 'utf8');
console.log('string cells used:', usedStringCells);

// ---------- ZIP writer ----------
function dosDateTime(d) {
  const time = ((d.getHours() & 0x1f) << 11) | ((d.getMinutes() & 0x3f) << 5) | ((Math.floor(d.getSeconds() / 2)) & 0x1f);
  const date = (((d.getFullYear() - 1980) & 0x7f) << 9) | (((d.getMonth() + 1) & 0x0f) << 5) | (d.getDate() & 0x1f);
  return { time, date };
}
const now = new Date();
const { time, date } = dosDateTime(now);

const localParts = [];
const centralParts = [];
let offset = 0;
for (const e of entries) {
  const nameBuf = Buffer.from(e.name, 'utf8');
  const comp = zlib.deflateRawSync(e.data, { level: 9 });
  const crc = crc32(e.data);

  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0);
  lh.writeUInt16LE(20, 4);
  lh.writeUInt16LE(0x0800, 6); // UTF-8
  lh.writeUInt16LE(8, 8); // deflate
  lh.writeUInt16LE(time, 10);
  lh.writeUInt16LE(date, 12);
  lh.writeUInt32LE(crc, 14);
  lh.writeUInt32LE(comp.length, 18);
  lh.writeUInt32LE(e.data.length, 22);
  lh.writeUInt16LE(nameBuf.length, 26);
  lh.writeUInt16LE(0, 28);
  localParts.push(lh, nameBuf, comp);

  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0);
  ch.writeUInt16LE(20, 4); // version made by
  ch.writeUInt16LE(20, 6); // version needed
  ch.writeUInt16LE(0x0800, 8);
  ch.writeUInt16LE(8, 10);
  ch.writeUInt16LE(time, 12);
  ch.writeUInt16LE(date, 14);
  ch.writeUInt32LE(crc, 16);
  ch.writeUInt32LE(comp.length, 20);
  ch.writeUInt32LE(e.data.length, 24);
  ch.writeUInt16LE(nameBuf.length, 28);
  ch.writeUInt16LE(0, 30);
  ch.writeUInt16LE(0, 32);
  ch.writeUInt16LE(0, 34);
  ch.writeUInt16LE(0, 36);
  ch.writeUInt32LE(0, 38);
  ch.writeUInt32LE(offset, 42);
  centralParts.push(ch, nameBuf);

  offset += lh.length + nameBuf.length + comp.length;
}
const central = Buffer.concat(centralParts);
const local = Buffer.concat(localParts);
const eocdOut = Buffer.alloc(22);
eocdOut.writeUInt32LE(0x06054b50, 0);
eocdOut.writeUInt16LE(0, 4);
eocdOut.writeUInt16LE(0, 6);
eocdOut.writeUInt16LE(entries.length, 8);
eocdOut.writeUInt16LE(entries.length, 10);
eocdOut.writeUInt32LE(central.length, 12);
eocdOut.writeUInt32LE(local.length, 16);
eocdOut.writeUInt16LE(0, 20);
const out = Buffer.concat([local, central, eocdOut]);
fs.mkdirSync('/workspace/outputs', { recursive: true });
fs.writeFileSync('/workspace/outputs/269-43_3_output.xlsx', out);
console.log('wrote output, rows:', newRowNum, 'size:', out.length);
