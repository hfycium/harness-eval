const fs=require('fs'); const zlib=require('zlib');
function readZip(path){
 const b=fs.readFileSync(path);
 let e=-1; for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--){if(b.readUInt32LE(i)===0x06054b50){e=i;break;}}
 if(e<0) throw new Error('EOCD not found');
 const n=b.readUInt16LE(e+10), cdOff=b.readUInt32LE(e+16);
 let p=cdOff; const entries=[];
 for(let i=0;i<n;i++){
  if(b.readUInt32LE(p)!==0x02014b50) throw new Error('bad central at '+p);
  const flags=b.readUInt16LE(p+8), method=b.readUInt16LE(p+10), crc=b.readUInt32LE(p+16), csize=b.readUInt32LE(p+20), usize=b.readUInt32LE(p+24), nameLen=b.readUInt16LE(p+28), extraLen=b.readUInt16LE(p+30), commentLen=b.readUInt16LE(p+32), localOff=b.readUInt32LE(p+42);
  const name=b.toString('utf8',p+46,p+46+nameLen);
  entries.push({name,flags,method,crc,csize,usize,localOff});
  p+=46+nameLen+extraLen+commentLen;
 }
 return {b,entries};
}
function data(z,e){const b=z.b; const p=e.localOff; if(b.readUInt32LE(p)!==0x04034b50) throw new Error('bad local'); const nl=b.readUInt16LE(p+26), el=b.readUInt16LE(p+28); const d=b.subarray(p+30+nl+el,p+30+nl+el+e.csize); if(e.method===0) return d; if(e.method===8) return zlib.inflateRawSync(d); throw new Error('method '+e.method);}
function extract(path,out){const z=readZip(path); for(const e of z.entries){if(e.name.endsWith('/'))continue; const p=out+'/'+e.name; fs.mkdirSync(require('path').dirname(p),{recursive:true}); fs.writeFileSync(p,data(z,e));} console.log(z.entries.map(e=>e.name).join('\n'));}
if(require.main===module){extract(process.argv[2],process.argv[3]);}
module.exports={readZip,data};
