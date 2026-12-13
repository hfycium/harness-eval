const fs=require('fs');
const zlib=require('zlib');
const {readZip}=require('./zipread.js');
const file=process.argv[2]||'outputs/536-37_1_output.xlsx';
const {entries,extract}=readZip(file);
console.log('entries:',entries.length);
for(const e of entries){
  const b=extract(e);
  if(e.name.endsWith('.xml')||e.name.endsWith('.rels')||e.name.endsWith('.xml.rels')){
    // rudimentary tag balance check, ignoring self-closing and declarations
    const s=b.toString('utf8');
    const stack=[]; const re=/<\/?([A-Za-z_][\w.:-]*)([^>]*?)(\/?)>/g; let m, ok=true, err='';
    while((m=re.exec(s))){
      const tag=m[1], close=m[0][1]==='/', self=m[3]==='/'||tag.startsWith('?')||tag.startsWith('!');
      if(close){ const top=stack.pop(); if(top!==tag){ok=false;err=`close ${tag} expected ${top}`;break;} }
      else if(!self) stack.push(tag);
    }
    if(!ok||stack.length) console.log('XML CHECK FAIL',e.name,ok?('unclosed '+stack.join(',')):err);
    else console.log('XML OK',e.name,s.length);
  } else console.log('data',e.name,b.length);
}
const xml=extract(entries.find(e=>e.name==='xl/worksheets/sheet1.xml')).toString();
function unesc(s){return s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,'&');}
const rows={};const rowRe=/<row\b([^>]*?)(?:\/>|>([\s\S]*?)<\/row>)/g;let m;
while((m=rowRe.exec(xml))){
  const r=+/r="(\d+)"/.exec(m[1])[1];const cells={};const cellRe=/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g;let c;
  while((c=cellRe.exec(m[2]||''))){const ref=/r="([A-Z]+\d+)"/.exec(c[1])[1];const body=c[2]||'';const is=/<is>[\s\S]*?<t[^>]*>([\s\S]*?)<\/t>/.exec(body);const v=/<v>([\s\S]*?)<\/v>/.exec(body);cells[ref]=is?unesc(is[1]):(v?unesc(v[1]):'');}
  rows[r]=cells;
}
function col(i){let s='',n=i;while(n){s=String.fromCharCode(65+(n-1)%26)+s;n=Math.floor((n-1)/26);}return s;}
const cols=[];for(let i=1;i<=28;i++)cols.push(col(i));
console.log('\nHEADERS row4:',cols.slice(1).map(c=>c+'='+rows[4][c+'4']).join(', '));
console.log('\nROW  A-source                       | populated cells');
for(let r=4;r<=21;r++){
  const populated=[];
  for(let i=2;i<=28;i++){const ref=cols[i-1]+r; if(rows[r][ref]) populated.push(ref+'='+JSON.stringify(rows[r][ref]));}
  console.log(String(r).padStart(2), JSON.stringify(rows[r]['A'+r]||'').padEnd(28), populated.join(' '));
}
