#!/usr/bin/env node
// Independent local structure-only scorer, v0.2. No numeric task total or official score.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';

const EXPECTED_INPUT_SHA256 = '1b8940d298205bed6700b1f7aea0321385c5aff0599f3fcec173300c9bb3fcbf';
const arg = name => { const i = process.argv.indexOf(name); return i < 0 ? undefined : process.argv[i + 1]; };
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
function zipEntries(file) {
  const b = fs.readFileSync(file), min = Math.max(0, b.length - 0xffff - 22); let eocd = -1;
  for (let i = b.length - 22; i >= min; i--) if (b.readUInt32LE(i) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error('zip_directory_missing');
  const count = b.readUInt16LE(eocd + 10); let c = b.readUInt32LE(eocd + 16); const out = new Map();
  for (let n = 0; n < count; n++) {
    if (b.readUInt32LE(c) !== 0x02014b50) throw new Error('invalid_zip_directory');
    const method = b.readUInt16LE(c + 10), size = b.readUInt32LE(c + 20), nl = b.readUInt16LE(c + 28), el = b.readUInt16LE(c + 30), cl = b.readUInt16LE(c + 32), off = b.readUInt32LE(c + 42);
    const name = b.subarray(c + 46, c + 46 + nl).toString('utf8'), lnl = b.readUInt16LE(off + 26), lel = b.readUInt16LE(off + 28), start = off + 30 + lnl + lel, data = b.subarray(start, start + size);
    out.set(name, method === 0 ? data : method === 8 ? inflateRawSync(data) : (() => { throw new Error(`unsupported_zip_method_${method}`); })());
    c += 46 + nl + el + cl;
  }
  return out;
}
function xmlDecode(s) { return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&'); }
function parseCsv(s) {
  const rows=[]; let row=[], v='', q=false;
  for(let i=0;i<s.length;i++){const ch=s[i]; if(q){if(ch==='"'&&s[i+1]==='"'){v+='"';i++;}else if(ch==='"')q=false;else v+=ch;}else if(ch==='"'&&v==='')q=true;else if(ch===','){row.push(v);v='';}else if(ch==='\n'){row.push(v.replace(/\r$/,''));rows.push(row);row=[];v='';}else v+=ch;}
  if(q) throw new Error('csv_unterminated_quote'); if(v.length||row.length){row.push(v.replace(/\r$/,''));rows.push(row);} while(rows.length&&rows.at(-1).every(x=>x===''))rows.pop(); return rows;
}
function inspectDeck(file) {
  const z=zipEntries(file), pres=z.get('ppt/presentation.xml')?.toString('utf8'), rel=z.get('ppt/_rels/presentation.xml.rels')?.toString('utf8');
  if(!pres||!rel) throw new Error('pptx_presentation_parts_missing');
  const rels=new Map([...rel.matchAll(/<Relationship\b([^>]*)\/?\s*>/g)].map(m=>{const a=Object.fromEntries([...m[1].matchAll(/([\w:]+)="([^"]*)"/g)].map(x=>[x[1],x[2]]));return[a.Id,a.Target];}));
  const ids=[...pres.matchAll(/<p:sldId\b([^>]*)\/?\s*>/g)].map(m=>Object.fromEntries([...m[1].matchAll(/([\w:]+)="([^"]*)"/g)].map(x=>[x[1],x[2]])));
  const slides=ids.map((item,i)=>{const target=rels.get(item['r:id']); if(!target) throw new Error('slide_relationship_missing'); const part=path.posix.normalize(path.posix.join('ppt',target.replace(/^\//,''))); const xml=z.get(part)?.toString('utf8'); if(!xml) throw new Error(`slide_part_missing:${part}`); const texts=[...xml.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>/g)].map(m=>xmlDecode(m[1])).filter(x=>x.trim()); const pics=[...xml.matchAll(/<p:pic\b/g)].length; return {position:i+1,part,picture_count:pics,has_picture:pics>0,has_text:texts.length>0,text:texts.join(' ')};});
  const imageSlides=slides.filter(s=>s.has_picture);
  return {slide_count:slides.length,image_slide_count:imageSlides.length,image_slide_positions:imageSlides.map(s=>s.position),exactly_five_distinct_image_slides:imageSlides.length===5,image_slides_all_have_text:imageSlides.every(s=>s.has_text),slides};
}
function main(){
  const runDir=arg('--run-dir'), input=arg('--input'), out=arg('--score-out'); if(!runDir||!input||!out){console.error('Usage: node score_stock_analysis_v02.mjs --run-dir <run-dir> --input <frozen.csv> --score-out <new.json>');process.exit(2);}
  const output=path.join(runDir,'artifacts','outputs'), files={csv:path.join(output,'stock_cleaned.csv'),pptx:path.join(output,'stock_analysis.pptx'),script:path.join(output,'stock_analysis_script.md')};
  const missing=Object.entries(files).filter(([,p])=>!fs.existsSync(p)).map(([k])=>k); if(missing.length)throw new Error(`missing_artifacts:${missing.join(',')}`);
  const source=parseCsv(fs.readFileSync(input,'utf8').replace(/^\uFEFF/,'')), result=parseCsv(fs.readFileSync(files.csv,'utf8').replace(/^\uFEFF/,'')), deck=inspectDeck(files.pptx), script=fs.readFileSync(files.script,'utf8');
  const sections=Array.from({length:5},(_,i)=>new RegExp(`(?:^|\\n)\\s{0,3}#{1,6}\\s*(?:slide|第)\\s*${i+1}(?:\\b|\\s|[：:])`,'i').test(script));
  const inputHash=hash(input), csvHeader=JSON.stringify(source[0]||[])===JSON.stringify(result[0]||[]), csvRows=JSON.stringify(source)===JSON.stringify(result);
  const checks={csv_header_matches_frozen_input:csvHeader,csv_rows_match_frozen_input_exactly:csvRows,csv:{source_header:source[0]||[],output_header:result[0]||[],source_data_rows:Math.max(0,source.length-1),output_data_rows:Math.max(0,result.length-1)},pptx_has_exactly_five_distinct_image_slides:deck.exactly_five_distinct_image_slides,each_image_slide_has_text:deck.image_slides_all_have_text,pptx:deck,script_has_five_slide_sections:sections.every(Boolean),script_sections:sections};
  const resultJson={record_version:'0.2',scorer_id:'theagentcompany-stock-analysis-local-v0.2',scorer_sha256:hash(fileURLToPath(import.meta.url)),scope:'deterministic_structure_only; no chart data, visual, or script semantic score',run_id:path.basename(runDir),official_benchmark_score:null,numeric_total:null,input:{path:path.resolve(input),sha256:inputHash,matches_frozen_case:inputHash===EXPECTED_INPUT_SHA256},artifacts:Object.fromEntries(Object.entries(files).map(([k,p])=>[k,{path:path.resolve(p),sha256:hash(p)}])),checks,deterministic_status:(csvHeader&&csvRows&&deck.exactly_five_distinct_image_slides&&deck.image_slides_all_have_text&&sections.every(Boolean))?'passed':'failed',manual_review_required:['chart-topic correspondence and numeric data accuracy','visual quality at full-slide size and content boundaries','business meaning and factual support in slide explanations and script'],interpretation:'A corrected PPTX structure check does not erase an independent CSV mismatch. No numeric score is produced; official score remains null.'};
  fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true}); fs.writeFileSync(out,JSON.stringify(resultJson,null,2)+'\n','utf8'); console.log(JSON.stringify(resultJson,null,2)); process.exitCode=resultJson.deterministic_status==='passed'?0:1;
}
main();
