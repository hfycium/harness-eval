const fs=require('fs'), zlib=require('zlib');
const buf=fs.readFileSync(process.argv[2]);
function findEOCD(b){
  for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--){
    if(b.readUInt32LE(i)===0x06054b50) return i;
  }
  return -1;
}
const eocd=findEOCD(buf);
const cdCount=buf.readUInt16LE(eocd+10);
let off=buf.readUInt32LE(eocd+16);
const entries=[];
for(let i=0;i<cdCount;i++){
  if(buf.readUInt32LE(off)!==0x02014b50) throw new Error('bad central dir at '+off);
  const method=buf.readUInt16LE(off+10);
  const csize=buf.readUInt32LE(off+20);
  const usize=buf.readUInt32LE(off+24);
  const nlen=buf.readUInt16LE(off+28);
  const elen=buf.readUInt16LE(off+30);
  const clen=buf.readUInt16LE(off+32);
  const lho=buf.readUInt32LE(off+42);
  const name=buf.toString('utf8',off+46,off+46+nlen);
  entries.push({name,method,csize,usize,lho});
  off+=46+nlen+elen+clen;
}
const outDir=process.argv[3]||'x';
for(const e of entries){
  const nl=buf.readUInt16LE(e.lho+26), el=buf.readUInt16LE(e.lho+28);
  const dataOff=e.lho+30+nl+el;
  const raw=buf.subarray(dataOff,dataOff+e.csize);
  let data;
  if(e.method===0) data=raw;
  else if(e.method===8) data=zlib.inflateRawSync(raw);
  else throw new Error('method '+e.method);
  const dest=require('path').join(outDir,e.name);
  fs.mkdirSync(require('path').dirname(dest),{recursive:true});
  fs.writeFileSync(dest,data);
  console.log(e.method, e.csize, e.usize, e.name);
}
