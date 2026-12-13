const fs=require('fs');
const {entries,extract}=require('./zipread.js').readZip('inputs/1_536-37_input.xlsx');
const xml=extract(entries.find(e=>e.name==='xl/worksheets/sheet1.xml')).toString();
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');}
const rows={};
const rowRe=/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;let m;
while((m=rowRe.exec(xml))){
  const attrs=m[1]; const r=+/r="(\d+)"/.exec(attrs)[1];
  const cells={}; const cellRe=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g; let c;
  while((c=cellRe.exec(m[2]||''))){
    const ca=c[1]; const ref=/r="([A-Z]+\d+)"/.exec(ca)[1];
    const body=c[2]||'';
    let val='';
    const is=/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/.exec(body);
    const v=/<v>([\s\S]*?)<\/v>/.exec(body);
    if(is) val=unesc(is[1]); else if(v) val=unesc(v[1]);
    cells[ref]=val;
  }
  rows[r]=cells;
}
const cols=[];for(let i=1;i<=28;i++){let s='';let n=i;while(n){s=String.fromCharCode(65+(n-1)%26)+s;n=Math.floor((n-1)/26);}cols.push(s);}
console.log('Row4 headers:',cols.map(c=>c+'='+JSON.stringify(rows[4]&&rows[4][c+4])).join(' | '));
for(let r=5;r<=21;r++){
  console.log(r, cols.map(c=>c+':'+(rows[r]&&rows[r][c+r]!==undefined?JSON.stringify(rows[r][c+r]):'')).join(' '));
}
