'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname);
const INPUT_DIR = path.join(ROOT, 'inputs');
const OUTPUT_DIR = path.join(ROOT, 'outputs');
const FINAL_DB = path.join(OUTPUT_DIR, 'financial_report.db');
const TEMP_DB = path.join(OUTPUT_DIR, '.financial_report.db.tmp');

// ---------- CSV parsing (RFC 4180-style, handles CRLF, quotes, escaped quotes) ----------
function parseCSV(text, label) {
  if (text.charCodeAt(0) === 0xfeff) text = text.slice(1);
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      if (field.length !== 0) throw new Error(`${label}: unexpected quote at offset ${i}`);
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field); field = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      rows.push(row); row = [];
    } else {
      field += ch;
    }
  }
  if (inQuotes) throw new Error(`${label}: unterminated quoted field`);
  if (field.length !== 0 || row.length !== 0) { row.push(field); rows.push(row); }

  // Drop a single trailing empty row caused by a final newline.
  while (rows.length && rows[rows.length - 1].length === 1 && rows[rows.length - 1][0] === '') rows.pop();
  return rows;
}

function readTable(fileName, expectedHeader) {
  const full = path.join(INPUT_DIR, fileName);
  const rows = parseCSV(fs.readFileSync(full, 'utf8'), fileName);
  if (rows.length === 0) throw new Error(`${fileName}: empty file`);
  const header = rows[0];
  if (header.length !== expectedHeader.length || header.some((h, i) => h !== expectedHeader[i])) {
    throw new Error(`${fileName}: unexpected header ${JSON.stringify(header)}`);
  }
  const records = rows.slice(1);
  for (let r = 0; r < records.length; r++) {
    if (records[r].length !== expectedHeader.length) {
      throw new Error(`${fileName}: row ${r + 2} has ${records[r].length} fields, expected ${expectedHeader.length}`);
    }
  }
  return records;
}

const INTEGER_RE = /^-?\d+$/;
const NUMBER_RE = /^-?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/;
const MONTH_RE = /^\d{4}-(?:0[1-9]|1[0-2])$/;

function reqText(v, ctx) {
  if (v.length === 0) throw new Error(`${ctx}: empty value`);
  return v;
}
function reqInt(v, ctx) {
  if (!INTEGER_RE.test(v)) throw new Error(`${ctx}: not an integer: ${JSON.stringify(v)}`);
  const n = Number(v);
  if (!Number.isSafeInteger(n)) throw new Error(`${ctx}: integer out of safe range: ${v}`);
  return n;
}
function reqNum(v, ctx) {
  if (!NUMBER_RE.test(v)) throw new Error(`${ctx}: not a number: ${JSON.stringify(v)}`);
  const n = Number(v);
  if (!Number.isFinite(n)) throw new Error(`${ctx}: non-finite number: ${v}`);
  return n;
}

// ---------- Read + validate inputs ----------
const categoryRows = readTable('financial_categories.csv',
  ['category_id', 'category_name', 'category_type']);
const detailRows = readTable('financial_details.csv',
  ['detail_id', 'category_id', 'month', 'actual', 'budget', 'variance', 'percent_of_budget']);

const categories = categoryRows.map((r, i) => {
  const ctx = `financial_categories.csv row ${i + 2}`;
  return {
    category_id: reqInt(r[0], `${ctx}.category_id`),
    category_name: reqText(r[1], `${ctx}.category_name`),
    category_type: reqText(r[2], `${ctx}.category_type`),
  };
});

const details = detailRows.map((r, i) => {
  const ctx = `financial_details.csv row ${i + 2}`;
  const month = reqText(r[2], `${ctx}.month`);
  if (!MONTH_RE.test(month)) throw new Error(`${ctx}.month: not YYYY-MM: ${JSON.stringify(month)}`);
  return {
    detail_id: reqInt(r[0], `${ctx}.detail_id`),
    category_id: reqInt(r[1], `${ctx}.category_id`),
    month,
    actual: reqNum(r[3], `${ctx}.actual`),
    budget: reqNum(r[4], `${ctx}.budget`),
    variance: reqNum(r[5], `${ctx}.variance`),
    percent_of_budget: reqNum(r[6], `${ctx}.percent_of_budget`),
  };
});

function assertUnique(records, key, label) {
  const seen = new Set();
  for (const rec of records) {
    if (seen.has(rec[key])) throw new Error(`${label}: duplicate ${key} ${rec[key]}`);
    seen.add(rec[key]);
  }
}
assertUnique(categories, 'category_id', 'financial_categories.csv');
assertUnique(categories, 'category_name', 'financial_categories.csv');
assertUnique(details, 'detail_id', 'financial_details.csv');

const categoryIds = new Set(categories.map(c => c.category_id));
for (const d of details) {
  if (!categoryIds.has(d.category_id)) {
    throw new Error(`financial_details.csv: detail_id ${d.detail_id} references missing category_id ${d.category_id}`);
  }
}

// ---------- Build database atomically ----------
fs.mkdirSync(OUTPUT_DIR, { recursive: true });
for (const p of [TEMP_DB, FINAL_DB]) {
  const resolved = path.resolve(p);
  if (path.dirname(resolved) !== path.resolve(OUTPUT_DIR)) {
    throw new Error(`Refusing to touch path outside outputs: ${resolved}`);
  }
  fs.rmSync(resolved, { force: true });
}

