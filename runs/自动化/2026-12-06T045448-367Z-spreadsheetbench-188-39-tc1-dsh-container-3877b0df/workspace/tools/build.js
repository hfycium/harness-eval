const fs = require('fs');
const path = require('path');
const { readZip, writeZip } = require('./zip');

const input = path.resolve('inputs/1_188-39_input.xlsx');
const output = path.resolve('outputs/188-39_1_output.xlsx');

const entries = readZip(input);
const byName = new Map(entries.map(e => [e.name, e]));

function text(name) { return byName.get(name).data.toString('utf8'); }
function xmlEscape(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}
function unescapeXml(s) {
  return s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
          .replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}
function attr(attrs, name) {
  const m = attrs.match(new RegExp('(?:^|\\s)' + name + '="([^"]*)"'));
  return m ? m[1] : null;
}

// Shared strings
const sstXml = text('xl/sharedStrings.xml');
const shared = [];
for (const m of sstXml.matchAll(/<si>([\s\S]*?)<\/si>/g)) {
  const parts = [...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => unescapeXml(x[1]));
  shared.push(parts.join(''));
}

function parseSheet(xml) {
  const rows = [];
  for (const rm of xml.matchAll(/<row[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)) {
    const r = Number(rm[1]);
    const cells = {};
    for (const cm of rm[2].matchAll(/<c([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const attrs = cm[1];
      const body = cm[2] || '';
      const ref = attr(attrs, 'r');
      const col = ref.replace(/\d+/g, '');
      const t = attr(attrs, 't');
      const s = attr(attrs, 's');
      let v = null;
      const vm = body.match(/<v>([\s\S]*?)<\/v>/);
      if (vm) {
        v = unescapeXml(vm[1]);
        if (t === 's') v = shared[Number(v)];
        else if (t !== 'str' && v !== '' && !isNaN(Number(v))) v = Number(v);
      } else {
        const isM = body.match(/<is>([\s\S]*?)<\/is>/);
        if (isM) {
          v = [...isM[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x => unescapeXml(x[1])).join('');
        }
      }
      cells[col] = { ref, t, s, v, body };
    }
    rows.push({ r, cells });
  }
  return rows;
}

const mainRows = parseSheet(text('xl/worksheets/sheet1.xml')).filter(x => x.r >= 2);
const main = mainRows.map(row => ({
  location: row.cells.A ? String(row.cells.A.v).trim() : '',
  name: row.cells.B ? row.cells.B.v : '',
  contact: row.cells.C ? row.cells.C.v : '',
  contactIsText: row.cells.C ? row.cells.C.t === 's' : true,
  mail: row.cells.D ? row.cells.D.v : '',
  designation: row.cells.E ? String(row.cells.E.v).trim() : ''
}));

const QUALIFY = new Set(['Branch Manager', 'Branch Credit Manager']);

let sheet2 = text('xl/worksheets/sheet2.xml');
const resultRows = parseSheet(sheet2).filter(x => x.r >= 2);

for (const row of resultRows) {
  const loc = row.cells.A ? String(row.cells.A.v).trim() : '';
  const matches = main.filter(m => m.location.toLowerCase() === loc.toLowerCase() && QUALIFY.has(m.designation));
  const pick = matches.length ? matches[0] : null;

  for (const col of ['B', 'C', 'D']) {
    let value, isText, numFmt = null;
    if (!pick) {
      value = 'NA'; isText = true;
    } else if (col === 'B') {
      value = pick.name; isText = true;
    } else if (col === 'D') {
      value = pick.mail; isText = true;
    } else {
      value = pick.contact;
      // Preserve the source cell's type: text contact numbers stay text,
      // the one numeric contact stays numeric.
      isText = pick.contactIsText || typeof value === 'string';
      if (typeof value === 'string' && !pick.contactIsText) value = Number(value);
    }

    const ref = col + row.r;
    const re = new RegExp('<c r="' + ref + '"[^>]*?(?:/>|>[\\s\\S]*?</c>)');
    const old = sheet2.match(re);
    if (!old) throw new Error('cell not found ' + ref);
    const s = attr(old[0].slice(0, old[0].indexOf(old[0].includes('/>') && old[0].indexOf('/>') < old[0].indexOf('>') ? '/>' : '>')), 's');
    const style = s ? ' s="' + s + '"' : '';

    const lookup = `IFERROR(INDEX('main sheet'!${col}$2:${col}$12,MATCH(1,INDEX(('main sheet'!$A$2:$A$12=$A${row.r})*(('main sheet'!$E$2:$E$12="Branch Manager")+('main sheet'!$E$2:$E$12="Branch Credit Manager")),0),0)),"NA")`;
    const tAttr = isText ? ' t="str"' : '';
    const valText = isText ? xmlEscape(String(value)) : String(value);
    const replacement = `<c r="${ref}"${style}${tAttr}><f>${xmlEscape(lookup)}</f><v>${valText}</v></c>`;
    sheet2 = sheet2.replace(re, replacement);
  }
}

// Ask Excel to recalculate on open so formulas and cached values can never drift.
let workbook = text('xl/workbook.xml');
if (!workbook.includes('fullCalcOnLoad')) {
  workbook = workbook.replace(/<calcPr([^>]*)\/>/, '<calcPr$1 fullCalcOnLoad="1"/>');
}

const outEntries = entries.map(e => {
  if (e.name === 'xl/worksheets/sheet2.xml') return { name: e.name, data: Buffer.from(sheet2, 'utf8') };
  if (e.name === 'xl/workbook.xml') return { name: e.name, data: Buffer.from(workbook, 'utf8') };
  return e;
});

fs.mkdirSync(path.dirname(output), { recursive: true });
writeZip(output, outEntries);

console.log('Wrote', output);
console.log('Main data:');
for (const m of main) console.log(' ', m.location, '|', m.name, '|', m.contact, '|', m.mail, '|', m.designation);
console.log('Result values:');
for (const row of resultRows) {
  const loc = row.cells.A ? row.cells.A.v : '';
  const m = main.find(x => x.location.toLowerCase() === String(loc).toLowerCase() && QUALIFY.has(x.designation));
  console.log(' ', row.r, loc, '=>', m ? [m.name, m.contact, m.mail].join(' | ') : 'NA | NA | NA');
}
