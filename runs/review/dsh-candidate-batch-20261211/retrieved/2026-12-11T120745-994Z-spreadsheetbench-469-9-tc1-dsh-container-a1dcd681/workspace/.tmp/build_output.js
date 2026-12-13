const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const srcDir = '.tmp/xlsx';
const outFile = 'outputs/469-9_1_output.xlsx';

function readPart(rel) { return fs.readFileSync(path.join(srcDir, rel), 'utf8'); }
function writePart(rel, text) { fs.writeFileSync(path.join(srcDir, rel), text); }

const amounts = [
  4543.1900000000005,
  28723.243333333336,
  21846.396666666667,
  -6.9333333333333336,
  3535.2580000000003,
  -18867.391333333333,
  866.26666666666665,
  -11314.198,
  -54666.124666666663,
];
const headers = ['Debits', 'Credits'];
const fmt = n => String(Math.abs(n));

// Add the two header strings to the shared string table.
let sst = readPart('xl/sharedStrings.xml');
const oldCount = Number(sst.match(/<sst[^>]*\bcount="(\d+)"/)[1]);
const oldUnique = Number(sst.match(/<sst[^>]*\buniqueCount="(\d+)"/)[1]);
sst = sst.replace(/<sst([^>]*)\bcount="\d+"([^>]*)\buniqueCount="\d+"/,
  `<sst$1count="${oldCount + headers.length}"$2uniqueCount="${oldUnique + headers.length}"`);
sst = sst.replace('</sst>', headers.map(h => `<si><t>${h}</t></si>`).join('') + '</sst>');
writePart('xl/sharedStrings.xml', sst);
const firstNewString = oldUnique;

// Add H/I cells to the worksheet.
let sheet = readPart('xl/worksheets/sheet1.xml');
sheet = sheet.replace('<dimension ref="A1:G10"/>', '<dimension ref="A1:I10"/>');
sheet = sheet.replace(/<cols>([\s\S]*?)<\/cols>/,
  '<cols>$1<col min="8" max="9" width="14" customWidth="1"/></cols>');

const headerCells = [
  `<c r="H1" t="s"><v>${firstNewString}</v></c>`,
  `<c r="I1" t="s"><v>${firstNewString + 1}</v></c>`,
].join('');

for (let i = 0; i < amounts.length; i++) {
  const row = i + 2;
  const val = amounts[i];
  const cells = [];
  if (val < 0) cells.push(`<c r="H${row}"><v>${fmt(val)}</v></c>`);
  else if (val > 0) cells.push(`<c r="I${row}"><v>${fmt(val)}</v></c>`);
  const oldRowRe = new RegExp(`<row r="${row}"([^>]*)>([\\s\\S]*?)</row>`);
  sheet = sheet.replace(oldRowRe, (m, attrs, inner) => {
    let a = attrs;
    if (/\bspans="[^"]*"/.test(a)) a = a.replace(/\bspans="[^"]*"/, 'spans="1:9"');
    const addition = (row === 1 ? headerCells : '') + cells.join('');
    return `<row r="${row}"${a}>${inner}${addition}</row>`;
  });
}

// The header row's cell insertion needs doing once, after the loop (row 1 is not in amounts).
sheet = sheet.replace(/(<row r="1"[^>]*>)([\s\S]*?)(<\/row>)/, (m, open, inner, close) => {
  return open.replace(/\bspans="[^"]*"/, 'spans="1:9"') + inner + headerCells + close;
});
writePart('xl/worksheets/sheet1.xml', sheet);

// Minimal ZIP writer (deflate), preserving a conventional package order.
function crc32(buf) {
  let c, crc = 0xFFFFFFFF;
  for (let i = 0; i < buf.length; i++) {
    c = (crc ^ buf[i]) & 0xFF;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xFFFFFFFF) >>> 0;
}
const order = [
  '[Content_Types].xml',
  '_rels/.rels',
  'docProps/app.xml',
  'docProps/core.xml',
  'xl/workbook.xml',
  'xl/_rels/workbook.xml.rels',
  'xl/theme/theme1.xml',
  'xl/styles.xml',
  'xl/sharedStrings.xml',
  'xl/worksheets/sheet1.xml',
];
const localParts = [], centralParts = [];
let offset = 0;
for (const name of order) {
  const nameBuf = Buffer.from(name, 'utf8');
  const data = fs.readFileSync(path.join(srcDir, name));
  const compressed = zlib.deflateRawSync(data, { level: 9 });
  const crc = crc32(data);
  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x0800, 6);
  local.writeUInt16LE(8, 8);
  local.writeUInt16LE(0, 10);
  local.writeUInt16LE(0x21, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(compressed.length, 18);
  local.writeUInt32LE(data.length, 22);
  local.writeUInt16LE(nameBuf.length, 26);
  local.writeUInt16LE(0, 28);
  localParts.push(local, nameBuf, compressed);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0x0800, 8);
  central.writeUInt16LE(8, 10);
  central.writeUInt16LE(0, 12);
  central.writeUInt16LE(0x21, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(compressed.length, 20);
  central.writeUInt32LE(data.length, 24);
  central.writeUInt16LE(nameBuf.length, 28);
  central.writeUInt16LE(0, 30);
  central.writeUInt16LE(0, 32);
  central.writeUInt16LE(0, 34);
  central.writeUInt16LE(0, 36);
  central.writeUInt32LE(0, 38);
  central.writeUInt32LE(offset, 42);
  centralParts.push(central, nameBuf);
  offset += 30 + nameBuf.length + compressed.length;
}
const centralBuf = Buffer.concat(centralParts);
const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0);
eocd.writeUInt16LE(0, 4);
eocd.writeUInt16LE(0, 6);
eocd.writeUInt16LE(order.length, 8);
eocd.writeUInt16LE(order.length, 10);
eocd.writeUInt32LE(centralBuf.length, 12);
eocd.writeUInt32LE(offset, 16);
eocd.writeUInt16LE(0, 20);
fs.mkdirSync('outputs', { recursive: true });
fs.writeFileSync(outFile, Buffer.concat([...localParts, centralBuf, eocd]));
console.log('wrote', outFile, fs.statSync(outFile).size, 'bytes');
