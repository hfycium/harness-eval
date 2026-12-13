const {readZip,get}=require('/workspace/tmp/zip.js');
const z=readZip('outputs/99-24_3_output.xlsx');
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&#(\d+);/g,(m,n)=>String.fromCharCode(+n)).replace(/&amp;/g,'&');}
for(const n of ['xl/worksheets/sheet1.xml','xl/worksheets/sheet2.xml','xl/worksheets/sheet3.xml']){
 console.log('\n===== '+n);
 const xml=get(z,n).toString();
 // print everything before sheetData head
 console.log(xml.slice(0,xml.indexOf('<sheetData')));
 const rowRe=/<row[^>]*>([\s\S]*?)<\/row>/g; let m;
 while((m=rowRe.exec(xml))){
   const rowTag=m[0].slice(0,m[0].indexOf('>')+1);
   const r=/(?:^|\s)r="([^"]+)"/.exec(rowTag);
   const cells=[]; const cRe=/<c[^>]*?(?:\/>|>([\s\S]*?)<\/c>)/g; let c;
   while((c=cRe.exec(m[1]))){
     const tag=c[0].slice(0,c[0].indexOf('>')+1);
     const ref=/(?:^|\s)r="([^"]+)"/.exec(tag)?.[1];
     const t=/(?:^|\s)t="([^"]+)"/.exec(tag)?.[1];
     let v=null;
     const vm=/<v>([\s\S]*?)<\/v>/.exec(c[0]); if(vm)v=unesc(vm[1]);
     const ism=/<is>([\s\S]*?)<\/is>/.exec(c[0]);
     if(ism){ const ts=[...ism[1].matchAll(/<t[^>]*>([\s\S]*?)<\/t>/g)].map(x=>unesc(x[1])); v=ts.join(''); }
     const fm=/<f[^>]*>([\s\S]*?)<\/f>/.exec(c[0]); 
     const fm2=/<f[^>]*\/>/.exec(c[0]);
     cells.push(ref+'('+(t||'')+')='+JSON.stringify(v)+(fm?' F='+JSON.stringify(unesc(fm[1])):'')+(fm2?' F=""':''));
   }
   console.log(r?.[1]+': '+cells.join(' | '));
 }
 console.log('TAIL:',xml.slice(xml.indexOf('</sheetData>')));
}
