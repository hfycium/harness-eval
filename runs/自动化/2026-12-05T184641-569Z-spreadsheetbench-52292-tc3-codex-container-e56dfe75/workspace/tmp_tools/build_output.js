const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { readZip, data } = require('./xlsx.js');

const input = 'inputs/3_52292_input.xlsx';
const output = 'outputs/52292_3_output.xlsx';
const z = readZip(input);
const entries = z.entries.map(e => ({ name: e.name, data: Buffer.from(data(z, e)) }));

function colNum(s) {
  let n = 0;
  for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64);
  return n;
}
function colName(n) {
  let s = '';
  while (n) { const r = (n - 1) % 26; s = String.fromCharCode(65 + r) + s; n = Math.floor((n - 1) / 26); }
  return s;
}

const sheetEntry = entries.find(e => e.name === 'xl/worksheets/sheet1.xml');
if (!sheetEntry) throw new Error('sheet1.xml not found');
let sheet = sheetEntry.data.toString('utf8');

// Values corresponding to C27:H32 in the left-hand table.
const source = [
  [18400, 15164, 9999, 18560, 7224, 13376],
  [19200, 16948, 13635, 13920, 5719, 13984],
  [16000, 17840, 10908, 9280, 3010, 12768],
  [15200, 11596, 13635, 9280, 7224, 13376],
  [16000, 15164, 18180, 11136, 6622, 13376],
  [16000, 8920, 14544, 21344, 3010, 12160]
];

const formula = 'C5*INDEX($C$16:$C$21,COLUMNS($K27:K27))';
const si = 7;

for (let r = 27; r <= 32; r++) {
  for (let c = 11; c <= 16; c++) {
    const coord = colName(c) + r;
    const value = source[r - 27][c - 11];
    const re = new RegExp(`<c r="${coord}"([^>]*?)(?:/>|>.*?</c>)`, 's');
    const m = sheet.match(re);
    if (!m) throw new Error('Cell not found: ' + coord);
    const attrs = m[1];
    let replacement;
    if (coord === 'K27') {
      replacement = `<c r="${coord}"${attrs}><f t="shared" ref="K27:P32" si="${si}">${formula}</f><v>${value}</v></c>`;
    } else {
      replacement = `<c r="${coord}"${attrs}><f t="shared" si="${si}"/><v>${value}</v></c>`;
    }
    sheet = sheet.replace(re, () => replacement);
  }
}
sheetEntry.data = Buffer.from(sheet, 'utf8');

// Force Excel to recalculate formulas when the workbook opens.
const wbEntry = entries.find(e => e.name === 'xl/workbook.xml');
if (!wbEntry) throw new Error('workbook.xml not found');
let wb = wbEntry.data.toString('utf8');
wb = wb.replace(/<calcPr([^>]*)\/>/, (m, attrs) => {
  if (/\bfullCalcOnLoad=/.test(attrs)) return `<calcPr${attrs.replace(/ fullCalcOnLoad="[^"]*"/, ' fullCalcOnLoad="1"')}/>`;
  return `<calcPr${attrs} fullCalcOnLoad="1"/>`;
});
wbEntry.data = Buffer.from(wb, 'utf8');

// Keep the calc chain consistent with the newly added formulas.
const chainEntry = entries.find(e => e.name === 'xl/calcChain.xml');
if (chainEntry) {
  let chain = chainEntry.data.toString('utf8');
  const additions = [];
  for (let r = 27; r <= 32; r++) {
    for (let c = 11; c <= 16; c++) additions.push(`<c r="${colName(c)}${r}" i="1"/>`);
  }
  chain = chain.replace('</calcChain>', additions.join('') + '</calcChain>');
  chainEntry.data = Buffer.from(chain, 'utf8');
}

function crc32(buf) {
  let crc = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    crc ^= buf[i];
    for (let j = 0; j < 8; j++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosDateTime(d = new Date()) {
  const year = Math.max(1980, d.getFullYear());
  const time = ((d.getHours() & 31) << 11) | ((d.getMinutes() & 63) << 5) | ((Math.floor(d.getSeconds() / 2)) & 31);
  const date = (((year - 1980) & 127) << 9) | (((d.getMonth() + 1) & 15) << 5) | (d.getDate() & 31);
  return { time, date };
}

function makeZip(files) {
  const localParts = [];
  const centralParts = [];
  let offset = 0;
  const now = new Date();
  const { time, date } = dosDateTime(now);
  for (const f of files) {
    const name = Buffer.from(f.name, 'utf8');
    const raw = f.data;
    const compressed = zlib.deflateRawSync(raw);
    const crc = crc32(raw);
    const local = Buffer.alloc(30 + name.length);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);
    local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(8, 8);
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(name.length, 26);
    local.writeUInt16LE(0, 28);
    name.copy(local, 30);
    localParts.push(local, compressed);

    const central = Buffer.alloc(46 + name.length);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);
    central.writeUInt16LE(20, 6);
    central.writeUInt16LE(0x0800, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(date, 14);
    central.writeUInt32LE(crc, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(name.length, 28);
    central.writeUInt16LE(0, 30);
    central.writeUInt16LE(0, 32);
    central.writeUInt16LE(0, 34);
    central.writeUInt16LE(0, 36);
    central.writeUInt32LE(0, 38);
    central.writeUInt32LE(offset, 42);
    name.copy(central, 46);
    centralParts.push(central);
    offset += local.length + compressed.length;
  }
  const centralSize = centralParts.reduce((n, b) => n + b.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);
  return Buffer.concat([...localParts, ...centralParts, end]);
}

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, makeZip(entries));
console.log(output);
