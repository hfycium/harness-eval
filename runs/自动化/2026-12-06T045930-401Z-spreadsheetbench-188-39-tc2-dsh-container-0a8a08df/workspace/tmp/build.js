const fs=require('fs'), zlib=require('zlib'), path=require('path');

// ---------- CRC32 ----------
const crcTable=(()=>{const t=new Uint32Array(256);for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=(c&1)?(0xEDB88320^(c>>>1)):(c>>>1);t[n]=c>>>0;}return t;})();
function crc32(buf){let c=0xFFFFFFFF;for(let i=0;i<buf.length;i++)c=crcTable[(c^buf[i])&0xFF]^(c>>>8);return (c^0xFFFFFFFF)>>>0;}

// ---------- zip read ----------
function readZip(buf){
  let eocd=-1;
  for(let i=buf.length-22;i>=Math.max(0,buf.length-66000);i--){if(buf.readUInt32LE(i)===0x06054b50){eocd=i;break;}}
  if(eocd<0) throw new Error('EOCD not found');
  const count=buf.readUInt16LE(eocd+10), cdOff=buf.readUInt32LE(eocd+16);
  let p=cdOff; const entries=[];
  for(let n=0;n<count;n++){
    if(buf.readUInt32LE(p)!==0x02014b50) throw new Error('bad central header');
    const method=buf.readUInt16LE(p+10), time=buf.readUInt16LE(p+12), date=buf.readUInt16LE(p+14);
    const csize=buf.readUInt32LE(p+20), usize=buf.readUInt32LE(p+24);
    const fnlen=buf.readUInt16LE(p+28), extralen=buf.readUInt16LE(p+30), commentlen=buf.readUInt16LE(p+32);
    const lho=buf.readUInt32LE(p+42);
    const name=buf.toString('utf8',p+46,p+46+fnlen);
    const lfnlen=buf.readUInt16LE(lho+26), lextralen=buf.readUInt16LE(lho+28);
    const dataStart=lho+30+lfnlen+lextralen;
    const raw=buf.subarray(dataStart,dataStart+csize);
    entries.push({name,method,time,date,data:method===0?Buffer.from(raw):zlib.inflateRawSync(raw)});
    p+=46+fnlen+extralen+commentlen;
  }
  return entries;
}
function dosDateTime(d){return {time:((d.getHours()<<11)|(d.getMinutes()<<5)|(d.getSeconds()>>1))&0xffff, date:(((d.getFullYear()-1980)<<9)|((d.getMonth()+1)<<5)|d.getDate())&0xffff};}
function writeZip(entries){
  const chunks=[], central=[]; let offset=0;
  for(const e of entries){
    const nameBuf=Buffer.from(e.name,'utf8');
    const comp=zlib.deflateRawSync(e.data,{level:9});
    const crc=crc32(e.data);
    const lh=Buffer.alloc(30);
    lh.writeUInt32LE(0x04034b50,0); lh.writeUInt16LE(20,4); lh.writeUInt16LE(0x0800,6);
    lh.writeUInt16LE(8,8); lh.writeUInt16LE(e.time,10); lh.writeUInt16LE(e.date,12);
    lh.writeUInt32LE(crc,14); lh.writeUInt32LE(comp.length,18); lh.writeUInt32LE(e.data.length,22);
    lh.writeUInt16LE(nameBuf.length,26); lh.writeUInt16LE(0,28);
    chunks.push(lh,nameBuf,comp);
    const ch=Buffer.alloc(46);
    ch.writeUInt32LE(0x02014b50,0); ch.writeUInt16LE(20,4); ch.writeUInt16LE(20,6); ch.writeUInt16LE(0x0800,8);
    ch.writeUInt16LE(8,10); ch.writeUInt16LE(e.time,12); ch.writeUInt16LE(e.date,14);
    ch.writeUInt32LE(crc,16); ch.writeUInt32LE(comp.length,20); ch.writeUInt32LE(e.data.length,24);
    ch.writeUInt16LE(nameBuf.length,28); ch.writeUInt16LE(0,30); ch.writeUInt16LE(0,32);
    ch.writeUInt16LE(0,34); ch.writeUInt16LE(0,36); ch.writeUInt32LE(0,38); ch.writeUInt32LE(offset,42);
    central.push(ch,nameBuf);
    offset+=lh.length+nameBuf.length+comp.length;
  }
  const cd=Buffer.concat(central);
  const eocd=Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50,0); eocd.writeUInt16LE(0,4); eocd.writeUInt16LE(0,6);
  eocd.writeUInt16LE(entries.length,8); eocd.writeUInt16LE(entries.length,10);
  eocd.writeUInt32LE(cd.length,12); eocd.writeUInt32LE(offset,16); eocd.writeUInt16LE(0,20);
  return Buffer.concat([...chunks,cd,eocd]);
}

