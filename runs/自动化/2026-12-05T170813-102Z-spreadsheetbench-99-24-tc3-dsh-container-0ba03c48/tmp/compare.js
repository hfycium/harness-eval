const {readZip,get}=require('/workspace/tmp/zip.js');
const z=readZip('inputs/3_99-24_input.xlsx');
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');}
function sheet(name){
 const xml=get(z,name).toString(); const rows=[];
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
   const fm=/<f[^>]*>([\s\S]*?)<\/f>/.exec(c[0]);
   cells[ref.replace(/\d+/,'')]={v,t,s,ref,f:fm?unesc(fm[1]):null};
  }
  rows.push(cells);
 }
 return rows;
}
const ser=n=>new Date(Date.UTC(1899,11,30)+n*86400000).toISOString().slice(0,10);
const V=sheet('xl/worksheets/sheet1.xml'), P=sheet('xl/worksheets/sheet2.xml'), N=sheet('xl/worksheets/sheet3.xml');
// map vendor id -> date
const vm=new Map();
for(let i=1;i<V.length;i++){ const id=V[i].A?.v; if(id) vm.set(+id,{row:i+1,d:V[i].D,date:V[i].D?.t==='n'?ser(+V[i].D.v):(V[i].D?.v??null),name:V[i].B?.v+' '+V[i].C?.v}); }
console.log('PAID:');
for(let i=1;i<P.length;i++){const id=P[i].A?.v; const v=vm.get(+id); console.log(i+1,'id',id,P[i].D?.v,P[i].D?.t,v?ser(+v.d.v):'', v?.date, v?.name);}
console.log('NOTPAID:');
for(let i=1;i<N.length;i++){const id=N[i].A?.v; const v=vm.get(+id); console.log(i+1,'id',id,JSON.stringify(N[i].D?.v),N[i].D?.t,v?ser(+v.d.v):'', v?.date, v?.name);}
