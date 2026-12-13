const fs=require('fs'); const zlib=require('zlib');
const p=process.argv[2];
const b=fs.readFileSync(p);
function u16(o){return b.readUInt16LE(o)}; function u32(o){return b.readUInt32LE(o)};
let eocd=-1; for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--){if(u32(i)===0x06054b50){eocd=i;break}}
if(eocd<0) throw new Error('no eocd');
const n=u16(eocd+10), cdSz=u32(eocd+12), cdOff=u32(eocd+16);
console.log({size:b.length,n,cdSz,cdOff});
let p2=cdOff; const entries=[];
for(let i=0;i<n;i++){
  if(u32(p2)!==0x02014b50) throw new Error('bad cd '+p2);
  const flags=u16(p2+8), method=u16(p2+10), ctime=u16(p2+12), cdate=u16(p2+14), crc=u32(p2+16), csz=u32(p2+20), usz=u32(p2+24), fl=u16(p2+28), el=u16(p2+30), cl=u16(p2+32), ext=u16(p2+34), off=u32(p2+42);
  const name=b.subarray(p2+46,p2+46+fl).toString('utf8');
  entries.push({name,flags,method,ctime,cdate,crc,csz,usz,off});
  p2+=46+fl+el+cl;
}
for(const e of entries){console.log(e.name,e.method,e.csz,e.usz,e.off);}
function get(e){let p=e.off; if(u32(p)!==0x04034b50) throw new Error('bad local'); const fl=u16(p+26), el=u16(p+28); const data=b.subarray(p+30+fl+el,p+30+fl+el+e.csz); if(e.method===0) return data; if(e.method===8) return zlib.inflateRawSync(data); throw new Error('method '+e.method)}
global.entries=entries; global.get=get;
for(const e of entries.filter(e=>process.env.ALL||/workbook|sheet1|sharedStrings|styles|Content_Types/.test(e.name))){ console.log('\n===== '+e.name+' ====='); console.log(get(e).toString('utf8')); }
