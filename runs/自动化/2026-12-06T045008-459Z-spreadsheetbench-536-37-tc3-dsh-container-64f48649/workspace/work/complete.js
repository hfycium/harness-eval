const fs=require('fs');
const zlib=require('zlib');
const {readZip,extract,parseSheet,decodeEnt}=require('./xlsx.js');

const SRC='inputs/3_536-37_input.xlsx';
const OUT='outputs/536-37_3_output.xlsx';
const SHEET='xl/worksheets/sheet1.xml';

const z=readZip(SRC);
const xml=extract(z,SHEET).toString('utf8');
const rows=parseSheet(xml);

// Build header map from row 4; AB is the catch-all "NO Listing" column.
const headers={};
const cols=[];
for(const ref of Object.keys(rows[4].cells)){
  const m=/^([A-Z]+)4$/.exec(ref);
  if(!m) continue;
  const col=m[1];
  if(col==='A' || col==='AB') continue;
  const v=String(rows[4].cells[ref].v).trim();
  if(v!==''){ headers[v]=col; cols.push(col); }
}

function colName(n){ // 1-based
  let s='';
  while(n>0){ const r=(n-1)%26; s=String.fromCharCode(65+r)+s; n=Math.floor((n-1)/26); }
  return s;
}
function colIndex(name){
  let n=0;
  for(const ch of name) n=n*26+(ch.charCodeAt(0)-64);
  return n;
}

function expectedFor(aVal){
  const out={};
  const unknown=[];
  const items=String(aVal==null?'':aVal).split(',').map(s=>s.trim()).filter(s=>s!=='');
  for(const item of items){
    let col=headers[item];
    if(!col){
      const lower=Object.keys(headers).find(k=>k.toLowerCase()===item.toLowerCase());
      if(lower) col=headers[lower];
    }
    if(col) out[col]=item; else unknown.push(item);
  }
  if(unknown.length) out.AB=unknown.join(', ');
  return out;
}

// Verify examples already present match the intended algorithm.
let examples=0, mismatches=[];
for(let r=5;r<=21;r++){
  const row=rows[r]; if(!row) continue;
  const a=row.cells['A'+r]; if(!a) continue;
  const exp=expectedFor(a.v);
  for(const col of ['B','C','D','E','F','G','H','I','J','K','L','M','N','O','P','Q','R','S','T','U','V','W','X','Y','Z','AA','AB']){
    const c=row.cells[col+r];
    const actual=c && c.v!==null && c.v!=='' ? String(c.v) : '';
    const e=exp[col]||'';
    if(actual!=='') examples++;
    if(actual!==e) mismatches.push({r,col,actual,e});
  }
}
console.log('Examples filled cells:',examples,'mismatches:',mismatches.length);
if(mismatches.length) console.log(mismatches.slice(0,20));

function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function cellXml(col,row,val,style){
  const ref=col+row;
  const common=`r="${ref}" s="${style}"`;
  if(val===undefined||val===null||val==='') return `<c ${common} t="n" />`;
  return `<c ${common} t="inlineStr"><is><t>${esc(val)}</t></is></c>`;
}

// Rewrite the data rows in place, preserving row attributes and column A.
let newXml=xml;
let changed=0;
for(let r=5;r<=21;r++){
  const row=rows[r]; if(!row) continue;
  const a=row.cells['A'+r];
  if(!a || a.v===null || String(a.v).trim()==='') continue;
  const exp=expectedFor(a.v);
  const aStyle=a.s!==undefined?a.s:'11';
  let cells=cellXml('A',r,a.v,aStyle);
  for(let ci=1;ci<=28;ci++){
    const col=colName(ci); // A..AB
    if(col==='A') continue;
    const style=(aStyle==='12'?'15':'15'); // match example rows' green "Good" style
    cells+=cellXml(col,r,exp[col],style);
  }
  const attrs=row.attrs.replace(/\s*\/\s*$/,'').replace(/^\s*r="\d+"\s*/,'').trim();
  const newRow=`<row r="${r}"${attrs? ' '+attrs:''}>${cells}</row>`;
  const rowRe=new RegExp(`<row\\b[^>]*\\br="${r}"[^>]*>[\\s\\S]*?<\\/row>`);
  if(!rowRe.test(newXml)) throw new Error('row not found '+r);
  newXml=newXml.replace(rowRe,newRow);
  changed++;
}
console.log('Rewrote rows:',changed);

// ---- minimal ZIP writer ----
const crcTable=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;t[n]=c>>>0;}return t;})();
function crc32(buf){let c=0xFFFFFFFF;for(let i=0;i<buf.length;i++)c=crcTable[(c^buf[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}

const files=[];
for(const name of Object.keys(z.entries)){
  const raw=extract(z,name);
  files.push({name,data:raw});
}
files.find(f=>f.name===SHEET).data=Buffer.from(newXml,'utf8');

const chunks=[];
const central=[];
let offset=0;
function u16(v){const b=Buffer.alloc(2);b.writeUInt16LE(v);return b;}
function u32(v){const b=Buffer.alloc(4);b.writeUInt32LE(v>>>0);return b;}
for(const f of files){
  const nameBuf=Buffer.from(f.name,'utf8');
  const data=f.data;
  const comp=zlib.deflateRawSync(data,{level:9});
  const useComp=comp.length < data.length;
  const payload=useComp?comp:data;
  const method=useComp?8:0;
  const crc=crc32(data);
  const local=Buffer.concat([
    u32(0x04034b50),u16(20),u16(0x0800),u16(method),u16(0),u16(0),
    u32(crc),u32(payload.length),u32(data.length),u16(nameBuf.length),u16(0),nameBuf,payload
  ]);
  chunks.push(local);
  central.push(Buffer.concat([
    u32(0x02014b50),u16(20),u16(20),u16(0x0800),u16(method),u16(0),u16(0),
    u32(crc),u32(payload.length),u32(data.length),u16(nameBuf.length),u16(0),u16(0),
    u16(0),u16(0),u32(0),u32(offset),nameBuf
  ]));
  offset+=local.length;
}
const cd=Buffer.concat(central);
const eocd=Buffer.concat([
  u32(0x06054b50),u16(0),u16(0),u16(files.length),u16(files.length),
  u32(cd.length),u32(offset),u16(0)
]);
fs.mkdirSync('outputs',{recursive:true});
fs.writeFileSync(OUT,Buffer.concat([...chunks,cd,eocd]));
console.log('Wrote',OUT,fs.statSync(OUT).size,'bytes');
