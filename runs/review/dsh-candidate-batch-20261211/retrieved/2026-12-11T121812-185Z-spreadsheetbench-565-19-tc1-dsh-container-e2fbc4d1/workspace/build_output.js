const fs = require('fs');
const { readZip, writeZip } = require('./ziputil');

const inputPath = 'inputs/1_565-19_input.xlsx';
const outputPath = 'outputs/565-19_1_output.xlsx';

const entries = readZip(inputPath);
const get = (name) => entries.find((e) => e.name === name);

const sheetEntry = get('xl/worksheets/sheet1.xml');
if (!sheetEntry) throw new Error('sheet1.xml not found');
const sheetXml = sheetEntry.data.toString('utf8');

// Parse shared strings.
const sstXml = get('xl/sharedStrings.xml').data.toString('utf8');
const sharedStrings = [];
{
  const siRe = /<si>([\s\S]*?)<\/si>/g;
  let m;
  while ((m = siRe.exec(sstXml))) {
    const parts = [];
    const tRe = /<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g;
    let tm;
    while ((tm = tRe.exec(m[1]))) parts.push(tm[1]);
    sharedStrings.push(parts.join('').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'));
  }
}

function getCellValue(cellXml) {
  const t = (cellXml.match(/\bt="([^"]*)"/) || [])[1];
  const v = (cellXml.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
  if (v === undefined) return null;
  if (t === 's') return sharedStrings[Number(v)];
  return v;
}

// Parse row/cell structure.
const rowRe = /<row\b([^>]*)>([\s\S]*?)<\/row>/g;
const rows = [];
let rm;
while ((rm = rowRe.exec(sheetXml))) {
  const attrs = rm[1];
  const inner = rm[2];
  const r = Number((attrs.match(/\br="(\d+)"/) || [])[1]);
  const cells = [];
  const cellRe = /<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g;
  let cm;
  while ((cm = cellRe.exec(inner))) {
    const cellXml = cm[0];
    const ref = (cellXml.match(/\br="([A-Z]+)\d+"/) || [])[1];
    cells.push({ ref, xml: cellXml });
  }
  rows.push({ r, attrs, inner, cells });
}

const byRow = new Map(rows.map((row) => [row.r, row]));

// Group rows by the value in column A and flag groups containing John in B.
const groupHasJohn = new Map();
for (const row of rows) {
  if (row.r === 1) continue; // header
  const a = row.cells.find((c) => c.ref === 'A');
  const b = row.cells.find((c) => c.ref === 'B');
  const aVal = a ? getCellValue(a.xml) : null;
  const bVal = b ? getCellValue(b.xml) : null;
  if (aVal === null || aVal === undefined || aVal === '') continue;
  if (bVal === 'John') groupHasJohn.set(aVal, true);
}

const matchingRows = [];
for (const row of rows) {
  if (row.r === 1) continue;
  const a = row.cells.find((c) => c.ref === 'A');
  const aVal = a ? getCellValue(a.xml) : null;
  if (aVal !== null && aVal !== undefined && groupHasJohn.get(aVal)) matchingRows.push(row);
}

// Build output row content. Columns D:E start at row 2.
const outputByRow = new Map();
matchingRows.forEach((srcRow, i) => {
  const outRow = 2 + i;
  const a = srcRow.cells.find((c) => c.ref === 'A');
  const b = srcRow.cells.find((c) => c.ref === 'B');
  if (!a || !b) throw new Error('Missing A or B in source row ' + srcRow.r);
  const d = a.xml.replace(/\br="[A-Z]+\d+"/, `r="D${outRow}"`);
  const e = b.xml.replace(/\br="[A-Z]+\d+"/, `r="E${outRow}"`);
  outputByRow.set(outRow, [d, e]);
});

const newRows = rows.map((row) => {
  // Preserve header row exactly, including D1:E1.
  if (row.r === 1) return `<row${row.attrs}>${row.inner}</row>`;
  const kept = row.cells.filter((c) => c.ref !== 'D' && c.ref !== 'E').map((c) => c.xml);
  const added = outputByRow.get(row.r) || [];
  return `<row${row.attrs}>${kept.join('')}${added.join('')}</row>`;
});

const newSheetXml = sheetXml.replace(/<sheetData>[\s\S]*?<\/sheetData>/, `<sheetData>${newRows.join('')}</sheetData>`);

if (newSheetXml === sheetXml) throw new Error('sheetData replacement failed');

// Write new archive, preserving all other parts and their compression.
sheetEntry.data = Buffer.from(newSheetXml, 'utf8');
writeZip(outputPath, entries);

console.log('Matching source rows:', matchingRows.map((r) => r.r).join(', '));
console.log('Wrote', outputPath);
