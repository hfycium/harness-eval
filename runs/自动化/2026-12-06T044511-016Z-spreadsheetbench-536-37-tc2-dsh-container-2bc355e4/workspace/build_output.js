const fs=require('fs');
const zlib=require('zlib');
const path=require('path');

const srcSheet='x/xl/worksheets/sheet1.xml';
let sheet=fs.readFileSync(srcSheet,'utf8');
const results=JSON.parse(fs.readFileSync('results.json','utf8'));

function colLetter(i){let n=i,str='';while(n>0){const rem=(n-1)%26;str=String.fromCharCode(65+rem)+str;n=Math.floor((n-1)/26);}return str;}
function esc(v){return String(v).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function getRowMatch(r){
  const re=new RegExp('<row\\b[^>]*\\br="'+r+'"[^>]*>[\\s\\S]*?<\\/row>');
  const m=sheet.match(re); if(!m) throw new Error('row not found '+r); return m;
}
function getCellXml(rowXml, ref){
  const re=new RegExp('<c\\b[^>]*\\br="'+ref+'"[^>]*?(?:\\/>|>[\\s\\S]*?<\\/c>)');
  const m=rowXml.match(re); return m?m[0]:null;
}
function getCellAttrs(cellXml){
  const m=cellXml.match(/^<c\b([^>]*?)(?:\/>|>)/); return m?m[1]:'';
}
function attr(attrs,name){const m=attrs.match(new RegExp('\\b'+name+'="([^"]*)"'));return m?m[1]:null;}

const rowsOut=[];
for(let r=5;r<=21;r++){
  const rowMatch=getRowMatch(r);
  const oldRow=rowMatch[0];
  const rowAttrs=oldRow.match(/^<row\b([^>]*)>/)[1];
  const aCell=getCellXml(oldRow,'A'+r);
  if(!aCell) throw new Error('missing A'+r);
  let cells='  '+aCell; // keep A exactly, formatting and value
  for(let ci=2;ci<=28;ci++){
    const col=colLetter(ci);
    const ref=col+r;
    const val=results[String(r)][col];
    if(val!==undefined){
      cells+='\n  <c r="'+ref+'" s="15" t="inlineStr"><is><t>'+esc(val)+'</t></is></c>';
    }else{
      cells+='\n  <c r="'+ref+'" s="15" />';
    }
  }
  const newRow='<row'+rowAttrs+'>'+cells+'\n</row>';
  rowsOut.push({r, oldRow, newRow});
}

// Replace from bottom so indices remain valid
for(const item of rowsOut.reverse()){
  sheet=sheet.replace(item.oldRow,item.newRow);
}
fs.writeFileSync('x/xl/worksheets/sheet1.xml',sheet);
console.log('sheet updated, length',sheet.length);

// ---------- zip writer ----------
function crc32(buf){
  let c, crc=0xFFFFFFFF;
  if(!crc32.table){
    crc32.table=new Uint32Array(256);
    for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);crc32.table[n]=c>>>0;}
  }
  for(let i=0;i<buf.length;i++) crc=((crc>>>8)^crc32.table[(crc^buf[i])&0xFF])>>>0;
  return (crc^0xFFFFFFFF)>>>0;
}
function dosDateTime(d){
  const time=((d.getHours()&31)<<11)|((d.getMinutes()&63)<<5)|((Math.floor(d.getSeconds()/2))&31);
  const date=(((d.getFullYear()-1980)&127)<<9)|(((d.getMonth()+1)&15)<<5)|(d.getDate()&31);
  return {time,date};
}
const files=[];
for(const e of JSON.parse(fs.readFileSync('x/filelist.json','utf8'))){
  files.push({name:e, data:fs.readFileSync(path.join('x',e))});
}
const now=new Date(2024,5,8,12,0,0);
const {time,date}=dosDateTime(now);
const locals=[], centrals=[]; let offset=0;
for(const f of files){
  const nameBuf=Buffer.from(f.name,'utf8');
  const crc=crc32(f.data);
  const comp=zlib.deflateRawSync(f.data,{level:9});
  const lh=Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50,0);lh.writeUInt16LE(20,4);lh.writeUInt16LE(0x0800,6);
  lh.writeUInt16LE(8,8);lh.writeUInt16LE(time,10);lh.writeUInt16LE(date,12);
  lh.writeUInt32LE(crc,14);lh.writeUInt32LE(comp.length,18);lh.writeUInt32LE(f.data.length,22);
  lh.writeUInt16LE(nameBuf.length,26);lh.writeUInt16LE(0,28);
  locals.push(lh,nameBuf,comp);
  const ch=Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50,0);ch.writeUInt16LE(20,4);ch.writeUInt16LE(20,6);
  ch.writeUInt16LE(0x0800,8);ch.writeUInt16LE(8,10);ch.writeUInt16LE(time,12);ch.writeUInt16LE(date,14);
  ch.writeUInt32LE(crc,16);ch.writeUInt32LE(comp.length,20);ch.writeUInt32LE(f.data.length,24);
  ch.writeUInt16LE(nameBuf.length,28);ch.writeUInt16LE(0,30);ch.writeUInt16LE(0,32);ch.writeUInt16LE(0,34);
  ch.writeUInt16LE(0,36);ch.writeUInt32LE(0,38);ch.writeUInt32LE(offset,42);
  centrals.push(ch,nameBuf);
  offset+=lh.length+nameBuf.length+comp.length;
}
const centralSize=centrals.reduce((a,b)=>a+b.length,0);
const eocd=Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50,0);eocd.writeUInt16LE(0,4);eocd.writeUInt16LE(0,6);
eocd.writeUInt16LE(files.length,8);eocd.writeUInt16LE(files.length,10);
eocd.writeUInt32LE(centralSize,12);eocd.writeUInt32LE(offset,16);eocd.writeUInt16LE(0,20);
const out=Buffer.concat([...locals,...centrals,eocd]);
fs.mkdirSync('outputs',{recursive:true});
fs.writeFileSync('outputs/536-37_2_output.xlsx',out);
console.log('wrote outputs/536-37_2_output.xlsx',out.length);
