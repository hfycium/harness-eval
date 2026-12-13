const fs=require('fs'), zlib=require('zlib');
const {readZip,get}=require('/workspace/tmp/zip.js');
const src='/workspace/inputs/3_99-24_input.xlsx';
const dst='/workspace/outputs/99-24_3_output.xlsx';
const z=readZip(src);

function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');}
function esc(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function parseSheet(name){
  const xml=get(z,name).toString();
  const rows=new Map();
  for(const m of xml.matchAll(/<row[^>]*>[\s\S]*?<\/row>|<row[^>]*\/>/g)) rows.set(+(/(?:^|\s)r="([^"]+)"/.exec(m[0])?.[1]),m[0]);
  const cells=(rowXml)=>{
    const out={};
    for(const c of rowXml.matchAll(/<c[^>]*?(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const tag=c[0].slice(0,c[0].indexOf('>')+1);
      const ref=/(?:^|\s)r="([^"]+)"/.exec(tag)?.[1];
      const t=/(?:^|\s)t="([^"]+)"/.exec(tag)?.[1];
      const s=/(?:^|\s)s="([^"]+)"/.exec(tag)?.[1];
      let v=null;
      const vm=/<v>([\s\S]*?)<\/v>/.exec(c[0]); if(vm) v=unesc(vm[1]);
      const ism=/<is>([\s\S]*?)<\/is>/.exec(c[0]);
      if(ism) v=[...ism[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join('');
      out[ref.replace(/\d+/g,'')]={v,t,s,ref};
    }
    return out;
  };
  return {xml,rows,cells};
}

const V=parseSheet('xl/worksheets/sheet1.xml');
const P=parseSheet('xl/worksheets/sheet2.xml');
const N=parseSheet('xl/worksheets/sheet3.xml');

function vendorRec(id){
  const r=id+1; const row=V.rows.get(r); if(!row) throw new Error('missing vendor row '+r);
  const c=V.cells(row);
  return {id,row:r,first:c.B.v,last:c.C.v,d:c.D};
}

function cellXml(ref,value,opts={}){
  if(opts.kind==='num') return `<c r="${ref}"${opts.s?` s="${opts.s}"`:''} t="n"><v>${value}</v></c>`;
  if(opts.kind==='empty') return `<c r="${ref}"${opts.s?` s="${opts.s}"`:''} t="n" />`;
  return `<c r="${ref}"${opts.s?` s="${opts.s}"`:''} t="inlineStr"><is><t>${esc(value)}</t></is></c>`;
}

function dataRow(r,id,first,last,dXml){
  return `<row r="${r}">`+
    `<c r="A${r}" t="n"><v>${id}</v></c>`+
    `<c r="B${r}" t="inlineStr"><is><t>${esc(first)}</t></is></c>`+
    `<c r="C${r}" t="inlineStr"><is><t>${esc(last)}</t></is></c>`+
    dXml+`</row>`;
}

// Build Paid: preserve rows 1-43 exactly (the example output), append the 15
// in-range records that were missing (2022 and 2023), matching placeholder styles.
const paidRows=[];
for(let r=1;r<=43;r++) paidRows.push(P.rows.get(r));
const paidExtra=[[1,2],[2,2],[3,2],[4,2],[6,2],[7,2],[8,2],[9,2],[86,3],[87,3],[88,3],[89,3],[90,3],[91,3],[92,3]];
let rr=44;
for(const [id,style] of paidExtra){
  const rec=vendorRec(id);
  if(rec.d.t!=='n' || rec.d.v===null) throw new Error('unexpected date for '+id);
  const d=`<c r="D${rr}" s="${style}" t="n"><v>${rec.d.v}</v></c>`;
  paidRows.push(dataRow(rr,id,rec.first,rec.last,d));
  rr++;
}
const paidSheetData='<sheetData>'+paidRows.join('')+'</sheetData>';
let paidXml=P.xml.replace(/<sheetData>[\s\S]*?<\/sheetData>/,paidSheetData);
paidXml=paidXml.replace(/<dimension ref="[^"]*" \/>/,'<dimension ref="A1:D58" />');
paidXml=paidXml.replace('<dataValidation sqref="D1:D43"','<dataValidation sqref="D1:D58"');
paidXml=paidXml.replace('<conditionalFormatting sqref="D2:D23 D34:D43">','<conditionalFormatting sqref="D2:D58">');

