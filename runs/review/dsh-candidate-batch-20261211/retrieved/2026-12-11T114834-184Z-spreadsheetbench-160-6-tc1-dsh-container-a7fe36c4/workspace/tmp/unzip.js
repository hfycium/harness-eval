const fs=require('fs'), zlib=require('zlib'), path=require('path');
const buf=fs.readFileSync(process.argv[2]);
let eocd=-1;
for(let i=buf.length-22;i>=0;i--){ if(buf.readUInt32LE(i)===0x06054b50){eocd=i;break;} }
if(eocd<0) throw new Error('no eocd');
const n=buf.readUInt16LE(eocd+10), cdOff=buf.readUInt32LE(eocd+16);
let p=cdOff; const out=process.argv[3]||'tmp/extracted';
for(let i=0;i<n;i++){
  if(buf.readUInt32LE(p)!==0x02014b50) throw new Error('bad cd at '+p);
  const method=buf.readUInt16LE(p+10), csize=buf.readUInt32LE(p+20), usize=buf.readUInt32LE(p+24);
  const nameLen=buf.readUInt16LE(p+28), extraLen=buf.readUInt16LE(p+30), commentLen=buf.readUInt16LE(p+32);
  const localOff=buf.readUInt32LE(p+42);
  const name=buf.toString('utf8',p+46,p+46+nameLen);
  const lnameLen=buf.readUInt16LE(localOff+26), lextraLen=buf.readUInt16LE(localOff+28);
  const dataOff=localOff+30+lnameLen+lextraLen;
  const comp=buf.subarray(dataOff,dataOff+csize);
  let data;
  if(method===0) data=comp;
  else if(method===8) data=zlib.inflateRawSync(comp);
  else throw new Error('method '+method);
  fs.mkdirSync(path.join(out,path.dirname(name)),{recursive:true});
  if(name.endsWith('/')) fs.mkdirSync(path.join(out,name),{recursive:true});
  else fs.writeFileSync(path.join(out,name),data);
  console.log(name, method, csize, usize);
  p+=46+nameLen+extraLen+commentLen;
}