const db = new DatabaseSync(TEMP_DB);
try {
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = DELETE;
    PRAGMA synchronous = FULL;

    CREATE TABLE financial_categories (
      category_id INTEGER PRIMARY KEY,
      category_name TEXT NOT NULL UNIQUE,
      category_type TEXT NOT NULL
    );

    CREATE TABLE financial_details (
      detail_id INTEGER PRIMARY KEY,
      category_id INTEGER NOT NULL,
      month TEXT NOT NULL,
      actual NUMERIC NOT NULL,
      budget NUMERIC NOT NULL,
      variance NUMERIC NOT NULL,
      percent_of_budget NUMERIC NOT NULL,
      FOREIGN KEY (category_id) REFERENCES financial_categories(category_id)
    );
  `);

  const insertCategory = db.prepare(`
    INSERT INTO financial_categories (category_id, category_name, category_type)
    VALUES (?, ?, ?)
  `);
  const insertDetail = db.prepare(`
    INSERT INTO financial_details
      (detail_id, category_id, month, actual, budget, variance, percent_of_budget)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec('BEGIN IMMEDIATE');
  try {
    for (const c of categories) insertCategory.run(c.category_id, c.category_name, c.category_type);
    for (const d of details) {
      insertDetail.run(d.detail_id, d.category_id, d.month, d.actual, d.budget, d.variance, d.percent_of_budget);
    }
    db.exec('COMMIT');
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }

  // ---------- Verification inside the built database ----------
  const tables = db.prepare(`
    SELECT name FROM sqlite_master
    WHERE type = 'table' AND name NOT LIKE 'sqlite_%'
    ORDER BY name
  `).all().map(r => r.name);
  const expectedTables = ['financial_categories', 'financial_details'];
  if (JSON.stringify(tables) !== JSON.stringify(expectedTables)) {
    throw new Error(`Unexpected business tables: ${JSON.stringify(tables)}`);
  }

  const fkCheck = db.prepare('PRAGMA foreign_key_check').all();
  if (fkCheck.length !== 0) throw new Error(`foreign_key_check failed: ${JSON.stringify(fkCheck)}`);
  const integrity = db.prepare('PRAGMA integrity_check').all();
  if (integrity.length !== 1 || integrity[0].integrity_check !== 'ok') {
    throw new Error(`integrity_check failed: ${JSON.stringify(integrity)}`);
  }

  const countCategories = db.prepare('SELECT COUNT(*) AS n FROM financial_categories').get().n;
  const countDetails = db.prepare('SELECT COUNT(*) AS n FROM financial_details').get().n;
  if (countCategories !== categories.length) throw new Error(`category count mismatch: ${countCategories} != ${categories.length}`);
  if (countDetails !== details.length) throw new Error(`detail count mismatch: ${countDetails} != ${details.length}`);

  // Compare every stored value back against the parsed input, row by row.
  const storedCategories = db.prepare(`
    SELECT category_id, category_name, category_type
    FROM financial_categories ORDER BY category_id
  `).all();
  const expectedCategories = [...categories].sort((a, b) => a.category_id - b.category_id);
  if (storedCategories.length !== expectedCategories.length) throw new Error('category round-trip row count mismatch');
  for (let i = 0; i < expectedCategories.length; i++) {
    for (const k of ['category_id', 'category_name', 'category_type']) {
      if (storedCategories[i][k] !== expectedCategories[i][k]) {
        throw new Error(`category round-trip mismatch at ${k}: ${JSON.stringify(storedCategories[i][k])} != ${JSON.stringify(expectedCategories[i][k])}`);
      }
    }
  }

  const storedDetails = db.prepare(`
    SELECT detail_id, category_id, month, actual, budget, variance, percent_of_budget
    FROM financial_details ORDER BY detail_id
  `).all();
  const expectedDetails = [...details].sort((a, b) => a.detail_id - b.detail_id);
  if (storedDetails.length !== expectedDetails.length) throw new Error('detail round-trip row count mismatch');
  for (let i = 0; i < expectedDetails.length; i++) {
    for (const k of ['detail_id', 'category_id', 'month', 'actual', 'budget', 'variance', 'percent_of_budget']) {
      if (storedDetails[i][k] !== expectedDetails[i][k]) {
        throw new Error(`detail round-trip mismatch at detail_id ${expectedDetails[i].detail_id}.${k}: ${JSON.stringify(storedDetails[i][k])} != ${JSON.stringify(expectedDetails[i][k])}`);
      }
    }
  }

  const fkList = db.prepare('PRAGMA foreign_key_list(financial_details)').all();
  if (fkList.length !== 1 ||
      fkList[0].table !== 'financial_categories' ||
      fkList[0].from !== 'category_id' ||
      fkList[0].to !== 'category_id') {
    throw new Error(`Unexpected foreign keys: ${JSON.stringify(fkList)}`);
  }

  console.log(JSON.stringify({
    tables,
    categories: countCategories,
    details: countDetails,
    foreign_key: fkList.map(f => `${f.from} -> ${f.table}.${f.to}`),
    foreign_key_check: 'ok',
    integrity_check: 'ok',
    round_trip: 'ok',
  }, null, 2));
} finally {
  db.close();
}

// Atomic publish: temp file -> final path.
fs.renameSync(TEMP_DB, FINAL_DB);
console.log(`Wrote ${FINAL_DB}`);
