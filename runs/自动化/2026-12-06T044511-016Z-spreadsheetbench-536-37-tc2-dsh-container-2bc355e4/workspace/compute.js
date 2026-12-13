const fs=require('fs');
const s=fs.readFileSync('x/xl/worksheets/sheet1.xml','utf8');
function cellText(xml){let t=xml.replace(/<t[^>]*>([\s\S]*?)<\/t>/g,(_,x)=>x); t=t.replace(/<[^>]+>/g,''); return t.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'");}
function getRow(r){
  const m=s.match(new RegExp('<row\\b[^>]*r="'+r+'"[^>]*>([\\s\\S]*?)<\\/row>'));
  if(!m) return null;
  const cells={};
  for(const c of m[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){
    const attrs=c[1], inner=c[2]||'';
    const ref=(attrs.match(/r="([A-Z]+)\d+"/)||[])[1];
    if(ref) cells[ref]=cellText(inner);
  }
  return cells;
}
const header=getRow(4);
const headings=[]; const colLetters=[];
for(let i=2;i<=28;i++){ // B..AB
  let n=i, str='';
  while(n>0){ const rem=(n-1)%26; str=String.fromCharCode(65+rem)+str; n=Math.floor((n-1)/26); }
  colLetters.push(str);
}
for(const col of colLetters){ if(col==='AB') continue; headings.push({col, text:(header[col]||'').trim()}); }
const results={};
for(let r=5;r<=21;r++){
  const row=getRow(r); const a=(row['A']||'').trim();
  const out={}; const unmatched=[];
  for(const raw of a.split(',')){
    const item=raw.trim(); if(!item) continue;
    const hit=headings.find(h=>h.text.toUpperCase()===item.toUpperCase());
    if(hit){ out[hit.col]=(out[hit.col]?out[hit.col]+', ':'')+item; }
    else unmatched.push(item);
  }
  if(unmatched.length) out['AB']=unmatched.join(', ');
  results[r]=out;
  console.log('A'+r+' = '+JSON.stringify(a));
  console.log('  -> '+Object.entries(out).map(([k,v])=>k+': '+v).join(' | '));
}
fs.writeFileSync('results.json',JSON.stringify(results,null,2));
