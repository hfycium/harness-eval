const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SRC = '/tmp/wb';
const OUT = '/workspace/outputs/99-24_1_output.xlsx';

// ---------- helpers ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attrEsc = s => esc(s).replace(/"/g, '&quot;');

function cell(ref, value, opts = {}) {
  let a = ` r="${ref}"`;
  if (opts.s !== undefined) a += ` s="${opts.s}"`;
  if (opts.kind === 'str') {
    a += ' t="inlineStr"';
    return `<c${a}><is><t>${esc(value)}</t></is></c>`;
  }
  if (opts.kind === 'blank') {
    a += ' t="n"';
    return `<c${a} />`;
  }
  a += ' t="n"';
  return `<c${a}><v>${value}</v></c>`;
}

function readXml(p) { return fs.readFileSync(path.join(SRC, p), 'utf8'); }
function writeXml(p, s) {
  const abs = path.join(SRC, p);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, s, 'utf8');
}

function parseRows(xml) {
  const rows = [];
  const re = /<row\b[^>]*\br="(\d+)"[^>]*>([\s\S]*?)<\/row>/g;
  let m;
  while ((m = re.exec(xml))) {
    const cells = {};
    const body = m[2];
    const cre = /<c\b[^>]*\br="([A-Z]+)\d+"[^>]*?(?:\/>|>([\s\S]*?)<\/c>)/g;
    let cm;
    while ((cm = cre.exec(body))) {
      const col = cm[1];
      const inner = cm[2] || '';
      const t = (body.slice(cm.index, cm.index + 200).match(/<c\b[^>]*\bt="([^"]+)"/) || [])[1] || null;
      const s = (body.slice(cm.index, cm.index + 200).match(/<c\b[^>]*\bs="(\d+)"/) || [])[1];
      let v = null;
      const tm = inner.match(/<t[^>]*>([\s\S]*?)<\/t>/);
      const vm = inner.match(/<v>([\s\S]*?)<\/v>/);
      if (tm) v = tm[1];
      else if (vm && vm[1] !== '') v = vm[1];
      cells[col] = { v, t, s };
    }
    rows.push({ r: +m[1], cells });
  }
  return rows;
}

// ---------- load sheets ----------
let vendorXml = readXml('xl/worksheets/sheet1.xml');
let paidXml = readXml('xl/worksheets/sheet2.xml');
let notPaidXml = readXml('xl/worksheets/sheet3.xml');

const vendorRows = parseRows(vendorXml);
const paidRows = parseRows(paidXml);
const notPaidRows = parseRows(notPaidXml);

// ---------- build vendor records ----------
const records = [];
for (const row of vendorRows) {
  if (row.r === 1) continue;
  const a = row.cells.A;
  const d = row.cells.D;
  let id;
  if (a && a.v !== null && a.v !== undefined) id = Number(a.v);
  else id = row.r - 1;
  const isDate = !!(d && d.t === 'n' && d.v !== null && d.v !== undefined && d.v !== '');
  records.push({
    row: row.r,
    id,
    first: row.cells.B ? row.cells.B.v : '',
    last: row.cells.C ? row.cells.C.v : '',
    date: isDate ? Number(d.v) : null,
    dateStyle: d ? d.s : undefined,
    blankKind: d && d.t === 'inlineStr' ? 'space' : 'blank'
  });
}

const serialMin = 43466; // 2019-01-01
const serialMax = 45291; // 2023-12-31
const paid = records
  .filter(r => r.date !== null && r.date >= serialMin && r.date <= serialMax)
  .sort((a, b) => a.date - b.date || a.row - b.row);
const notPaid = records.filter(r => r.date === null);

console.log('paid records:', paid.length);
console.log('notPaid records:', notPaid.length, notPaid.map(r => r.id).join(','));

// ---------- assertions against existing example rows ----------
function assert(cond, msg) { if (!cond) throw new Error('ASSERT: ' + msg); }

assert(paid.length === 57, 'expected 57 paid records');
assert(notPaid.length === 11, 'expected 11 not-paid records');

