const fs=require('fs'), zlib=require('zlib');
function readZip(path){
  const buf=fs.readFileSync(path);
  // find EOCD
  let eocd=-1;
  for(let i=buf.length-22;i>=Math.max(0,buf.length-65558);i--){
    if(buf.readUInt32LE(i)===0x06054b50){eocd=i;break;}
  }
  if(eocd<0) throw new Error('no EOCD');
  const count=buf.readUInt16LE(eocd+10);
  let off=buf.readUInt32LE(eocd+16);
  const entries={};
  for(let i=0;i<count;i++){
    if(buf.readUInt32LE(off)!==0x02014b50) throw new Error('bad CD at '+off);
    const method=buf.readUInt16LE(off+10);
    const csize=buf.readUInt32LE(off+20);
    const usize=buf.readUInt32LE(off+24);
    const nlen=buf.readUInt16LE(off+28);
    const elen=buf.readUInt16LE(off+30);
    const clen=buf.readUInt16LE(off+32);
    const lho=buf.readUInt32LE(off+42);
    const name=buf.toString('utf8',off+46,off+46+nlen);
    entries[name]={method,csize,usize,lho};
    off+=46+nlen+elen+clen;
  }
  return {buf,entries};
}
function extract(z,name){
  const {buf,entries}=z; const e=entries[name]; if(!e) return null;
  const lho=e.lho;
  if(buf.readUInt32LE(lho)!==0x04034b50) throw new Error('bad local');
  const nlen=buf.readUInt16LE(lho+26), elen=buf.readUInt16LE(lho+28);
  const start=lho+30+nlen+elen;
  const data=buf.subarray(start,start+e.csize);
  if(e.method===0) return data;
  if(e.method===8) return zlib.inflateRawSync(data);
  throw new Error('method '+e.method);
}
module.exports={readZip,extract};