// Build NotPaid: preserve rows 1-7, append the 5 remaining null/blank dates in Vendor order.
const notRows=[];
for(let r=1;r<=7;r++) notRows.push(N.rows.get(r));
const notExtra=[38,62,63,64,65];
rr=8;
for(const id of notExtra){
  const rec=vendorRec(id);
  let d;
  if(rec.d.t==='inlineStr' && rec.d.v!==null && String(rec.d.v).trim()===''){
    d=`<c r="D${rr}" s="2" t="inlineStr"><is><t>${esc(rec.d.v)}</t></is></c>`;
  } else if(rec.d.t==='n' && (rec.d.v===null || rec.d.v==='')){
    d=`<c r="D${rr}" s="2" t="n" />`;
  } else {
    throw new Error('unexpected blank for '+id+' '+JSON.stringify(rec.d));
  }
  notRows.push(dataRow(rr,id,rec.first,rec.last,d));
  rr++;
}
const notSheetData='<sheetData>'+notRows.join('')+'</sheetData>';
let notXml=N.xml.replace(/<sheetData>[\s\S]*?<\/sheetData>/,notSheetData);
notXml=notXml.replace(/<dimension ref="[^"]*" \/>/,'<dimension ref="A1:D12" />');
notXml=notXml.replace('<conditionalFormatting sqref="D2:D6">','<conditionalFormatting sqref="D2:D12">');

// Vendor: keep formulas in A33:A101 but store their calculated values too so
// value-only readers see the IDs.
let vendorXml=V.xml;
vendorXml=vendorXml.replace(/<c r="A(\d+)"><f>ROW\(\)-1<\/f><v \/><\/c>/g,(m,rowStr)=>{
  const r=+rowStr;
  return `<c r="A${r}"><f>ROW()-1</f><v>${r-1}</v></c>`;
});
vendorXml=vendorXml.replace('<dataValidation sqref="D1:D86"','<dataValidation sqref="D1:D101"');

const replacements=new Map([
  ['xl/worksheets/sheet1.xml',Buffer.from(vendorXml,'utf8')],
  ['xl/worksheets/sheet2.xml',Buffer.from(paidXml,'utf8')],
  ['xl/worksheets/sheet3.xml',Buffer.from(notXml,'utf8')],
]);

// ---- minimal ZIP writer ----
function crc32(buf){return zlib.crc32(buf);}
function dosDateTime(d){
  const time=((d.getHours()&31)<<11)|((d.getMinutes()&63)<<5)|((Math.floor(d.getSeconds()/2))&31);
  const date=(((d.getFullYear()-1980)&127)<<9)|(((d.getMonth()+1)&15)<<5)|(d.getDate()&31);
  return {time,date};
}
const now=new Date(2024,5,8,2,31,42);
const {time:dosTime,date:dosDate}=dosDateTime(now);
const localParts=[], centralParts=[]; let offset=0;
const files=z.entries.map(e=>({name:e.name,data:replacements.get(e.name)??get(z,e.name)}));
for(const f of files){
  const nameBuf=Buffer.from(f.name,'utf8');
  const comp=zlib.deflateRawSync(f.data,{level:9});
  const crc=crc32(f.data);
  const lh=Buffer.alloc(30);
  lh.writeUInt32LE(0x04034b50,0); lh.writeUInt16LE(20,4); lh.writeUInt16LE(0,6);
  lh.writeUInt16LE(8,8); lh.writeUInt16LE(dosTime,10); lh.writeUInt16LE(dosDate,12);
  lh.writeUInt32LE(crc,14); lh.writeUInt32LE(comp.length,18); lh.writeUInt32LE(f.data.length,22);
  lh.writeUInt16LE(nameBuf.length,26); lh.writeUInt16LE(0,28);
  localParts.push(lh,nameBuf,comp);
  const ch=Buffer.alloc(46);
  ch.writeUInt32LE(0x02014b50,0); ch.writeUInt16LE(20,4); ch.writeUInt16LE(20,6); ch.writeUInt16LE(0,8);
  ch.writeUInt16LE(8,10); ch.writeUInt16LE(dosTime,12); ch.writeUInt16LE(dosDate,14);
  ch.writeUInt32LE(crc,16); ch.writeUInt32LE(comp.length,20); ch.writeUInt32LE(f.data.length,24);
  ch.writeUInt16LE(nameBuf.length,28); ch.writeUInt16LE(0,30); ch.writeUInt16LE(0,32);
  ch.writeUInt16LE(0,34); ch.writeUInt16LE(0,36); ch.writeUInt32LE(0,38); ch.writeUInt32LE(offset,42);
  centralParts.push(ch,nameBuf);
  offset += lh.length+nameBuf.length+comp.length;
}
const central=Buffer.concat(centralParts);
const local=Buffer.concat(localParts);
const eocd=Buffer.alloc(22);
eocd.writeUInt32LE(0x06054b50,0); eocd.writeUInt16LE(0,4); eocd.writeUInt16LE(0,6);
eocd.writeUInt16LE(files.length,8); eocd.writeUInt16LE(files.length,10);
eocd.writeUInt32LE(central.length,12); eocd.writeUInt32LE(local.length,16); eocd.writeUInt16LE(0,20);
fs.mkdirSync('/workspace/outputs',{recursive:true});
fs.writeFileSync(dst,Buffer.concat([local,central,eocd]));
console.log('wrote',dst,fs.statSync(dst).size,'bytes, files',files.length);