for (let i = 0; i < 42; i++) {
  const existing = paidRows.find(r => r.r === i + 2);
  assert(existing, 'missing existing paid row ' + (i + 2));
  const vals = ['A', 'B', 'C', 'D'].map(k => existing.cells[k] ? existing.cells[k].v : null);
  assert(String(vals[0]) === String(paid[i].id), `paid A${i + 2} mismatch ${vals[0]} vs ${paid[i].id}`);
  assert(String(vals[1]) === String(paid[i].first), `paid B${i + 2} mismatch`);
  assert(String(vals[2]) === String(paid[i].last), `paid C${i + 2} mismatch`);
  assert(String(vals[3]) === String(paid[i].date), `paid D${i + 2} mismatch`);
}
for (let i = 0; i < 6; i++) {
  const existing = notPaidRows.find(r => r.r === i + 2);
  assert(existing, 'missing existing notpaid row ' + (i + 2));
  const vals = ['A', 'B', 'C'].map(k => existing.cells[k] ? existing.cells[k].v : null);
  assert(String(vals[0]) === String(notPaid[i].id), `np A${i + 2} mismatch`);
  assert(String(vals[1]) === String(notPaid[i].first), `np B${i + 2} mismatch`);
  assert(String(vals[2]) === String(notPaid[i].last), `np C${i + 2} mismatch`);
}

// ---------- fill Vendor cached values for ROW()-1 formulas ----------
for (let r = 33; r <= 101; r++) {
  const oldCell = `<c r="A${r}"><f>ROW()-1</f><v /></c>`;
  const newCell = `<c r="A${r}"><f>ROW()-1</f><v>${r - 1}</v></c>`;
  assert(vendorXml.includes(oldCell), 'vendor formula cell not found at A' + r);
  vendorXml = vendorXml.replace(oldCell, newCell);
}
assert(!vendorXml.includes('<f>ROW()-1</f><v />'), 'unfilled vendor formulas remain');

// ---------- fill Paid rows 44..58 ----------
function rowXml(rownum, cells) { return `<row r="${rownum}">${cells.join('')}</row>`; }

for (let i = 42; i < 57; i++) {
  const r = i + 2; // 44..58
  const rec = paid[i];
  const oldRe = new RegExp(`<row r="${r}">[\\s\\S]*?<\\/row>`);
  const old = paidXml.match(oldRe);
  assert(old, 'paid target row missing ' + r);
  const dStyle = (old[0].match(/<c r="D\d+" s="(\d+)"/) || [])[1];
  assert(dStyle, 'paid D style missing at ' + r);
  const cells = [
    cell(`A${r}`, rec.id),
    cell(`B${r}`, rec.first, { kind: 'str' }),
    cell(`C${r}`, rec.last, { kind: 'str' }),
    cell(`D${r}`, rec.date, { s: dStyle })
  ];
  paidXml = paidXml.replace(oldRe, rowXml(r, cells));
}

// ---------- fill NotPaid rows 8..12 ----------
for (let i = 6; i < 11; i++) {
  const r = i + 2; // 8..12
  const rec = notPaid[i];
  const oldRe = new RegExp(`<row r="${r}">[\\s\\S]*?<\\/row>`);
  const old = notPaidXml.match(oldRe);
  assert(old, 'notpaid target row missing ' + r);
  const dStyle = (old[0].match(/<c r="D\d+" s="(\d+)"/) || [])[1];
  assert(dStyle, 'notpaid D style missing at ' + r);
  const cells = [
    cell(`A${r}`, rec.id),
    cell(`B${r}`, rec.first, { kind: 'str' }),
    cell(`C${r}`, rec.last, { kind: 'str' })
  ];
  if (rec.blankKind === 'space') {
    cells.push(cell(`D${r}`, ' ', { s: dStyle, kind: 'str' }));
  } else {
    cells.push(cell(`D${r}`, '', { s: dStyle, kind: 'blank' }));
  }
  notPaidXml = notPaidXml.replace(oldRe, rowXml(r, cells));
}

