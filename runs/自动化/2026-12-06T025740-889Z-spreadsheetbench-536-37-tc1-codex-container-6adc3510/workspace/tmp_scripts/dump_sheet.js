const fs=require('fs'), zlib=require('zlib');
const p=process.argv[2], b=fs.readFileSync(p);
const u16=o=>b.readUInt16LE(o), u32=o=>b.readUInt32LE(o);
let e=-1; for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--) if(u32(i)===0x06054b50){e=i;break}
const n=u16(e+10), cdOff=u32(e+16), entries=[]; let q=cdOff;
for(let i=0;i<n;i++){const flags=u16(q+8),method=u16(q+10),csz=u32(q+20),usz=u32(q+24),fl=u16(q+28),el=u16(q+30),cl=u16(q+32),off=u32(q+42); const name=b.subarray(q+46,q+46+fl).toString(); entries.push({name,method,csz,off}); q+=46+fl+el+cl}
const ent=entries.find(x=>x.name==='xl/worksheets/sheet1.xml'); let p3=ent.off; const fl=u16(p3+26), el=u16(p3+28); const data=b.subarray(p3+30+fl+el,p3+30+fl+el+ent.csz); const xml=(ent.method===8?zlib.inflateRawSync(data):data).toString('utf8');
// print tags/rows minimal
const rows=[...xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>|<row\b([^>]*)\/>/g)];
for(const m of rows){const attrs=m[1]||m[3]||''; const rr=/r="(\d+)"/.exec(attrs)?.[1]; const cells=[]; const cs=[...(m[2]||'').matchAll(/<c\b([^>]*)>([\s\S]*?)<\/c>|<c\b([^>]*)\/>/g)]; for(const cm of cs){const ca=cm[1]||cm[3]||''; const ref=/r="([^"]+)"/.exec(ca)?.[1]; const t=/t="([^"]+)"/.exec(ca)?.[1]; const s=/s="([^"]+)"/.exec(ca)?.[1]; let val=''; if(cm[2]){ const im=/<is>([\s\S]*?)<\/is>/.exec(cm[2]); if(im){ val=[...im[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>x[1]).join(''); } else { const vm=/<v>([\s\S]*?)<\/v>/.exec(cm[2]); const fm=/<f[^>]*>([\s\S]*?)<\/f>/.exec(cm[2]); if(fm&&!vm) val='='+fm[1]; else if(vm) val=vm[1]; }} cells.push({ref,t,s,val:decode(val)}); } console.log('ROW',rr,'cells',cells.length); for(const c of cells) console.log(c.ref,'t='+c.t,'s='+c.s,JSON.stringify(c.val)); }
function decode(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&apos;/g,"'")}
