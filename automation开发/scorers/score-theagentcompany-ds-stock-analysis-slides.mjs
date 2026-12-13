#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { inflateRawSync } from 'node:zlib';

const EXPECTED_INPUT_SHA256 = '1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf';

function arg(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : undefined;
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let value = '';
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { value += '"'; i += 1; }
      else if (ch === '"') quoted = false;
      else value += ch;
    } else if (ch === '"' && value.length === 0) quoted = true;
    else if (ch === ',') { row.push(value); value = ''; }
    else if (ch === '\n') { row.push(value.replace(/\r$/, '')); rows.push(row); row = []; value = ''; }
    else value += ch;
  }
  if (quoted) throw new Error('unterminated_csv_quote');
  if (value.length || row.length) { row.push(value.replace(/\r$/, '')); rows.push(row); }
  while (rows.length && rows.at(-1).every(cell => cell === '')) rows.pop();
  return rows;
}

function zipEntries(file) {
  const bytes = fs.readFileSync(file);
  const min = Math.max(0, bytes.length - 0xffff - 22);
  let eocd = -1;
  for (let i = bytes.length - 22; i >= min; i -= 1) {
    if (bytes.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  }
  if (eocd < 0) throw new Error('zip_directory_missing');
  const count = bytes.readUInt16LE(eocd + 10);
  let cursor = bytes.readUInt32LE(eocd + 16);
  const entries = new Map();
  for (let i = 0; i < count; i += 1) {
    if (bytes.readUInt32LE(cursor) !== 0x02014b50) throw new Error('invalid_zip_directory');
    const method = bytes.readUInt16LE(cursor + 10);
    const compressedSize = bytes.readUInt32LE(cursor + 20);
    const nameLength = bytes.readUInt16LE(cursor + 28);
    const extraLength = bytes.readUInt16LE(cursor + 30);
    const commentLength = bytes.readUInt16LE(cursor + 32);
    const localOffset = bytes.readUInt32LE(cursor + 42);
    const name = bytes.subarray(cursor + 46, cursor + 46 + nameLength).toString('utf8');
    const localNameLength = bytes.readUInt16LE(localOffset + 26);
    const localExtraLength = bytes.readUInt16LE(localOffset + 28);
    const dataStart = localOffset + 30 + localNameLength + localExtraLength;
    const compressed = bytes.subarray(dataStart, dataStart + compressedSize);
    let content;
    if (method === 0) content = compressed;
    else if (method === 8) content = inflateRawSync(compressed);
    else throw new Error(`unsupported_zip_compression_${method}`);
    entries.set(name, content);
    cursor += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

function xmlText(value) {
  return value.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&amp;/g, '&');
}

function main() {
  const runDir = arg('--run-dir');
  const inputFile = arg('--input');
  const scoreOut = arg('--score-out');
  if (!runDir || !inputFile || !scoreOut) {
    console.error('Usage: node score-theagentcompany-ds-stock-analysis-slides.mjs --run-dir <run-dir> --input <stock_data.csv> --score-out <new-score.json>');
    process.exitCode = 2;
    return;
  }

  const artifactRoot = path.join(runDir, 'artifacts');
  const outputDir = path.join(artifactRoot, 'outputs');
  const files = {
    cleanedCsv: path.join(outputDir, 'stock_cleaned.csv'),
    presentation: path.join(outputDir, 'stock_analysis.pptx'),
    script: path.join(outputDir, 'stock_analysis_script.md'),
  };
  const score = {
    record_version: '0.1',
    case_id: 'theagentcompany-ds-stock-analysis-slides-local',
    dataset_task_id: 'ds-stock-analysis-slides',
    scope: 'single_task_local_adaptation',
    status: 'blocked',
    official_benchmark_score: null,
    checker: {
      name: 'score-theagentcompany-ds-stock-analysis-slides.mjs',
      revision: 'local-0.1',
      semantic_or_visual_quality: 'manual_review_required',
    },
    sources: {},
    checks: {},
    manual_review_required: [
      'chart correctness and correspondence to the CSV data',
      'visual readability and business-style quality',
      'business interpretation, slide explanations, and script quality',
    ],
    reason: null,
  };

  if (!fs.existsSync(inputFile) || !fs.statSync(inputFile).isFile()) score.reason = 'frozen_input_missing';
  else if (Object.values(files).some(file => !fs.existsSync(file))) {
    score.status = 'failed';
    score.reason = 'one_or_more_expected_artifacts_missing';
    score.checks.missing_artifacts = Object.entries(files).filter(([, file]) => !fs.existsSync(file)).map(([key]) => key);
  } else {
    score.sources.input_sha256 = sha256(inputFile);
    for (const [key, file] of Object.entries(files)) score.sources[`${key}_sha256`] = sha256(file);
    if (score.sources.input_sha256 !== EXPECTED_INPUT_SHA256) {
      score.reason = 'input_hash_does_not_match_frozen_case';
    } else {
      try {
        const sourceRows = parseCsv(fs.readFileSync(inputFile, 'utf8').replace(/^\uFEFF/, ''));
        const outputRows = parseCsv(fs.readFileSync(files.cleanedCsv, 'utf8').replace(/^\uFEFF/, ''));
        score.checks.csv_header_matches = sourceRows[0]?.length > 0 && JSON.stringify(sourceRows[0]) === JSON.stringify(outputRows[0]);
        score.checks.csv_rows_match_frozen_input = JSON.stringify(sourceRows) === JSON.stringify(outputRows);
        score.checks.csv_row_count = Math.max(0, outputRows.length - 1);

        const entries = zipEntries(files.presentation);
        const slideNames = [...entries.keys()].filter(name => /^ppt\/slides\/slide\d+\.xml$/.test(name));
        score.checks.presentation_slide_count = slideNames.length;
        score.checks.presentation_has_at_least_five_slides = slideNames.length >= 5;
        const firstFive = Array.from({ length: 5 }, (_, index) => {
          const name = `ppt/slides/slide${index + 1}.xml`;
          const xml = entries.get(name)?.toString('utf8') ?? '';
          const texts = [...xml.matchAll(/<a:t>([\s\S]*?)<\/a:t>/g)].map(match => xmlText(match[1])).join(' ');
          return { slide: index + 1, exists: Boolean(xml), has_image: /<p:pic\b/.test(xml), has_text: texts.trim().length > 0 };
        });
        score.checks.first_five_slides = firstFive;
        score.checks.first_five_slides_have_image_and_text = firstFive.every(slide => slide.exists && slide.has_image && slide.has_text);

        const script = fs.readFileSync(files.script, 'utf8');
        const sections = Array.from({ length: 5 }, (_, index) => new RegExp(`(?:^|\\n)\\s{0,3}#{1,6}\\s*(?:slide|第)\\s*${index + 1}(?:\\b|\\s|[：:])`, 'i').test(script));
        score.checks.script_has_five_slide_sections = sections.every(Boolean);
        score.checks.script_slide_sections = sections.map((present, index) => ({ slide: index + 1, present }));

        const required = [
          score.checks.csv_header_matches,
          score.checks.csv_rows_match_frozen_input,
          score.checks.presentation_has_at_least_five_slides,
          score.checks.first_five_slides_have_image_and_text,
          score.checks.script_has_five_slide_sections,
        ];
        if (required.every(Boolean)) {
          score.status = 'ready_for_manual_review';
          score.reason = 'deterministic_structure_checks_passed_semantic_review_pending';
        } else {
          score.status = 'failed';
          score.reason = 'one_or_more_deterministic_structure_checks_failed';
        }
      } catch (error) {
        score.status = 'failed';
        score.reason = 'artifact_parse_failed';
        score.error_type = error?.name ?? 'Error';
      }
    }
  }

  fs.mkdirSync(path.dirname(path.resolve(scoreOut)), { recursive: true });
  fs.writeFileSync(scoreOut, `${JSON.stringify(score, null, 2)}\n`, 'utf8');
  console.log(JSON.stringify(score, null, 2));
  if (score.status === 'failed') process.exitCode = 1;
  else if (score.status === 'blocked') process.exitCode = 2;
}

main();
