const fs=require('fs'), zlib=require('zlib');
const buf=fs.readFileSync(process.argv[2]);
// find EOCD
let eocd=-1;
for(let i=buf.length-22;i>=0;i--){ if(buf.readUInt32LE(i)===0x06054b50){eocd=i;break;} }
if(eocd<0) throw new Error('no eocd');
const n=buf.readUInt16LE(eocd+10), cdOff=buf.readUInt32LE(eocd+16);
console.log('entries',n,'cdOff',cdOff);
let p=cdOff;
const files={};
for(let k=0;k<n;k++){
  if(buf.readUInt32LE(p)!==0x02014b50) throw new Error('bad cd at '+p);
  const method=buf.readUInt16LE(p+10);
  const csize=buf.readUInt32LE(p+20), usize=buf.readUInt32LE(p+24);
  const nlen=buf.readUInt16LE(p+28), elen=buf.readUInt16LE(p+30), clen=buf.readUInt16LE(p+32);
  const lho=buf.readUInt32LE(p+42);
  const name=buf.toString('utf8',p+46,p+46+nlen);
  // local header
  if(buf.readUInt32LE(lho)!==0x04034b50) throw new Error('bad lh');
  const lnlen=buf.readUInt16LE(lho+26), lelen=buf.readUInt16LE(lho+28);
  const dstart=lho+30+lnlen+lelen;
  const raw=buf.subarray(dstart,dstart+csize);
  let data;
  if(method===0) data=raw;
  else if(method===8) data=zlib.inflateRawSync(raw);
  else throw new Error('method '+method);
  files[name]=data;
  p+=46+nlen+elen+clen;
}
fs.writeFileSync('/workspace/work/files.json', JSON.stringify(Object.keys(files).sort(),null,1));
for(const [name,data] of Object.entries(files)){
  const safe=name.replace(/[\/]/g,'__');
  fs.mkdirSync('/workspace/work/x',{recursive:true});
  fs.writeFileSync('/workspace/work/x/'+safe,data);
}
console.log(Object.keys(files).sort().join('\n'));
