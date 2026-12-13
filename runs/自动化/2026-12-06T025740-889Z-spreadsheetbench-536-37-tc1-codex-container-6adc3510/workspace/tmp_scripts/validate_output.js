const fs=require('fs'),z=require('zlib');
function parse(file){
 const b=fs.readFileSync(file),u16=o=>b.readUInt16LE(o),u32=o=>b.readUInt32LE(o);
 let e=-1;for(let i=b.length-22;i>=0;i--)if(u32(i)===0x06054b50){e=i;break}if(e<0)throw Error('EOCD');
 const n=u16(e+10);let q=u32(e+16),entry;
 for(let i=0;i<n;i++){if(u32(q)!==0x02014b50)throw Error('CD');const method=u16(q+10),csz=u32(q+20),fl=u16(q+28),el=u16(q+30),cl=u16(q+32),off=u32(q+42),name=b.subarray(q+46,q+46+fl).toString();if(name==='xl/worksheets/sheet1.xml')entry={method,csz,off};q+=46+fl+el+cl}
 if(!entry)throw Error('sheet');let p=entry.off;if(u32(p)!==0x04034b50)throw Error('LH');const lfl=u16(p+26),lel=u16(p+28);const comp=b.subarray(p+30+lfl+lel,p+30+lfl+lel+entry.csz);const xml=(entry.method===8?z.inflateRawSync(comp):comp).toString('utf8');
 const vals={},styles={};const dec=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');
 for(const rm of xml.matchAll(/<row\b([^>]*)>([\s\S]*?)<\/row>/g)){for(const cm of rm[2].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){const ref=(/r="([^"]+)"/.exec(cm[1])||[])[1],st=(/s="([^"]+)"/.exec(cm[1])||[])[1]||'0',body=cm[2]||'';let v='';const is=/<is>([\s\S]*?)<\/is>/.exec(body);if(is)v=[...is[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(x=>dec(x[1])).join('');else{const vm=/<v>([\s\S]*?)<\/v>/.exec(body);if(vm)v=dec(vm[1]);}vals[ref]=v;styles[ref]=st;}}
 return {xml,vals,styles};
}
function cn(n){let s='';while(n>0){const m=(n-1)%26;s=String.fromCharCode(65+m)+s;n=Math.floor((n-1)/26)}return s}
const {vals}=parse('/workspace/outputs/536-37_1_output.xlsx');
const headers={};for(let c=2;c<=28;c++)headers[cn(c)]=vals[cn(c)+'4'];
let ok=true;
for(let r=5;r<=21;r++){
 const source=vals['A'+r]||'', items=source.split(',').map(s=>s.trim()).filter(Boolean);
 const expected=new Map(), unmatched=[];
 for(const item of items){const key=item.toUpperCase();let found=null;for(let c=2;c<=27;c++){const col=cn(c);if((headers[col]||'').trim().toUpperCase()===key){found=col;break}}if(found)expected.set(found,item);else unmatched.push(item)}
 if(unmatched.length)expected.set('AB',unmatched.join(', '));
 for(let c=2;c<=28;c++){const col=cn(c),got=vals[col+r]||'',want=expected.get(col)||'';if(got!==want){ok=false;console.log(`MISMATCH ${col}${r}: got ${JSON.stringify(got)} want ${JSON.stringify(want)}`)}}
 console.log(`Row ${r}: ${JSON.stringify(source)} -> ${[...expected].map(([c,v])=>c+'='+JSON.stringify(headers[c]+':'+v)).join(', ')}`);
}
console.log(ok?'SEMANTIC VALIDATION PASSED':'SEMANTIC VALIDATION FAILED');
process.exit(ok?0:1);
