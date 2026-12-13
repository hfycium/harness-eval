const fs=require('fs'), zlib=require('zlib');
const p=process.argv[2];
const b=fs.readFileSync(p);
function findEOCD(b){for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--){if(b.readUInt32LE(i)===0x06054b50)return i;}throw Error('no eocd')}
const e=findEOCD(b);const n=b.readUInt16LE(e+10);let off=b.readUInt32LE(e+16);const ents=[];
for(let i=0;i<n;i++){
 if(b.readUInt32LE(off)!==0x02014b50) throw Error('bad central');
 const nameLen=b.readUInt16LE(off+28), extraLen=b.readUInt16LE(off+30), commentLen=b.readUInt16LE(off+32);
 const method=b.readUInt16LE(off+10), csize=b.readUInt32LE(off+20), usize=b.readUInt32LE(off+24), lo=b.readUInt32LE(off+42);
 const name=b.slice(off+46,off+46+nameLen).toString();
 ents.push({name,method,csize,usize,lo,central:off});
 off+=46+nameLen+extraLen+commentLen;
}
for(const ent of ents){
 const nl=b.readUInt16LE(ent.lo+26), el=b.readUInt16LE(ent.lo+28);
 const start=ent.lo+30+nl+el; const data=b.slice(start,start+ent.csize);
 const out=ent.method===8?zlib.inflateRawSync(data):data;
 fs.mkdirSync('/workspace/unz_out/'+require('path').dirname(ent.name),{recursive:true});
 fs.writeFileSync('/workspace/unz_out/'+ent.name,out);
 console.log(ent.name, ent.method, ent.usize);
}
