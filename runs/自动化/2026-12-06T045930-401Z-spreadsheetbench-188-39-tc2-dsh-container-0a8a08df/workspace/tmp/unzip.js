const fs=require('fs'), zlib=require('zlib'), path=require('path');
const buf=fs.readFileSync(process.argv[2]);
// find EOCD
let eocd=-1;
for(let i=buf.length-22;i>=Math.max(0,buf.length-66000);i--){
  if(buf.readUInt32LE(i)===0x06054b50){eocd=i;break;}
}
if(eocd<0) throw new Error('no eocd');
const count=buf.readUInt16LE(eocd+10);
const cdOff=buf.readUInt32LE(eocd+16);
let p=cdOff;
const outdir=process.argv[3];
for(let n=0;n<count;n++){
  if(buf.readUInt32LE(p)!==0x02014b50) throw new Error('bad cd '+p);
  const method=buf.readUInt16LE(p+10);
  const csize=buf.readUInt32LE(p+20);
  const usize=buf.readUInt32LE(p+24);
  const fnlen=buf.readUInt16LE(p+28);
  const extralen=buf.readUInt16LE(p+30);
  const commentlen=buf.readUInt16LE(p+32);
  const lho=buf.readUInt32LE(p+42);
  const name=buf.toString('utf8',p+46,p+46+fnlen);
  // local header
  const lfnlen=buf.readUInt16LE(lho+26);
  const lextralen=buf.readUInt16LE(lho+28);
  const dataStart=lho+30+lfnlen+lextralen;
  const raw=buf.subarray(dataStart,dataStart+csize);
  let data;
  if(method===0) data=raw;
  else if(method===8) data=zlib.inflateRawSync(raw);
  else throw new Error('method '+method);
  const out=path.join(outdir,name);
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,data);
  console.log(name,method,usize);
  p+=46+fnlen+extralen+commentlen;
}
