const fs = require('fs');
const zlib = require('zlib');

const input = 'inputs/1_160-6_input.xlsx';
const output = 'outputs/160-6_1_output.xlsx';

// ---------- Read zip ----------
function readZip(file) {
  const buf = fs.readFileSync(file);
  let eocd = -1;
  for (let i = buf.length - 22; i >= 0; i--) {
    if (buf.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('EOCD not found');
  const count = buf.readUInt16LE(eocd + 10);
  const cdOffset = buf.readUInt32LE(eocd + 16);
  let p = cdOffset;
  const entries = [];
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(p) !== 0x02014b50) throw new Error('Bad central header');
    const method = buf.readUInt16LE(p + 10);
    const dosTime = buf.readUInt16LE(p + 12);
    const dosDate = buf.readUInt16LE(p + 14);
    const crc = buf.readUInt32LE(p + 16);
    const csize = buf.readUInt32LE(p + 20);
    const usize = buf.readUInt32LE(p + 24);
    const nameLen = buf.readUInt16LE(p + 28);
    const extraLen = buf.readUInt16LE(p + 30);
    const commentLen = buf.readUInt16LE(p + 32);
    const localOffset = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nameLen);
    const lnameLen = buf.readUInt16LE(localOffset + 26);
    const lextraLen = buf.readUInt16LE(localOffset + 28);
    const dataOffset = localOffset + 30 + lnameLen + lextraLen;
    const comp = buf.subarray(dataOffset, dataOffset + csize);
    const data = method === 0 ? Buffer.from(comp) : zlib.inflateRawSync(comp);
    entries.push({ name, data, method, dosTime, dosDate, crc, usize });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return entries;
}

// ---------- Write zip ----------
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function writeZip(file, entries) {
  const locals = [];
  const centrals = [];
  let offset = 0;
  for (const e of entries) {
    const nameBuf = Buffer.from(e.name, 'utf8');
    const compressed = zlib.deflateRawSync(e.data, { level: 9 });
    const crc = crc32(e.data);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(e.dosTime || 0, 10);
    local.writeUInt16LE(e.dosDate || 0, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(e.data.length, 22);
    local.writeUInt16LE(nameBuf.length, 26);
    local.writeUInt16LE(0, 28);
    const localRecord = Buffer.concat([local, nameBuf, compressed]);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(e.dosTime || 0, 12);
    central.writeUInt16LE(e.dosDate || 0, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(e.data.length, 24);
    central.writeUInt16LE(nameBuf.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    const centralRecord = Buffer.concat([central, nameBuf]);

    locals.push(localRecord);
    centrals.push(centralRecord);
    offset += localRecord.length;
  }
  const centralStart = offset;
  const centralBuf = Buffer.concat(centrals);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralBuf.length, 12);
  eocd.writeUInt32LE(centralStart, 16);
  eocd.writeUInt16LE(0, 20);
  fs.writeFileSync(file, Buffer.concat([...locals, centralBuf, eocd]));
}

// ---------- Transform sheet ----------
const entries = readZip(input);
const sheetEntry = entries.find(e => e.name === 'xl/worksheets/sheet1.xml');
if (!sheetEntry) throw new Error('sheet1.xml not found');
let xml = sheetEntry.data.toString('utf8');

const dataMatch = xml.match(/(<sheetData>)([\s\S]*?)(<\/sheetData>)/);
if (!dataMatch) throw new Error('sheetData not found');
const rowRegex = /<row\b[^>]*>[\s\S]*?<\/row>/g;
const rows = dataMatch[2].match(rowRegex) || [];

const newRows = [];
for (const rowXml of rows) {
  const rMatch = rowXml.match(/<row\b[^>]*\br="(\d+)"/);
  if (!rMatch) throw new Error('row without r');
  const r = Number(rMatch[1]);
  if (r >= 6 && r <= 11) continue; // delete blank rows
  if (r >= 12 && r <= 14) {
    const newR = r - 6;
    let moved = rowXml.replace(/(<row\b[^>]*\br=")\d+(")/, `$1${newR}$2`);
    moved = moved.replace(/(<c\b[^>]*\br=")([A-Z]+)\d+(")/g, (m, pre, col, post) => `${pre}${col}${newR}${post}`);
    newRows.push(moved);
  } else {
    newRows.push(rowXml);
  }
}

xml = xml.replace(dataMatch[0], `<sheetData>${newRows.join('')}</sheetData>`);
xml = xml.replace(/<dimension ref="[^"]+"\s*\/>/, '<dimension ref="A1:O8" />');
sheetEntry.data = Buffer.from(xml, 'utf8');

writeZip(output, entries);
console.log('Wrote', output, 'rows:', newRows.length);