// ---------- xml helpers ----------
function unescapeXml(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');}
function escapeXml(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function colLetter(n){let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26);}return s;}

const src='/workspace/inputs/2_188-39_input.xlsx';
const out='/workspace/outputs/188-39_2_output.xlsx';
const entries=readZip(fs.readFileSync(src));

const get=n=>entries.find(e=>e.name===n);
const sstXml=get('xl/sharedStrings.xml').data.toString('utf8');
const shared=[...sstXml.matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m=>{
  const parts=[...m[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unescapeXml(x[1]));
  return parts.join('');
});
const sheet1=get('xl/worksheets/sheet1.xml').data.toString('utf8');
function parseSheet(xml){
  const rows=[];
  for(const rm of xml.matchAll(/<row[^>]*r="(\d+)"[^>]*>([\s\S]*?)<\/row>/g)){
    const r=+rm[1]; const cells={};
    for(const cm of rm[2].matchAll(/<c r="([A-Z]+)(\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
      const col=cm[1], attrs=cm[3]||'', inner=cm[4]||'';
      const t=(attrs.match(/t="([^"]+)"/)||[])[1]||'n';
      const vm=inner.match(/<v>([\s\S]*?)<\/v>/); let v=vm?unescapeXml(vm[1]):'';
      if(t==='s'&&v!=='') v=shared[+v];
      else if(t==='inlineStr'){const im=inner.match(/<is>([\s\S]*?)<\/is>/);v=im?[...im[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unescapeXml(x[1])).join(''):'';}
      else if(t==='str'&&v==='') v='';
      cells[col]=v;
    }
    rows[r]=cells;
  }
  return rows;
}
const main=parseSheet(sheet1);
const data=[];
for(let r=2;r<main.length;r++){
  if(!main[r]) continue;
  const c=main[r];
  data.push({location:(c.A||'').trim(),name:(c.B||'').trim(),contact:(c.C||'').trim(),mail:(c.D||'').trim(),desig:(c.E||'').trim()});
}
console.log('Main data:'); data.forEach((d,i)=>console.log(i+2,d));

const resultXml0=get('xl/worksheets/sheet2.xml').data.toString('utf8');
const resultRows=parseSheet(resultXml0);
const targets=[];
for(let r=2;r<=12;r++){targets.push({r,location:(resultRows[r]&&resultRows[r].A||'').trim()});}

const allowed=new Set(['Branch Manager','Branch Credit Manager']);
const fills={};
for(const t of targets){
  const matches=data.filter(d=>d.location.toLowerCase()===t.location.toLowerCase() && allowed.has(d.desig));
  let name='NA',contact='NA',mail='NA';
  if(matches.length){ // prefer Branch Manager, then Branch Credit Manager, then first
    matches.sort((a,b)=>(a.desig==='Branch Manager'?0:1)-(b.desig==='Branch Manager'?0:1));
    name=matches[0].name; contact=matches[0].contact; mail=matches[0].mail;
  }
  fills[t.r]={B:name,C:contact,D:mail};
  console.log('result',t.r,t.location,'=>',name,contact,mail);
}

let resultXml=resultXml0;
for(const [r,vals] of Object.entries(fills)){
  for(const col of ['B','C','D']){
    const ref=col+r;
    const val=vals[col];
    const re=new RegExp('<c r="'+ref+'"([^>]*?)\\/>');
    const m=resultXml.match(re);
    if(!m) throw new Error('empty cell not found '+ref);
    const attrs=m[1].replace(/\s+t="[^"]*"/g,'');
    const cell='<c r="'+ref+'"'+attrs+' t="inlineStr"><is><t>'+escapeXml(val)+'</t></is></c>';
    resultXml=resultXml.replace(re,cell);
  }
}
get('xl/worksheets/sheet2.xml').data=Buffer.from(resultXml,'utf8');

const now=new Date();
for(const e of entries) if(!e.time||!e.date){const dt=dosDateTime(now);e.time=dt.time;e.date=dt.date;}
fs.mkdirSync(path.dirname(out),{recursive:true});
fs.writeFileSync(out,writeZip(entries));
console.log('WROTE',out,fs.statSync(out).size);
