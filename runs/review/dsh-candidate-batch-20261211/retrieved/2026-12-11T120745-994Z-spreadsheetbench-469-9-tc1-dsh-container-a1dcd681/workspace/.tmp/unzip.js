const fs=require('fs'), zlib=require('zlib'), path=require('path');
const buf=fs.readFileSync(process.argv[2]);
function findEOCD(b){for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--){if(b.readUInt32LE(i)===0x06054b50)return i;}throw new Error('EOCD');}
const e=findEOCD(buf);
const count=buf.readUInt16LE(e+10), cdOffset=buf.readUInt32LE(e+16);
let p=cdOffset;
for(let i=0;i<count;i++){
  if(buf.readUInt32LE(p)!==0x02014b50) throw new Error('central');
  const method=buf.readUInt16LE(p+10);
  const csize=buf.readUInt32LE(p+20), usize=buf.readUInt32LE(p+24);
  const nlen=buf.readUInt16LE(p+28), elen=buf.readUInt16LE(p+30), clen=buf.readUInt16LE(p+32);
  const lho=buf.readUInt32LE(p+42);
  const name=buf.slice(p+46,p+46+nlen).toString('utf8');
  const lnlen=buf.readUInt16LE(lho+26), lelen=buf.readUInt16LE(lho+28);
  const start=lho+30+lnlen+lelen;
  const data=buf.slice(start,start+csize);
  let out;
  if(method===0) out=data; else if(method===8) out=zlib.inflateRawSync(data); else throw new Error('method '+method);
  const outpath=path.join(process.argv[3],name);
  fs.mkdirSync(path.dirname(outpath),{recursive:true});
  fs.writeFileSync(outpath,out);
  console.log(name, method, usize, csize);
  p+=46+nlen+elen+clen;
}