// ---------- tidy views / validation ranges ----------
paidXml = paidXml.replace('<dimension ref="A1:D58" />', '<dimension ref="A1:D58" />');
paidXml = paidXml.replace('<sheetView topLeftCell="A42" workbookViewId="0"><selection activeCell="F49" sqref="F49" /></sheetView>',
  '<sheetView topLeftCell="A1" workbookViewId="0"><selection activeCell="A1" sqref="A1" /></sheetView>');
paidXml = paidXml.replace('sqref="D1:D43"', 'sqref="D1:D58"');

notPaidXml = notPaidXml.replace('<dimension ref="A1:D12" />', '<dimension ref="A1:D12" />');
notPaidXml = notPaidXml.replace('sqref="D1:D12"', 'sqref="D1:D12"');

// ---------- write modified parts ----------
writeXml('xl/worksheets/sheet1.xml', vendorXml);
writeXml('xl/worksheets/sheet2.xml', paidXml);
writeXml('xl/worksheets/sheet3.xml', notPaidXml);

// ---------- zip writer ----------
const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

const entries = [
  'docProps/app.xml',
  'docProps/core.xml',
  'xl/theme/theme1.xml',
  'xl/worksheets/sheet1.xml',
  'xl/worksheets/sheet2.xml',
  'xl/worksheets/sheet3.xml',
  'xl/styles.xml',
  '_rels/.rels',
  'xl/workbook.xml',
  'xl/_rels/workbook.xml.rels',
  '[Content_Types].xml'
];

const dosTime = 0x6000; // arbitrary valid 12:00:00
const dosDate = 0x52a8; // 2024-06-08 (approx)
const locals = [];
const centrals = [];
let offset = 0;

for (const name of entries) {
  const data = fs.readFileSync(path.join(SRC, name));
  const comp = zlib.deflateRawSync(data, { level: 9 });
  const crc = crc32(data);
  const nameBuf = Buffer.from(name, 'utf8');

  const lh = Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50, 0);
  lh.writeUInt16LE(20, 4);
  lh.writeUInt16LE(0, 6);
  lh.writeUInt16LE(8, 8);
  lh.writeUInt16LE(dosTime, 10);
  lh.writeUInt16LE(dosDate, 12);
  lh.writeUInt32LE(crc, 14);
  lh.writeUInt32LE(comp.length, 18);
  lh.writeUInt32LE(data.length, 22);
  lh.writeUInt16LE(nameBuf.length, 26);
  lh.writeUInt16LE(0, 28);
  locals.push(lh, nameBuf, comp);

  const ch = Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50, 0);
  ch.writeUInt16LE(20, 4);
  ch.writeUInt16LE(20, 6);
  ch.writeUInt16LE(0, 8);
  ch.writeUInt16LE(8, 10);
  ch.writeUInt16LE(dosTime, 12);
  ch.writeUInt16LE(dosDate, 14);
  ch.writeUInt32LE(crc, 16);
  ch.writeUInt32LE(comp.length, 20);
  ch.writeUInt32LE(data.length, 24);
  ch.writeUInt16LE(nameBuf.length, 28);
  ch.writeUInt16LE(0, 30);
  ch.writeUInt16LE(0, 32);
  ch.writeUInt16LE(0, 34);
  ch.writeUInt16LE(0, 36);
  ch.writeUInt32LE(0, 38);
  ch.writeUInt32LE(offset, 42);
  centrals.push(ch, nameBuf);

  offset += lh.length + nameBuf.length + comp.length;
}

const centralBuf = Buffer.concat(centrals);
const cdOffset = offset;
const eocd = Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50, 0);
eocd.writeUInt16LE(0, 4);
eocd.writeUInt16LE(0, 6);
eocd.writeUInt16LE(entries.length, 8);
eocd.writeUInt16LE(entries.length, 10);
eocd.writeUInt32LE(centralBuf.length, 12);
eocd.writeUInt32LE(cdOffset, 16);
eocd.writeUInt16LE(0, 20);

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, Buffer.concat([...locals, centralBuf, eocd]));
console.log('wrote', OUT, fs.statSync(OUT).size, 'bytes');
