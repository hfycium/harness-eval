const fs=require('fs'), zlib=require('zlib');
function readZip(path){
  const b=fs.readFileSync(path);
  // find EOCD
  let eocd=-1;
  for(let i=b.length-22;i>=0;i--){ if(b.readUInt32LE(i)===0x06054b50){eocd=i;break;} }
  if(eocd<0) throw new Error('no EOCD');
  const count=b.readUInt16LE(eocd+10), cdOff=b.readUInt32LE(eocd+16);
  let p=cdOff; const entries=[];
  for(let i=0;i<count;i++){
    if(b.readUInt32LE(p)!==0x02014b50) throw new Error('bad central at '+p);
    const flags=b.readUInt16LE(p+8), method=b.readUInt16LE(p+10), csize=b.readUInt32LE(p+20), usize=b.readUInt32LE(p+24);
    const nameLen=b.readUInt16LE(p+28), extraLen=b.readUInt16LE(p+30), commentLen=b.readUInt16LE(p+32);
    const lho=b.readUInt32LE(p+42);
    const name=b.toString('utf8',p+46,p+46+nameLen);
    entries.push({name,method,csize,usize,lho,flags});
    p+=46+nameLen+extraLen+commentLen;
  }
  for(const e of entries){
    const lh=e.lho;
    if(b.readUInt32LE(lh)!==0x04034b50) throw new Error('bad local');
    const nlen=b.readUInt16LE(lh+26), elen=b.readUInt16LE(lh+28);
    const dataStart=lh+30+nlen+elen;
    e.data=b.subarray(dataStart,dataStart+e.csize);
  }
  return {b,entries};
}
function get(zip,name){
  const e=zip.entries.find(x=>x.name===name);
  if(!e) return null;
  if(e.method===0) return e.data;
  if(e.method===8) return zlib.inflateRawSync(e.data);
  throw new Error('method '+e.method);
}
module.exports={readZip,get};
