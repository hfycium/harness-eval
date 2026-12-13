const {readZip,get}=require('/workspace/tmp/zip.js');
const z=readZip('inputs/3_99-24_input.xlsx');
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');}
function sheet(name){const xml=get(z,name).toString();const rows=[];for(const m of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)){const cells={};for(const c of m[1].matchAll(/<c[^>]*?(?:\/>|>([\s\S]*?)<\/c>)/g)){const tag=c[0].slice(0,c[0].indexOf('>')+1);const ref=/(?:^|\s)r="([^"]+)"/.exec(tag)?.[1];const t=/(?:^|\s)t="([^"]+)"/.exec(tag)?.[1];const s=/(?:^|\s)s="([^"]+)"/.exec(tag)?.[1];let v=null;const vm=/<v>([\s\S]*?)<\/v>/.exec(c[0]);if(vm)v=unesc(vm[1]);const ism=/<is>([\s\S]*?)<\/is>/.exec(c[0]);if(ism){v=[...ism[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join('');}cells[ref.replace(/\d+/,'')]={v,t,s,ref};}rows.push(cells);}return rows;}
const ser=n=>new Date(Date.UTC(1899,11,30)+n*86400000).toISOString().slice(0,10);
const V=sheet('xl/worksheets/sheet1.xml'), P=sheet('xl/worksheets/sheet2.xml'), N=sheet('xl/worksheets/sheet3.xml');
const recs=[];
for(let i=1;i<V.length;i++){
 const id=i; // row 2 => id1, row33=>id32 etc
 const d=V[i].D;
 let dateKind, serial=null, raw=null;
 if(d?.t==='n' && d.v!==null && d.v!==''){serial=+d.v; dateKind='date';}
 else if(d?.t==='inlineStr' && d.v!==null && String(d.v).trim()===''){dateKind='space';raw=d.v;}
 else if(d?.t==='n'||d?.v==null){dateKind='null';}
 else {dateKind='other';raw=d?.v;}
 recs.push({id, row:i+1, first:V[i].B.v, last:V[i].C.v, d, dateKind, serial, raw, dt:serial?ser(serial):null});
}
console.log('records',recs.length);
const inr=recs.filter(r=>r.dateKind==='date'&&r.dt>='2019-01-01'&&r.dt<='2023-12-31');
const out=recs.filter(r=>r.dateKind==='date'&&!(r.dt>='2019-01-01'&&r.dt<='2023-12-31'));
const empt=recs.filter(r=>r.dateKind!=='date');
console.log('in',inr.length,'out',out.length,'empty',empt.length);
const paid=[...inr].sort((a,b)=>a.serial-b.serial||a.row-b.row);
console.log('paid first 42 compare to input Paid:');
let mismatch=0;
for(let i=0;i<42;i++){
 const p=P[i+1];
 const ok = String(p.A.v)===String(paid[i].id) && p.B.v===paid[i].first && p.C.v===paid[i].last && String(p.D.v)===String(paid[i].serial);
 if(!ok){mismatch++;console.log('MISMATCH row',i+2,{input:[p.A.v,p.B.v,p.C.v,p.D.v],calc:[paid[i].id,paid[i].first,paid[i].last,paid[i].serial]});}
}
console.log('mismatches',mismatch);
console.log('paid rows:'); for(const r of paid) console.log(r.id,r.dt,r.first,r.last);
console.log('notpaid:');
for(const r of empt) console.log(r.id,r.dateKind,JSON.stringify(r.raw),r.first,r.last);
console.log('notpaid first 6 compare:');
for(let i=0;i<6;i++){const n=N[i+1]; const e=empt[i]; console.log(i+2,n.A.v,n.B.v,n.C.v,JSON.stringify(n.D.v),'|',e.id,e.first,e.last,JSON.stringify(e.raw));}
