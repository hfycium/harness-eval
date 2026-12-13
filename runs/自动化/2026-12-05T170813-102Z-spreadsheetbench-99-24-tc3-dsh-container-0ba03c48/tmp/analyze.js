const {readZip,get}=require('/workspace/tmp/zip.js');
const z=readZip('inputs/3_99-24_input.xlsx');
const xml=get(z,'xl/worksheets/sheet1.xml').toString();
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');}
const rows=[];
for(const m of xml.matchAll(/<row[^>]*>([\s\S]*?)<\/row>/g)){
 const cells={};
 for(const c of m[1].matchAll(/<c[^>]*?(?:\/>|>([\s\S]*?)<\/c>)/g)){
  const tag=c[0].slice(0,c[0].indexOf('>')+1);
  const ref=/(?:^|\s)r="([^"]+)"/.exec(tag)?.[1];
  const t=/(?:^|\s)t="([^"]+)"/.exec(tag)?.[1];
  const s=/(?:^|\s)s="([^"]+)"/.exec(tag)?.[1];
  let v=null;
  const vm=/<v>([\s\S]*?)<\/v>/.exec(c[0]); if(vm)v=unesc(vm[1]);
  const ism=/<is>([\s\S]*?)<\/is>/.exec(c[0]);
  if(ism){v=[...ism[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])).join('');}
  cells[ref.replace(/\d+/,'')]={v,t,s,ref};
 }
 rows.push(cells);
}
function serialToDate(n){const d=new Date(Date.UTC(1899,11,30)+n*86400000); return d.toISOString().slice(0,10);}
const stats={nonempty:0,empty:0,inRange:0,outRange:0,both:0};
const list=[];
for(let i=1;i<rows.length;i++){
 const d=rows[i].D;
 let val=d?.v, kind;
 if(val===null||val===undefined||String(val).trim()===''){kind='empty';stats.empty++;}
 else if(d.t==='n'){ const dt=serialToDate(+val); kind=dt; stats.nonempty++; if(dt>='2019-01-01'&&dt<='2023-12-31')stats.inRange++; else stats.outRange++; list.push([i+1,rows[i].A?.v,rows[i].B?.v,rows[i].C?.v,val,dt,dt>='2019-01-01'&&dt<='2023-12-31'?'IN':'OUT']);}
 else {kind='str'; stats.nonempty++; list.push([i+1,rows[i].A?.v,rows[i].B?.v,rows[i].C?.v,JSON.stringify(val),'STR']);}
 if(kind==='empty') list.push([i+1,rows[i].A?.v,rows[i].B?.v,rows[i].C?.v,JSON.stringify(val),'EMPTY']);
}
console.log(stats);
console.log('total rows',rows.length);
for(const x of list) console.log(x.join(' | '));
